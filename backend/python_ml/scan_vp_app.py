import torch
from torchvision import transforms
from PIL import Image
from covidClassifier import CovidClassifier
import os
from pathlib import Path

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "d:/Projects/Xray-Ip/backend/python_ml/covid_densenet_complete_model.pth"

def scan_vp_with_app_preprocess():
    checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
    class_names = checkpoint.get('class_names', [])
    model = CovidClassifier(num_classes=len(class_names))
    model.load_state_dict(checkpoint['model_state_dict'])
    model.to(DEVICE)
    model.eval()
    
    # App.py style preprocess
    preprocess = transforms.Compose([
        transforms.Resize(256),
        transforms.CenterCrop(224),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ])

    vp_dir = Path("d:/Projects/Xray-Ip/backend/python_ml/dataset/test/VIRAL_PNEUMONIA")
    images = list(vp_dir.glob("*.png"))[:20]
    
    print(f"Scanning {len(images)} VP images with app.py preprocess...")
    for img_path in images:
        image = Image.open(img_path).convert("RGB")
        input_tensor = preprocess(image).unsqueeze(0).to(DEVICE)
        
        with torch.no_grad():
            output = model(input_tensor)
            probs = torch.softmax(output, dim=1)[0]
            pred_idx = torch.argmax(probs).item()
            conf = probs[pred_idx].item()
            
        print(f"  {img_path.name}: {class_names[pred_idx]} ({conf*100:.2f}%)")

if __name__ == "__main__":
    scan_vp_with_app_preprocess()
