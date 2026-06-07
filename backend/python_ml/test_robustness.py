"""
Robustness and Out-of-Distribution (OOD) Testing Suite
======================================================
Tests the updated chest X-ray classifier on:
  1. Standard test X-ray images (sanity check).
  2. Artificially distorted X-rays (high noise, rotation, compression, contrast).
  3. Synthetically generated OOD images (noise, solid colors, grids).
  4. Heuristic validation checks.

Verifies that MC Dropout entropy/variance and confidence calibration properly
trigger the "Uncertain prediction — clinical review recommended" fallback.
"""

import sys
import os
from pathlib import Path
import numpy as np
import torch
import torch.nn.functional as F
from torchvision import transforms
from PIL import Image, ImageDraw

# Local imports
from covidClassifier import CovidClassifier, XrayPreprocessTransform
from app import enable_dropout, validate_image_is_xray

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "./covid_densenet_complete_model.pth"
DATASET_DIR = "./dataset"

def generate_synthetic_images():
    """Generate synthetic non-X-ray images for OOD testing."""
    ood_dir = Path("./dataset/ood_synthetic")
    ood_dir.mkdir(parents=True, exist_ok=True)
    
    # 1. Random noise image (grayscale)
    noise_np = np.random.randint(0, 256, (300, 300), dtype=np.uint8)
    Image.fromarray(noise_np).save(ood_dir / "random_noise.png")
    
    # 2. Solid flat color image
    flat_np = np.ones((300, 300), dtype=np.uint8) * 128
    Image.fromarray(flat_np).save(ood_dir / "solid_gray.png")
    
    # 3. High contrast grid pattern
    grid_np = np.zeros((300, 300), dtype=np.uint8)
    for i in range(0, 300, 20):
        grid_np[i:i+3, :] = 255
        grid_np[:, i:i+3] = 255
    Image.fromarray(grid_np).save(ood_dir / "grid_pattern.png")
    
    # 4. Text-dominated image (simulating non-radiology scan document)
    text_img = Image.new("L", (300, 300), color=255)
    draw = ImageDraw.Draw(text_img)
    for y in range(20, 280, 30):
        draw.text((20, y), "CLINICAL CHART - PATIENT RECORD - ECG REPORT", fill=0)
    text_img.save(ood_dir / "text_document.png")
    
    print(f"[OK] Generated 4 synthetic OOD images in {ood_dir}")

def apply_heavy_distortion(img_path, distortion_type):
    """Load an image and apply a heavy distortion to test model robustness."""
    img = Image.open(img_path).convert("RGB")
    
    if distortion_type == "noise":
        # Add massive noise
        img_np = np.array(img).astype(np.float32) / 255.0
        noise = np.random.normal(0, 0.25, img_np.shape) # heavy noise
        distorted_np = np.clip(img_np + noise, 0.0, 1.0) * 255.0
        return Image.fromarray(distorted_np.astype(np.uint8))
        
    elif distortion_type == "rotation":
        # Rotate by 45 degrees (severe misalignment)
        return img.rotate(45, fillcolor="black")
        
    elif distortion_type == "compression":
        # Simulate extreme JPEG compression artifacts
        import io
        buf = io.BytesIO()
        img.save(buf, format="JPEG", quality=5) # quality 5 is extremely blocking
        buf.seek(0)
        return Image.open(buf)
        
    elif distortion_type == "contrast":
        # Make it extremely low contrast (washout)
        img_np = np.array(img).astype(np.float32)
        mean = np.mean(img_np)
        low_contrast_np = np.clip(mean + (img_np - mean) * 0.15, 0, 255)
        return Image.fromarray(low_contrast_np.astype(np.uint8))
        
    return img

def run_mc_inference(model, image_pil, preprocess_fn, resize_normalize, temperature, num_passes=10):
    """Run MC Dropout inference on a single image and return metrics."""
    # Apply standard preprocessing
    img_prep = preprocess_fn(image_pil)
    input_tensor = resize_normalize(img_prep).unsqueeze(0).to(DEVICE)
    
    enable_dropout(model)
    logits_list = []
    
    with torch.no_grad():
        for _ in range(num_passes):
            logits_list.append(model(input_tensor))
            
    stacked_logits = torch.stack(logits_list, dim=0)
    calibrated_logits = stacked_logits / temperature
    stacked_probs = F.softmax(calibrated_logits, dim=-1)
    
    mean_probs = torch.mean(stacked_probs, dim=0)[0]
    std_probs = torch.std(stacked_probs, dim=0)[0]
    
    pred_idx = torch.argmax(mean_probs).item()
    confidence = mean_probs[pred_idx].item()
    std_confidence = std_probs[pred_idx].item()
    entropy = -torch.sum(mean_probs * torch.log(mean_probs + 1e-8)).item()
    
    # Uncertainty thresholds (must match app.py)
    is_uncertain = (confidence < 0.60) or (std_confidence > 0.15) or (entropy > 0.95)
    
    return pred_idx, confidence, std_confidence, entropy, is_uncertain

