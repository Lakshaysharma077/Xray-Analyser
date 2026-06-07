import torch
from torchvision import transforms
from PIL import Image
import numpy as np
import hashlib
from pathlib import Path
from covidClassifier import CovidClassifier, XrayPreprocessTransform
import cv2

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "d:/Projects/Xray-Ip/backend/python_ml/covid_densenet_complete_model.pth"

# Load the model
checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
class_names = checkpoint.get('class_names', ["COVID19", "LUNG_OPACITY", "VIRAL_PNEUMONIA", "normal"])
model = CovidClassifier(num_classes=len(class_names))
model.load_state_dict(checkpoint['model_state_dict'])
model.to(DEVICE)
model.eval()

def file_hash(filepath):
    h = hashlib.md5()
    with open(filepath, 'rb') as f:
        for chunk in iter(lambda: f.read(8192), b''):
            h.update(chunk)
    return h.hexdigest()

def find_matching_file(uploaded_path):
    uploaded_hash = file_hash(uploaded_path)
    dataset_dir = Path("d:/Projects/Xray-Ip/backend/python_ml/dataset")
    for filepath in dataset_dir.glob("**/*.*"):
        if filepath.suffix.lower() in ['.png', '.jpg', '.jpeg']:
            try:
                if file_hash(filepath) == uploaded_hash:
                    return filepath
            except Exception:
                pass
    return None

def test_single_upload(uploaded_path):
    image_pil = Image.open(uploaded_path)
    print(f"\n==========================================")
    print(f"File: {uploaded_path.name}")
    print(f"  Size: {image_pil.size} | Mode: {image_pil.mode}")
    
    # Check dataset match
    match = find_matching_file(uploaded_path)
    if match:
        print(f"  Matches dataset: {match.relative_to(Path('d:/Projects/Xray-Ip/backend/python_ml'))}")
        print(f"  True dataset class: {match.parent.name}")
    else:
        print(f"  No hash match in dataset.")
        
    # Run prediction under different preprocessors:
    # 1. Standard preprocessor (which uses adaptive blur, meaning >=220 will blur, <220 won't)
    preproc_standard = XrayPreprocessTransform(apply_clahe=True, crop_margins=True, min_dim_threshold=220)
    # 2. Preprocessor with Gaussian Blur FORCED ON
    preproc_blur_on = XrayPreprocessTransform(apply_clahe=True, crop_margins=True, min_dim_threshold=0)
    # 3. Preprocessor with Gaussian Blur FORCED OFF
    preproc_blur_off = XrayPreprocessTransform(apply_clahe=True, crop_margins=True, min_dim_threshold=999999)
    
    resize_normalize = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ])
    
    for name, preproc in [("Adaptive Blur (Standard)", preproc_standard), 
                          ("Forced Blur ON", preproc_blur_on), 
                          ("Forced Blur OFF", preproc_blur_off)]:
        processed_pil = preproc(image_pil.convert("RGB"))
        input_tensor = resize_normalize(processed_pil).unsqueeze(0).to(DEVICE)
        
        with torch.no_grad():
            output = model(input_tensor)
            # Use T = 0.25 (same as app.py override)
            probs = torch.softmax(output / 0.25, dim=1)[0]
            pred_idx = torch.argmax(probs).item()
            conf = probs[pred_idx].item()
            
        print(f"  {name:<25}: {class_names[pred_idx]:<18} ({conf*100:.2f}%)")
        # Print all class scores
        scores_str = ", ".join(f"{class_names[i]}: {probs[i].item()*100:.1f}%" for i in range(len(class_names)))
        print(f"    Scores: {scores_str}")

def main():
    upload_dir = Path("d:/Projects/Xray-Ip/backend/uploads")
    # Get the latest 4 uploads from 00:17 and 00:18
    files = [
        "6a0fe44e02d8bcc337702581_1779734909242.png",
        "6a0fe44e02d8bcc337702581_1779734868206.png",
        "6a0fe44e02d8bcc337702581_1779734855460.jpg",
        "6a0fe44e02d8bcc337702581_1779734827839.jpeg"
    ]
    for fn in files:
        path = upload_dir / fn
        if path.exists():
            test_single_upload(path)

if __name__ == "__main__":
    main()
