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

def scan_opacity_app_logic():
    if not os.path.exists(MODEL_PATH):
        return

    checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
    num_classes = checkpoint.get('num_classes', 4)
    class_names = checkpoint.get('class_names', ["COVID19", "LUNG_OPACITY", "VIRAL_PNEUMONIA", "normal"])
    model = CovidClassifier(num_classes=num_classes)
    model.load_state_dict(checkpoint['model_state_dict'])
    model.to(DEVICE)
    model.eval()

    def preprocess_app(image_pil):
        # Exact logic from app.py
        img_gray = np.array(image_pil.convert("L"))
        mask = img_gray > 235
        img_gray[mask] = 180
        image_pil = Image.fromarray(img_gray).convert("RGB")
        
        transform = transforms.Compose([
            transforms.Resize((224, 224)),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ])
        return transform(image_pil).unsqueeze(0).to(DEVICE)

    test_dir = Path("d:/Projects/Xray-Ip/backend/python_ml/dataset/test/LUNG_OPACITY")
    if not test_dir.exists():
        return

    test_images = list(test_dir.glob("*.png"))[:50]

    print(f"Testing 50 Lung Opacity images WITH APP LOGIC (Clipping)...\n")
    
    preds = []
    for img_path in test_images:
        image = Image.open(img_path)
        input_tensor = preprocess_app(image)
        
        with torch.no_grad():
            output = model(input_tensor)
            pred_idx = torch.argmax(output, dim=1).item()
            preds.append(class_names[pred_idx])

    counts = Counter(preds)
    print("Summary:")
    for cls, count in counts.items():
        print(f"  {cls}: {count} ({count/len(test_images)*100:.2f}%)")

if __name__ == "__main__":
    scan_opacity_app_logic()
