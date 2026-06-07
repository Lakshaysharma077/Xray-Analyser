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

def light_preprocess_fn(img):
    img_gray = img.convert("L")
    img_np = np.array(img_gray)

    # Border removal
    mask = img_np > 10
    if mask.any():
        rows = np.any(mask, axis=1)
        cols = np.any(mask, axis=0)
        ymin, ymax = np.where(rows)[0][[0, -1]]
        xmin, xmax = np.where(cols)[0][[0, -1]]
        if ymax > ymin and xmax > xmin:
            img_cropped = img_gray.crop((xmin, ymin, xmax + 1, ymax + 1))
        else:
            img_cropped = img_gray
    else:
        img_cropped = img_gray

    # Pad to square
    w, h = img_cropped.size
    max_wh = max(w, h)
    new_img = Image.new("L", (max_wh, max_wh), 0)
    new_img.paste(img_cropped, ((max_wh - w) // 2, (max_wh - h) // 2))

    return new_img.convert("RGB")

preprocess_raw = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

preprocess_light = transforms.Compose([
    transforms.Lambda(light_preprocess_fn),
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
    preds_light = []
    
    for img_path in images:
        try:
            image_pil = Image.open(img_path)
            
            # Raw
            tensor_raw = preprocess_raw(image_pil.convert("RGB")).unsqueeze(0).to(DEVICE)
            # Light
            tensor_light = preprocess_light(image_pil).unsqueeze(0).to(DEVICE)
            
            with torch.no_grad():
                out_raw = model(tensor_raw)
                pred_raw_idx = torch.argmax(out_raw, dim=1).item()
                preds_raw.append(class_names[pred_raw_idx])
                
                out_light = model(tensor_light)
                pred_light_idx = torch.argmax(out_light, dim=1).item()
                preds_light.append(class_names[pred_light_idx])
        except Exception as e:
            pass
            
    print("RAW Preds:")
    counts_raw = Counter(preds_raw)
    for c, count in counts_raw.items():
        print(f"  {c}: {count}")
        
    print("\nLIGHT PREPROCESSED Preds:")
    counts_light = Counter(preds_light)
    for c, count in counts_light.items():
        print(f"  {c}: {count}")

if __name__ == "__main__":
    test_uploads()
