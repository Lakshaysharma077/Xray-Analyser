import torch
import torch.nn as nn
from torchvision import transforms
from PIL import Image
from pathlib import Path
from covidClassifier import CovidClassifier
import os
import cv2
import numpy as np

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "d:/Projects/Xray-Ip/backend/python_ml/covid_densenet_complete_model.pth"

def check_vp():
    if not os.path.exists(MODEL_PATH):
        return

    checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
    num_classes = checkpoint.get('num_classes', 4)
    class_names = checkpoint.get('class_names', ["COVID19", "LUNG_OPACITY", "NORMAL", "VIRAL_PNEUMONIA"])
    model = CovidClassifier(num_classes=num_classes)
    model.load_state_dict(checkpoint['model_state_dict'])
    model.to(DEVICE)
    model.eval()

    # Original training transform (without CLAHE/Blur)
    transform_simple = transforms.Compose([
        transforms.Resize((224, 224), interpolation=transforms.InterpolationMode.BICUBIC),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ])

    test_dir = Path("d:/Projects/Xray-Ip/backend/python_ml/dataset/test/VIRAL_PNEUMONIA")
    test_images = list(test_dir.glob("*.png"))[:10]

    print(f"Testing 10 Viral Pneumonia images WITHOUT extra preprocessing...\n")
    
    correct = 0
    for img_path in test_images:
        image = Image.open(img_path).convert("RGB")
        input_tensor = transform_simple(image).unsqueeze(0).to(DEVICE)
        
        with torch.no_grad():
            output = model(input_tensor)
            probs = torch.softmax(output, dim=1)
            pred_idx = torch.argmax(probs, dim=1).item()
            confidence = probs[0][pred_idx].item()
            
            pred_class = class_names[pred_idx]
            if pred_class == "VIRAL_PNEUMONIA": correct += 1
            
            print(f"Image: {img_path.name} -> {pred_class} ({confidence*100:.2f}%)")

    print(f"\nAccuracy: {correct/10*100:.2f}%")

if __name__ == "__main__":
    check_vp()
