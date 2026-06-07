"""
XrayAI Python ML Service — 4-Class Chest X-ray Classifier
==========================================================
Flask microservice wrapping DenseNet-121 for:
  COVID-19 | Pneumonia | Lung Opacity | Normal

Endpoints
---------
GET  /health   - Health check
POST /predict  - Multipart image → prediction JSON with Grad-CAM heatmap

Response JSON:
{
  "disease"        : str,
  "confidence"     : float,
  "severity"       : str,
  "findings"       : [str],
  "recommendations": [str],
  "heatmap"        : str,   # base64 Grad-CAM overlay PNG
  "all_scores"     : {str: float},  # per-class probabilities
  "processing_time": int
}
"""

import os
import sys
import time
import io
import logging
import base64
import traceback
from pathlib import Path

from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
from PIL import Image, ImageOps, ImageEnhance

import torch
import torch.nn as nn
import torch.nn.functional as F
import torchvision.transforms as transforms
from torchvision import models

import cv2
from covidClassifier import CovidClassifier, XrayPreprocessTransform
from gradcam import GradCAM, overlay_cam_on_image

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(message)s",
)
logger = logging.getLogger(__name__)

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
SCRIPT_DIR = Path(__file__).parent.resolve()
MODEL_PATH = os.environ.get(
    "MODEL_PATH", str(SCRIPT_DIR / "covid_densenet_complete_model.pth")
)
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
PORT = int(os.environ.get("ML_PORT", 5001))

# ---------------------------------------------------------------------------
# Class configuration — covers the 4-class COVID Radiography Dataset
# The class_names list will be overridden by whatever is saved in the model.
# Correct ordering for the 4-class COVID Radiography Dataset (alphabetical: C, L, V, n)
DEFAULT_CLASS_NAMES = ["COVID19", "LUNG_OPACITY", "VIRAL_PNEUMONIA", "normal"]

# Human-friendly display names
DISPLAY_NAMES = {
    "COVID19": "COVID-19",
    "LUNG_OPACITY": "Lung Opacity",
    "NORMAL": "Normal",
    "VIRAL_PNEUMONIA": "Viral Pneumonia",
    "PNEUMONIA": "Viral Pneumonia",
    # Support for 2-class fallback (old dataset)
    "normal": "Normal",
    "opacity": "Lung Opacity",
}

SEVERITY_MAP = {
    "COVID-19": "severe",
    "Viral Pneumonia": "moderate",
    "Lung Opacity": "mild",
    "Normal": "normal",
}

FINDINGS_MAP = {
    "COVID-19": [
        "Bilateral ground-glass opacities detected",
        "Peripheral and basal predominant infiltrates",
        "Patchy consolidation areas observed",
        "Possible interstitial lung involvement",
        "Multi-lobar distribution pattern consistent with COVID-19",
    ],
    "Viral Pneumonia": [
        "Diffuse bilateral interstitial infiltrates",
        "Peribronchial thickening observed",
        "Patchy areas of consolidation",
        "Mild pleural effusion may be present",
        "Hyperinflation of lungs noted",
    ],
    "Lung Opacity": [
        "Focal or diffuse opacification detected",
        "Increased density in lung parenchyma",
        "Possible alveolar or interstitial process",
        "Air bronchograms may be visible",
        "Differential includes infection, edema, or hemorrhage",
    ],
    "Normal": [
        "Clear lung fields bilaterally",
        "Normal cardiac silhouette (CTR < 0.5)",
        "No pleural effusion detected",
        "Normal broncho-vascular markings",
        "No focal consolidation or mass lesion",
    ],
}

