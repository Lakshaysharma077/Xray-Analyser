import torch
from torchvision import transforms
from PIL import Image
import numpy as np
from pathlib import Path
from covidClassifier import CovidClassifier

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "d:/Projects/Xray-Ip/backend/python_ml/covid_densenet_complete_model.pth"

checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
class_names = checkpoint.get('class_names', ["COVID19", "LUNG_OPACITY", "VIRAL_PNEUMONIA", "normal"])
model = CovidClassifier(num_classes=len(class_names))
model.load_state_dict(checkpoint['model_state_dict'])
model.to(DEVICE)
model.eval()

preprocess = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

def test_uploads():
    upload_dir = Path("d:/Projects/Xray-Ip/backend/uploads")
    if not upload_dir.exists():
        print("Uploads directory not found")
        return
        
    images = list(upload_dir.glob("*.jpg")) + list(upload_dir.glob("*.png")) + list(upload_dir.glob("*.jpeg"))
    
    print(f"Testing {len(images)} uploaded images:")
    for img_path in images:
        # Load raw
        image_pil = Image.open(img_path)
        
        # 1. No preprocessing other than standard transforms
        img_raw = image_pil.convert("RGB")
        tensor_raw = preprocess(img_raw).unsqueeze(0).to(DEVICE)
        
        # 2. Preprocessing using XrayPreprocessTransform
        from covidClassifier import XrayPreprocessTransform
        preprocess_fn = XrayPreprocessTransform(apply_clahe=True, crop_margins=True)
        img_processed = preprocess_fn(image_pil)
        tensor_processed = preprocess(img_processed).unsqueeze(0).to(DEVICE)
        
        with torch.no_grad():
            out_raw = model(tensor_raw)
            probs_raw = torch.softmax(out_raw, dim=1)[0]
            idx_raw = torch.argmax(probs_raw).item()
            conf_raw = probs_raw[idx_raw].item()
            
            out_proc = model(tensor_processed)
            probs_proc = torch.softmax(out_proc, dim=1)[0]
            idx_proc = torch.argmax(probs_proc).item()
            conf_proc = probs_proc[idx_proc].item()
            
        print(f"File: {img_path.name}")
        print(f"  RAW:       {class_names[idx_raw]} ({conf_raw*100:.2f}%)")
        print(f"  PROCESSED: {class_names[idx_proc]} ({conf_proc*100:.2f}%)")

if __name__ == "__main__":
    test_uploads()
