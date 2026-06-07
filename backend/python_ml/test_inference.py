import torch
import torch.nn as nn
from torchvision import transforms
from PIL import Image
from pathlib import Path
from covidClassifier import CovidClassifier
import os
import numpy as np
from collections import Counter

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "d:/Projects/Xray-Ip/backend/python_ml/covid_densenet_complete_model.pth"

def scan_full_test_set():
    if not os.path.exists(MODEL_PATH):
        return

    checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
    class_names = checkpoint.get('class_names', ["COVID19", "LUNG_OPACITY", "NORMAL", "VIRAL_PNEUMONIA"])
    model = CovidClassifier(num_classes=len(class_names))
    model.load_state_dict(checkpoint['model_state_dict'])
    model.to(DEVICE)
    model.eval()

    from covidClassifier import XrayPreprocessTransform
    preprocess = transforms.Compose([
        XrayPreprocessTransform(apply_clahe=True, crop_margins=True),
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ])

    test_root = Path("d:/Projects/Xray-Ip/backend/python_ml/dataset/test")
    
    for class_folder in sorted(os.listdir(test_root)):
        class_path = test_root / class_folder
        if not class_path.is_dir(): continue
        
        images = list(class_path.glob("*.png")) + list(class_path.glob("*.jpg")) + list(class_path.glob("*.jpeg"))
        if not images: continue
        
        print(f"\nScanning class: {class_folder} ({len(images)} images)")
        
        preds = []
        for img_path in images[:100]: # Limit to 100 per class for speed
            image = Image.open(img_path).convert("RGB")
            input_tensor = preprocess(image).unsqueeze(0).to(DEVICE)
            with torch.no_grad():
                output = model(input_tensor)
                pred_idx = torch.argmax(output, dim=1).item()
                preds.append(class_names[pred_idx])
        
        counts = Counter(preds)
        for cls, count in counts.items():
            print(f"  -> Predicted {cls}: {count}")

if __name__ == "__main__":
    scan_full_test_set()
