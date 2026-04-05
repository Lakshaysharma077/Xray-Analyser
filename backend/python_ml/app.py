"""
XrayAI Python ML Service
========================
Flask microservice wrapping the DenseNet-121 COVID/Chest X-ray classifier.

Endpoints
---------
GET  /health        - Health check (model loaded status)
POST /predict       - Accepts a multipart image, returns prediction JSON

Expected POST body (multipart/form-data):
  image : file  - X-ray image (JPEG / PNG / WebP)

Response JSON:
{
  "disease"       : str,   # e.g. "COVID-19 Positive" | "Normal"
  "confidence"    : float, # 0-100
  "severity"      : str,   # "normal" | "mild" | "moderate" | "severe"
  "findings"      : [str],
  "recommendations": [str],
  "heatmap"       : str,   # base64 data-URI of Grad-CAM overlay PNG (may be null)
  "processing_time": int   # milliseconds
}
"""

import os
import sys
import time
import io
import logging
import base64
from pathlib import Path

# ---------------------------------------------------------------------------
# Flask + numpy / PIL imports (lightweight, always required)
# ---------------------------------------------------------------------------
from flask import Flask, request, jsonify
from flask_cors import CORS
import numpy as np
from PIL import Image

# ---------------------------------------------------------------------------
# PyTorch imports
# ---------------------------------------------------------------------------
import torch
import torch.nn.functional as F
import torchvision.transforms as transforms

# ---------------------------------------------------------------------------
# Local modules
# ---------------------------------------------------------------------------
from covidClassifier import CovidClassifier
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
# Get absolute path to the current script directory
SCRIPT_DIR = Path(__file__).parent.resolve()
MODEL_PATH = os.environ.get("MODEL_PATH", str(SCRIPT_DIR / "covid_densenet_complete_model.pth"))
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
PORT = int(os.environ.get("ML_PORT", 5001))

# Class labels matching training (index 0 = Normal, index 1 = COVID-19)
CLASS_LABELS = {
    0: "Normal",
    1: "COVID-19 Positive",
}

SEVERITY_MAP = {
    "Normal": "normal",
    "COVID-19 Positive": "moderate",
}

FINDINGS_MAP = {
    "Normal": [
        "Clear lung fields with no consolidation",
        "Normal cardiac silhouette",
        "No pleural effusion detected",
        "Normal broncho-vascular markings",
    ],
    "COVID-19 Positive": [
        "Bilateral ground-glass opacities",
        "Peripheral and basal predominant infiltrates",
        "Patchy consolidation areas",
        "Possible interstitial lung involvement",
    ],
}

RECOMMENDATIONS_MAP = {
    "Normal": [
        "No immediate treatment required",
        "Maintain regular health checkups",
        "Consult a physician if symptoms develop",
    ],
    "COVID-19 Positive": [
        "Immediate isolation recommended",
        "Consult a pulmonologist / infectious disease specialist",
        "RT-PCR confirmation advised",
        "Monitor oxygen saturation closely",
        "Consider antiviral therapy per physician guidance",
    ],
}

# ---------------------------------------------------------------------------
# Image preprocessing (identical to training pipeline)
# ---------------------------------------------------------------------------
transform = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

# ---------------------------------------------------------------------------
# Model loading
# ---------------------------------------------------------------------------
model = None
model_loaded = False

def load_model():
    global model, model_loaded
    model_file = Path(MODEL_PATH)
    if not model_file.exists():
        logger.warning(
            f"⚠️  Model file not found at '{MODEL_PATH}'. "
            "Place 'covid_densenet_complete_model.pth' in the python_ml/ folder."
        )
        return False

    try:
        logger.info(f"Loading model from {model_file.resolve()} on {DEVICE}...")
        
        # 🧪  CRITICAL: Map the classes to __main__ so torch.load can find them
        import __main__
        import traceback
        __main__.CovidClassifier = CovidClassifier
        from gradcam import GradCAM
        __main__.GradCAM = GradCAM
        
        # weights_only=False is required for loading entire models
        model = torch.load(str(model_file), map_location=DEVICE, weights_only=False)
        model.eval()
        logger.info("✅ Model loaded successfully.")
        model_loaded = True
        return True
    except Exception as e:
        logger.error(f"❌ Failed to load model: {e}")
        traceback.print_exc()
        return False

# ---------------------------------------------------------------------------
# Flask app
# ---------------------------------------------------------------------------
app = Flask(__name__)
CORS(app)  # Allow requests from the Node.js backend


@app.route("/health", methods=["GET"])
def health():
    return jsonify({
        "status": "ok",
        "model_loaded": model_loaded,
        "device": str(DEVICE),
    })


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

        # Read and preprocess image
        img_bytes = file.read()
        image_pil = Image.open(io.BytesIO(img_bytes)).convert("RGB")
        image_np = np.array(image_pil)  # keep for Grad-CAM overlay

        input_tensor = transform(image_pil).unsqueeze(0).to(DEVICE)

        # Inference
        with torch.no_grad():
            output = model(input_tensor)
            probs = F.softmax(output, dim=1)

        pred_class = torch.argmax(probs, dim=1).item()
        confidence = round(probs[0][pred_class].item() * 100, 2)
        disease = CLASS_LABELS.get(pred_class, "Unknown")

        # Grad-CAM heatmap (best-effort — skip on error)
        heatmap_b64 = None
        try:
            target_layer = model.backbone.features
            gradcam = GradCAM(model, target_layer)
            # Need gradients — re-run with grad enabled
            input_grad = input_tensor.clone().requires_grad_(True)
            cam = gradcam.generate_cam(input_grad, pred_class)
            heatmap_b64 = overlay_cam_on_image(image_np, cam)
        except Exception as cam_err:
            logger.warning(f"Grad-CAM skipped: {cam_err}")

        elapsed_ms = int((time.time() - start_time) * 1000)

        response = {
            "disease": disease,
            "confidence": confidence,
            "severity": SEVERITY_MAP.get(disease, "unknown"),
            "findings": FINDINGS_MAP.get(disease, []),
            "recommendations": RECOMMENDATIONS_MAP.get(disease, []),
            "heatmap": heatmap_b64,
            "processing_time": elapsed_ms,
        }

        logger.info(f"Prediction: {disease} ({confidence}%) in {elapsed_ms}ms")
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
