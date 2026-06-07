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
        print(f"Model not found at {MODEL_PATH}")
        return

    checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
    num_classes = checkpoint.get('num_classes', 4)
    class_names = checkpoint.get('class_names', ["COVID19", "LUNG_OPACITY", "NORMAL", "VIRAL_PNEUMONIA"])
    model = CovidClassifier(num_classes=num_classes)
    model.load_state_dict(checkpoint['model_state_dict'])
    model.to(DEVICE)
    model.eval()

    # Preprocessing logic from app.py
    def preprocess_app(image_pil):
        # 2. Convert to grayscale for medical processing
        img_gray = np.array(image_pil.convert("L"))
        
        # 3. Apply Intensity Clipping
        mask = img_gray > 240
        img_gray[mask] = 180
        
        # 4. Apply CLAHE
        clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
        img_clahe = clahe.apply(img_gray)
        
        # 5. Slight Gaussian Blur
        img_blurred = cv2.GaussianBlur(img_clahe, (3, 3), 0)
        
        # Convert back to PIL
        image_pil = Image.fromarray(img_blurred).convert("RGB")
        
        # 6. Apply standard normalization and resize
        transform = transforms.Compose([
            transforms.Resize((224, 224), interpolation=transforms.InterpolationMode.BICUBIC),
            transforms.ToTensor(),
            transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
        ])
        return transform(image_pil).unsqueeze(0).to(DEVICE)

    test_dir = Path("d:/Projects/Xray-Ip/backend/python_ml/dataset/test/VIRAL_PNEUMONIA")
    test_images = list(test_dir.glob("*.png"))[:10]

    print(f"Testing {len(test_images)} Viral Pneumonia images...\n")
    
    correct = 0
    for img_path in test_images:
        image = Image.open(img_path)
        input_tensor = preprocess_app(image)
        
        with torch.no_grad():
            output = model(input_tensor)
            probs = torch.softmax(output, dim=1)
            pred_idx = torch.argmax(probs, dim=1).item()
            confidence = probs[0][pred_idx].item()
            
            pred_class = class_names[pred_idx]
            is_correct = (pred_class == "VIRAL_PNEUMONIA")
            if is_correct: correct += 1
            
            print(f"Image: {img_path.name}")
            print(f"  Prediction: {pred_class} ({confidence*100:.2f}%)")
            # print(f"  All: {[f'{c}: {p*100:.2f}%' for c, p in zip(class_names, probs[0])]}")

    print(f"\nAccuracy on 10 samples: {correct/10*100:.2f}%")

if __name__ == "__main__":
    check_vp()