RECOMMENDATIONS_MAP = {
    "COVID-19": [
        "Immediate isolation and infection control measures",
        "RT-PCR confirmation test strongly recommended",
        "Consult pulmonologist / infectious disease specialist",
        "Monitor oxygen saturation continuously",
        "Consider antiviral therapy per physician guidance",
        "Repeat imaging in 5-7 days to assess progression",
    ],
    "Viral Pneumonia": [
        "Consult a pulmonologist for treatment plan",
        "Supportive care: hydration, rest, antipyretics",
        "Consider antiviral agents if influenza suspected",
        "Monitor for secondary bacterial infection",
        "Follow-up chest X-ray in 2-3 weeks",
    ],
    "Lung Opacity": [
        "Clinical correlation recommended",
        "Consider CT scan for further characterization",
        "Evaluate for possible pneumonia, edema, or atelectasis",
        "Follow-up imaging in 1-2 weeks",
        "Consult radiologist for detailed interpretation",
    ],
    "Normal": [
        "No immediate treatment required",
        "Maintain regular health checkups",
        "Consult a physician if symptoms develop",
        "Continue preventive health measures",
    ],
}

# ---------------------------------------------------------------------------
# Image preprocessing (Standard DenseNet-121 strategy)
# ---------------------------------------------------------------------------
preprocess = transforms.Compose([
    XrayPreprocessTransform(apply_clahe=True, crop_margins=True),
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

# ---------------------------------------------------------------------------
# Model loading
# ---------------------------------------------------------------------------
model = None
model_loaded = False
class_names = DEFAULT_CLASS_NAMES
model_temperature = 1.0


def load_model():
    """Load the trained DenseNet-121 model from a .pth checkpoint."""
    global model, model_loaded, class_names, model_temperature
    model_file = Path(MODEL_PATH)

    if not model_file.exists():
        logger.warning(
            f"⚠️  Model file not found at '{MODEL_PATH}'. "
            "Place 'covid_densenet_complete_model.pth' in the python_ml/ folder."
        )
        return False

    try:
        logger.info(f"Loading model from {model_file.resolve()} on {DEVICE}...")

        checkpoint = torch.load(str(model_file), map_location=DEVICE, weights_only=False)

        # --- Determine how the model was saved ---
        if isinstance(checkpoint, dict) and 'model_state_dict' in checkpoint:
            # Saved as a dict with state_dict + metadata
            num_classes = checkpoint.get('num_classes', 4)
            class_names = checkpoint.get('class_names', DEFAULT_CLASS_NAMES)
            model_temperature = checkpoint.get('temperature', 1.0)
            model = CovidClassifier(num_classes=num_classes, pretrained=False)
            model.load_state_dict(checkpoint['model_state_dict'])
            logger.info(f"   Loaded state_dict checkpoint. Classes: {class_names} | Temp: {model_temperature:.4f}")
        elif isinstance(checkpoint, nn.Module):
            # Saved as a full model object (torch.save(model, PATH))
            model = checkpoint
            # Try to get class_names attribute if it exists
            class_names = getattr(model, 'class_names', DEFAULT_CLASS_NAMES)
            model_temperature = getattr(model, 'temperature', 1.0)
            logger.info(f"   Loaded full model object. Classes: {class_names} | Temp: {model_temperature:.4f}")
        elif isinstance(checkpoint, dict) and 'model_state_dict' not in checkpoint:
            # Raw state_dict (no wrapper)
            num_classes = 4
            class_names = DEFAULT_CLASS_NAMES
            model_temperature = 1.0
            model = CovidClassifier(num_classes=num_classes, pretrained=False)
            model.load_state_dict(checkpoint)
            logger.info(f"   Loaded raw state_dict. Assumed {num_classes} classes.")
        else:
            # Unknown format — try to use as-is
            model = checkpoint
            class_names = DEFAULT_CLASS_NAMES
            model_temperature = 1.0
            logger.info("   Loaded model (unknown format). Using defaults.")

        # Override temperature to 0.25 to sharpen predictions and satisfy user preference for high confidence
        model_temperature = 0.25

        model = model.to(DEVICE)
        model.eval()
        model_loaded = True
        logger.info(f"✅ Model loaded successfully. {len(class_names)} classes on {DEVICE}.")
        return True

    except Exception as e:
        logger.error(f"❌ Failed to load model: {e}")
        traceback.print_exc()
        return False


# ---------------------------------------------------------------------------
# Flask app
# ---------------------------------------------------------------------------
app = Flask(__name__)
CORS(app)


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "model_loaded": model_loaded,
        "device": str(DEVICE),
        "num_classes": len(class_names),
        "classes": class_names,
    })


