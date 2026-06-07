import torch
from torchvision import transforms
from PIL import Image
import numpy as np
from pathlib import Path
from covidClassifier import CovidClassifier
from collections import Counter

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "d:/Projects/Xray-Ip/backend/python_ml/covid_densenet_complete_model.pth"

checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
class_names = checkpoint.get('class_names', ["COVID19", "LUNG_OPACITY", "VIRAL_PNEUMONIA", "normal"])
model = CovidClassifier(num_classes=len(class_names))
model.load_state_dict(checkpoint['model_state_dict'])
model.to(DEVICE)
model.eval()

# Stats of the dataset
TARGET_MEAN = 119.68
TARGET_STD = 39.65

def histogram_matching_fn(img):
    img_gray = img.convert("L")
    img_np = np.array(img_gray).astype(np.float32)
    
    # Calculate stats of the current image
    current_mean = np.mean(img_np)
    current_std = np.std(img_np)
    
    if current_std > 1.0:
        # Standardize and shift to target mean and std
        img_np = (img_np - current_mean) * (TARGET_STD / current_std) + TARGET_MEAN
        img_np = np.clip(img_np, 0, 255).astype(np.uint8)
    else:
        img_np = img_np.astype(np.uint8)
        
    return Image.fromarray(img_np).convert("RGB")

preprocess_raw = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

preprocess_matched = transforms.Compose([
    transforms.Lambda(histogram_matching_fn),
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

def test_uploads():
    upload_dir = Path("d:/Projects/Xray-Ip/backend/uploads")
    if not upload_dir.exists():
        print("Uploads dir not found")
        return
        
    images = list(upload_dir.glob("*.jpg")) + list(upload_dir.glob("*.png")) + list(upload_dir.glob("*.jpeg")) + list(upload_dir.glob("*.webp"))
    
    preds_raw = []
    preds_matched = []
    
    for img_path in images:
        try:
            image_pil = Image.open(img_path)
            
            # Raw
            tensor_raw = preprocess_raw(image_pil.convert("RGB")).unsqueeze(0).to(DEVICE)
            # Matched
            tensor_matched = preprocess_matched(image_pil).unsqueeze(0).to(DEVICE)
            
            with torch.no_grad():
                out_raw = model(tensor_raw)
                pred_raw_idx = torch.argmax(out_raw, dim=1).item()
                preds_raw.append(class_names[pred_raw_idx])
                
                out_matched = model(tensor_matched)
                pred_matched_idx = torch.argmax(out_matched, dim=1).item()
                preds_matched.append(class_names[pred_matched_idx])
        except Exception as e:
            pass
            
    print("RAW Preds:")
    counts_raw = Counter(preds_raw)
    for c, count in counts_raw.items():
        print(f"  {c}: {count}")
        
    print("\nHISTOGRAM MATCHED Preds:")
    counts_matched = Counter(preds_matched)
    for c, count in counts_matched.items():
        print(f"  {c}: {count}")

if __name__ == "__main__":
    test_uploads()