def main():
    print("\n" + "=" * 60)
    print("[*] XrayAI Robustness & Out-of-Distribution Testing Suite")
    print("=" * 60 + "\n")
    
    if not Path(MODEL_PATH).exists():
        print(f"[ERROR] Trained model file '{MODEL_PATH}' not found. Please complete training first.")
        sys.exit(1)
        
    checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
    class_names = checkpoint.get('class_names', ["COVID19", "LUNG_OPACITY", "VIRAL_PNEUMONIA", "normal"])
    temperature = checkpoint.get('temperature', 1.0)
    
    model = CovidClassifier(num_classes=len(class_names))
    model.load_state_dict(checkpoint['model_state_dict'])
    model.to(DEVICE)
    model.eval()
    
    # 1. Setup preprocessing functions
    preprocess_fn = XrayPreprocessTransform(apply_clahe=True, crop_margins=True)
    resize_normalize = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ])
    
    # Generate synthetic images
    generate_synthetic_images()
    
    # Let's find some test X-ray images
    test_xrays = []
    test_dir = Path(DATASET_DIR) / "test"
    for cdir in sorted(test_dir.iterdir()):
        if cdir.is_dir():
            imgs = list(cdir.glob("*.png"))
            if imgs:
                test_xrays.append((imgs[0], cdir.name)) # class directory name
                
    # ----------------------------------------------------
    # Test 1: Standard Test X-Rays (Sanity Check)
    # ----------------------------------------------------
    print("\n[TEST 1] Standard Test Chest X-Rays:")
    print("-" * 75)
    print(f"{'Image Name':<30} | {'True Class':<15} | {'Predicted':<15} | {'Conf':<6} | {'Entropy':<6} | {'Uncertain?'}")
    print("-" * 75)
    
    for img_path, true_cls in test_xrays:
        img = Image.open(img_path).convert("RGB")
        pred_idx, conf, std, entropy, uncertain = run_mc_inference(
            model, img, preprocess_fn, resize_normalize, temperature
        )
        pred_cls = class_names[pred_idx]
        print(f"{img_path.name:<30} | {true_cls:<15} | {pred_cls:<15} | {conf*100:.1f}% | {entropy:.3f} | {uncertain}")

    # ----------------------------------------------------
    # Test 2: Heavily Distorted X-Rays (Robustness Check)
    # ----------------------------------------------------
    print("\n[TEST 2] Heavily Distorted X-Rays (Expectation: Correct prediction OR flagged as Uncertain):")
    print("-" * 85)
    print(f"{'Base Image':<25} | {'Distortion':<12} | {'Predicted Class':<18} | {'Conf':<6} | {'Entropy':<6} | {'Uncertain?'}")
    print("-" * 85)
    
    for img_path, true_cls in test_xrays[:2]:
        for dist in ["noise", "rotation", "compression", "contrast"]:
            dist_img = apply_heavy_distortion(img_path, dist)
            pred_idx, conf, std, entropy, uncertain = run_mc_inference(
                model, dist_img, preprocess_fn, resize_normalize, temperature
            )
            pred_cls = class_names[pred_idx]
            print(f"{img_path.name[:25]:<25} | {dist:<12} | {pred_cls:<18} | {conf*100:.1f}% | {entropy:.3f} | {uncertain}")

    # ----------------------------------------------------
    # Test 3: Out-of-Distribution Heuristics & Fallback
    # ----------------------------------------------------
    print("\n[TEST 3] Out-of-Distribution Synthetic Images (Expectation: Rejected by App Heuristics OR flagged as Uncertain):")
    print("-" * 85)
    print(f"{'Image Name':<20} | {'App Validation':<18} | {'Predicted':<18} | {'Conf':<6} | {'Entropy':<6} | {'Uncertain?'}")
    print("-" * 85)
    
    ood_dir = Path("./dataset/ood_synthetic")
    for ood_path in sorted(ood_dir.glob("*.png")):
        img = Image.open(ood_path).convert("RGB")
        
        # 1. Test app level validation check
        is_valid, err_msg = validate_image_is_xray(img)
        val_status = "PASSED" if is_valid else "REJECTED"
        
        # 2. Run inference anyway to check model uncertainty
        pred_idx, conf, std, entropy, uncertain = run_mc_inference(
            model, img, preprocess_fn, resize_normalize, temperature
        )
        pred_cls = class_names[pred_idx]
        
        print(f"{ood_path.name:<20} | {val_status:<18} | {pred_cls:<18} | {conf*100:.1f}% | {entropy:.3f} | {uncertain}")

    print("\n" + "=" * 60)
    print("[*] Robustness and OOD Testing Suite Complete.")
    print("=" * 60 + "\n")

if __name__ == "__main__":
    main()