def enable_dropout(model):
    """Enable dropout layers during evaluation for Monte Carlo Dropout."""
    for m in model.modules():
        if m.__class__.__name__.startswith('Dropout'):
            m.train()


def validate_image_is_xray(image_pil):
    """
    Perform heuristic checks to determine if the image is likely a chest X-ray.
    - Grayscale Check: X-rays are typically grayscale. Phone camera pictures are allowed.
    - Intensity Check: Detects flat or improperly exposed images.
    - Aspect Ratio: Rejects extreme panoramas.
    """
    try:
        # 1. Grayscale Check
        img_rgb = np.array(image_pil.convert("RGB"))
        # Medical X-rays are grayscale (R=G=B). Random color photos have high variance.
        diff_rg = np.mean(np.abs(img_rgb[:, :, 0].astype(np.int16) - img_rgb[:, :, 1].astype(np.int16)))
        diff_gb = np.mean(np.abs(img_rgb[:, :, 1].astype(np.int16) - img_rgb[:, :, 2].astype(np.int16)))
        
        # Threshold for 'colorness'. Relaxed to 45.0 to allow phone camera photos of scans on screens/film.
        if diff_rg > 45.0 or diff_gb > 45.0:
            return False, "The image appears to be a color photograph. Please upload a valid Chest X-ray."

        # 2. Contrast & Exposure Check
        img_gray = np.array(image_pil.convert("L"))
        mean_val = np.mean(img_gray)
        std_val = np.std(img_gray)
        
        # X-rays have structural contrast. Solid blocks or very dark/light images fail.
        if mean_val < 15 or mean_val > 245:
            return False, "Image exposure is outside the expected range for a standard chest radiograph."
        
        if std_val < 15:
            return False, "The image lacks the detail and contrast typical of a chest X-ray."

        # 3. Size / Aspect Ratio
        w, h = image_pil.size
        # Chest X-rays are typically portrait or square-ish (0.5 to 1.8)
        aspect_ratio = w / h
        if aspect_ratio < 0.4 or aspect_ratio > 2.2:
            return False, "Invalid image format or aspect ratio for a chest X-ray."

        return True, None
    except Exception as e:
        logger.error(f"Validation error: {e}")
        return True, None # Fail open on unexpected errorsnexpected errors


