import torch
from torchvision import datasets, transforms
from torch.utils.data import DataLoader
import numpy as np
import cv2
from PIL import Image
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

class XrayPreprocessAdaptive(object):
    def __init__(self, apply_clahe=True, crop_margins=True, min_dim_threshold=220):
        self.apply_clahe = apply_clahe
        self.crop_margins = crop_margins
        self.min_dim_threshold = min_dim_threshold

    def __call__(self, img):
        # 1. Resize to 256x256 first
        img_resized = img.resize((256, 256))
        img_gray = np.array(img_resized.convert("L"))

        # 2. Border removal
        mask = img_gray > 10
        if mask.any():
            rows = np.any(mask, axis=1)
            cols = np.any(mask, axis=0)
            ymin, ymax = np.where(rows)[0][[0, -1]]
            xmin, xmax = np.where(cols)[0][[0, -1]]
            if ymax > ymin and xmax > xmin:
                img_cropped = img_gray[ymin:ymax+1, xmin:xmax+1]
            else:
                img_cropped = img_gray
        else:
            img_cropped = img_gray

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

        # 5. Adaptive Gaussian Blur based on original min dimension
        orig_w, orig_h = img.size
        if min(orig_w, orig_h) >= self.min_dim_threshold:
            img_processed = cv2.GaussianBlur(img_processed, (3, 3), 0)

        return Image.fromarray(img_processed).convert("RGB")

def compute_macro_f1(all_preds, all_labels, num_classes):
    conf_matrix = np.zeros((num_classes, num_classes), dtype=int)
    for pred, label in zip(all_preds, all_labels):
        conf_matrix[label][pred] += 1

    f1 = np.zeros(num_classes)
    for c in range(num_classes):
        tp = conf_matrix[c][c]
        fp = conf_matrix[:, c].sum() - tp
        fn = conf_matrix[c, :].sum() - tp

        precision = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        recall = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1[c] = (2 * precision * recall / (precision + recall)
                 if (precision + recall) > 0 else 0.0)

    return f1.mean()

def evaluate():
    preproc = XrayPreprocessAdaptive(apply_clahe=True, crop_margins=True, min_dim_threshold=220)
    transform = transforms.Compose([
        preproc,
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])
    
    val_dir = "d:/Projects/Xray-Ip/backend/python_ml/dataset/val"
    ds = datasets.ImageFolder(val_dir, transform=transform)
    loader = DataLoader(ds, batch_size=128, shuffle=False, num_workers=0, pin_memory=True)
    
    correct = 0
    total = 0
    all_preds = []
    all_labels = []
    
    with torch.no_grad():
        for images, labels in loader:
            images = images.to(DEVICE)
            outputs = model(images)
            _, preds = torch.max(outputs, 1)
            correct += (preds == labels.to(DEVICE)).sum().item()
            total += labels.size(0)
            all_preds.extend(preds.cpu().numpy())
            all_labels.extend(labels.numpy())
            
    acc = correct / total * 100
    macro_f1 = compute_macro_f1(all_preds, all_labels, len(class_names))
    
    print(f"Validation results with ADAPTIVE Blur:")
    print(f"  Accuracy: {acc:.2f}% ({correct}/{total})")
    print(f"  Macro F1: {macro_f1:.4f}")
    
if __name__ == "__main__":
    evaluate()
