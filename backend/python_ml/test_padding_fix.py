import torch
from torchvision import transforms
from PIL import Image
import numpy as np
from pathlib import Path
from covidClassifier import CovidClassifier
import cv2

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "d:/Projects/Xray-Ip/backend/python_ml/covid_densenet_complete_model.pth"

checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
class_names = checkpoint.get('class_names', ["COVID19", "LUNG_OPACITY", "VIRAL_PNEUMONIA", "normal"])
model = CovidClassifier(num_classes=len(class_names))
model.load_state_dict(checkpoint['model_state_dict'])
model.to(DEVICE)
model.eval()

# Modified preprocessor that pads to square at the end
class RobustXrayPreprocess(object):
    def __init__(self, apply_clahe=True, crop_margins=True):
        self.apply_clahe = apply_clahe
        self.crop_margins = crop_margins

    def __call__(self, img):
        # 1. Resize to 256x256 (or dynamic resize)
        # Let's keep dynamic size to preserve aspect ratio
        img_gray = img.convert("L")
        img_gray = img_gray.resize((256, int(256 * img.size[1] / img.size[0])))
        img_np = np.array(img_gray)

        # 2. Border removal
        mask = img_np > 10
        if mask.any():
            rows = np.any(mask, axis=1)
            cols = np.any(mask, axis=0)
            ymin, ymax = np.where(rows)[0][[0, -1]]
            xmin, xmax = np.where(cols)[0][[0, -1]]
            if ymax > ymin and xmax > xmin:
                img_cropped = img_np[ymin:ymax+1, xmin:xmax+1]
            else:
                img_cropped = img_np
        else:
            img_cropped = img_np

        # 3. Crop peripheral margins
        if self.crop_margins:
            h, w = img_cropped.shape
            margin_h = int(0.075 * h)
            margin_w = int(0.075 * w)
            ymin = margin_h
            ymax = h - margin_h
            xmin = margin_w
            xmax = w - margin_w
            if ymax > ymin and xmax > xmin:
                img_cropped = img_cropped[ymin:ymax, xmin:xmax]

        # 4. Apply CLAHE
        if self.apply_clahe:
            clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
            img_processed = clahe.apply(img_cropped)
        else:
            img_processed = img_cropped

        # 5. Gaussian Blur
        img_processed = cv2.GaussianBlur(img_processed, (3, 3), 0)

        # 6. Pad to square (preserve aspect ratio)
        h_proc, w_proc = img_processed.shape
        max_dim = max(h_proc, w_proc)
        padded_np = np.zeros((max_dim, max_dim), dtype=np.uint8)
        
        y_offset = (max_dim - h_proc) // 2
        x_offset = (max_dim - w_proc) // 2
        padded_np[y_offset:y_offset+h_proc, x_offset:x_offset+w_proc] = img_processed

        return Image.fromarray(padded_np).convert("RGB")

# Get latest upload
upload_dir = Path("d:/Projects/Xray-Ip/backend/uploads")
files = sorted(list(upload_dir.glob("*.jpeg")) + list(upload_dir.glob("*.jpg")) + list(upload_dir.glob("*.png")), key=lambda f: f.stat().st_mtime, reverse=True)
latest_file = files[0]
print(f"Testing padding fix on: {latest_file.name}")

image_pil = Image.open(latest_file)

preprocess_fn = RobustXrayPreprocess(apply_clahe=True, crop_margins=True)
preprocessed_pil = preprocess_fn(image_pil)
preprocessed_pil.save("preprocessed_padded_debug.png")

resize_normalize = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

input_tensor = resize_normalize(preprocessed_pil).unsqueeze(0).to(DEVICE)

with torch.no_grad():
    output = model(input_tensor)
    probs = torch.softmax(output, dim=1)[0]
    
    print("\nModel Output (Logits):", output.cpu().numpy()[0])
    print("Model Output (Probabilities):")
    for i, c in enumerate(class_names):
        print(f"  {c}: {probs[i].item()*100:.2f}%")