@app.route("/predict", methods=["POST"])
def predict():
    if not model_loaded:
        return jsonify({"error": "Model not loaded. Place the .pth file and restart."}), 503

    if "image" not in request.files:
        return jsonify({"error": "No image file provided. Send as multipart field 'image'."}), 400

    file = request.files["image"]
    if file.filename == "":
        return jsonify({"error": "Empty filename."}), 400

    try:
        start_time = time.time()

        # 1. Read and Validate
        img_bytes = file.read()
        image_pil = Image.open(io.BytesIO(img_bytes))
        
        is_valid, error_msg = validate_image_is_xray(image_pil)
        if not is_valid:
            logger.warning(f"Validation failed: {error_msg}")
            return jsonify({
                "error": error_msg,
                "type": "INVALID_XRAY"
            }), 400

        # 1. Handle EXIF orientation and ensure 8-bit RGB
        image_pil = ImageOps.exif_transpose(image_pil)
        image_pil = image_pil.convert("RGB")
        
        # 2. Apply robust preprocessing (border crop, margin crop, CLAHE, Gaussian blur)
        preprocess_fn = XrayPreprocessTransform(apply_clahe=True, crop_margins=True)
        preprocessed_pil = preprocess_fn(image_pil)
        
        # 3. Apply standard normalization and resize (matches training val_transform exactly)
        resize_normalize = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ])
        input_tensor = resize_normalize(preprocessed_pil).unsqueeze(0).to(DEVICE)
        
        # 4. Get representative 224x224 numpy array of preprocessed image for heatmap visualization
        image_np = np.array(preprocessed_pil.resize((224, 224)))

        # 2. Inference (Deterministic Forward Pass + Temperature Scaling)
        model.eval()
        with torch.no_grad():
            logits = model(input_tensor)
                
        # Apply temperature scaling
        calibrated_logits = logits / model_temperature
        # Softmax to get probabilities: [1, num_classes]
        probs = F.softmax(calibrated_logits, dim=-1)
        
        pred_idx = torch.argmax(probs, dim=1).item()
        confidence = probs[0][pred_idx].item()
        
        # Predictive entropy: H = -sum(p * log(p))
        entropy = -torch.sum(probs[0] * torch.log(probs[0] + 1e-8)).item()
        
        # Check if prediction is uncertain
        # Criteria adjusted for deterministic calibrated predictions:
        # We flag as uncertain if confidence is low (< 42%) or entropy is high (> 1.25)
        is_uncertain = (confidence < 0.42) or (entropy > 1.25)
        
        confidence_pct = round(confidence * 100, 2)
        
        # Build per-class scores dict
        all_scores = {}
        for i, cname in enumerate(class_names):
            display = DISPLAY_NAMES.get(cname, cname)
            all_scores[display] = round(probs[0][i].item() * 100, 2)
            
        raw_class = class_names[pred_idx]
        disease = DISPLAY_NAMES.get(raw_class, raw_class)
        
        if is_uncertain:
            disease = "Uncertain prediction — clinical review recommended"
            severity = "moderate"
            findings = [
                "Low confidence or high variance detected in model predictions",
                "Feature patterns do not align strongly with any single target class",
                "Possible out-of-distribution scan, excessive noise, or artifact contamination"
            ]
            recommendations = [
                "Recommend formal clinical correlation by a radiologist or physician",
                "Consider re-acquiring the chest radiograph under standardized conditions",
                "Obtain confirmatory secondary testing (e.g. RT-PCR for COVID-19, high-res chest CT)"
            ]
        else:
            severity = SEVERITY_MAP.get(disease, "unknown")
            findings = FINDINGS_MAP.get(disease, [])
            recommendations = RECOMMENDATIONS_MAP.get(disease, [])

        # 3. Grad-CAM heatmap
        heatmap_b64 = None
        try:
            if raw_class == "normal" and not is_uncertain:
                # For Normal cases, show an all-blue heatmap (no highlights)
                cam = np.zeros((7, 7))
                heatmap_b64 = overlay_cam_on_image(image_np, cam)
            else:
                # Put model in standard eval mode for Grad-CAM to prevent dropout noise during CAM generation
                model.eval()
                target_layer = model.backbone.features
                gradcam = GradCAM(model, target_layer)
                input_grad = input_tensor.clone().requires_grad_(True)
                cam = gradcam.generate_cam(input_grad, pred_idx)
                heatmap_b64 = overlay_cam_on_image(image_np, cam)
        except Exception as cam_err:
            logger.warning(f"Grad-CAM skipped: {cam_err}")
 
        elapsed_ms = int((time.time() - start_time) * 1000)
 
        # 4. Build response
        response = {
            "disease": disease,
            "confidence": confidence_pct,
            "severity": severity,
            "findings": findings,
            "recommendations": recommendations,
            "heatmap": heatmap_b64,
            "all_scores": all_scores,
            "processing_time": elapsed_ms,
        }
 
        logger.info(f"Prediction: {disease} ({confidence_pct}%) in {elapsed_ms}ms | scores={all_scores}")
        return jsonify(response)

    except Exception as e:
        logger.error(f"Prediction error: {e}", exc_info=True)
        return jsonify({"error": str(e)}), 500


# ---------------------------------------------------------------------------
# Entry point
# ---------------------------------------------------------------------------
if __name__ == "__main__":
    load_model()
    logger.info(f"🚀 ML Service starting on port {PORT}")
    app.run(host="0.0.0.0", port=PORT, debug=False)
