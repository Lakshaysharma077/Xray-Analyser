import torch
from torchvision import transforms
from PIL import Image
import numpy as np
from pathlib import Path
from covidClassifier import CovidClassifier, XrayPreprocessTransform
from collections import Counter

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "d:/Projects/Xray-Ip/backend/python_ml/covid_densenet_complete_model.pth"

checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
class_names = checkpoint.get('class_names', ["COVID19", "LUNG_OPACITY", "VIRAL_PNEUMONIA", "normal"])
model = CovidClassifier(num_classes=len(class_names))
model.load_state_dict(checkpoint['model_state_dict'])
model.to(DEVICE)
model.eval()

# Preprocess used in app.py now
preprocess_fn = XrayPreprocessTransform(apply_clahe=True, crop_margins=True)
resize_normalize = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

def analyze_uploads():
    upload_dir = Path("d:/Projects/Xray-Ip/backend/uploads")
    if not upload_dir.exists():
        print("Uploads directory not found")
        return
        
    images = list(upload_dir.glob("*.jpg")) + list(upload_dir.glob("*.png")) + list(upload_dir.glob("*.jpeg")) + list(upload_dir.glob("*.webp"))
    print(f"Total uploaded files found: {len(images)}")
    
    preds = []
    for img_path in images:
        try:
            image_pil = Image.open(img_path)
            preprocessed_pil = preprocess_fn(image_pil)
            input_tensor = resize_normalize(preprocessed_pil).unsqueeze(0).to(DEVICE)
            
            with torch.no_grad():
                output = model(input_tensor)
                probs = torch.softmax(output, dim=1)[0]
                pred_idx = torch.argmax(probs).item()
                preds.append(class_names[pred_idx])
        except Exception as e:
            pass
            
    counts = Counter(preds)
    print("\nUpload predictions breakdown (With Preprocessing & New Model):")
    for cls, count in counts.items():
        print(f"  {cls}: {count} ({count/len(preds)*100:.2f}%)")

if __name__ == "__main__":
    analyze_uploads()
