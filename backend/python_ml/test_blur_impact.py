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

class XrayPreprocessVariant(object):
    def __init__(self, apply_clahe=True, crop_margins=True, apply_blur=True):
        self.apply_clahe = apply_clahe
        self.crop_margins = crop_margins
        self.apply_blur = apply_blur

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

        # 5. Gaussian Blur
        if self.apply_blur:
            img_processed = cv2.GaussianBlur(img_processed, (3, 3), 0)

        return Image.fromarray(img_processed).convert("RGB")

def print_metrics(all_preds, all_labels, class_names):
    num_classes = len(class_names)
    conf_matrix = np.zeros((num_classes, num_classes), dtype=int)
    for pred, label in zip(all_preds, all_labels):
        conf_matrix[label][pred] += 1

    precision = np.zeros(num_classes)
    recall = np.zeros(num_classes)
    f1 = np.zeros(num_classes)

    for c in range(num_classes):
        tp = conf_matrix[c][c]
        fp = conf_matrix[:, c].sum() - tp
        fn = conf_matrix[c, :].sum() - tp

        precision[c] = tp / (tp + fp) if (tp + fp) > 0 else 0.0
        recall[c] = tp / (tp + fn) if (tp + fn) > 0 else 0.0
        f1[c] = (2 * precision[c] * recall[c] / (precision[c] + recall[c])
                 if (precision[c] + recall[c]) > 0 else 0.0)

    print(f"\n  {'Class':<20} {'Precision':>10} {'Recall':>10} {'F1':>10}")
    print("  " + "-" * 52)
    for i, name in enumerate(class_names):
        print(f"  {name:<20} {precision[i]:>10.4f} {recall[i]:>10.4f} {f1[i]:>10.4f}")
    print("  " + "-" * 52)
    print(f"  {'MACRO AVERAGE':<20} {precision.mean():>10.4f} {recall.mean():>10.4f} {f1.mean():>10.4f}")
    
    print("\n  Confusion Matrix:")
    print("  " + " ".join(f"{name[:10]:>10}" for name in class_names))
    for i, name in enumerate(class_names):
        print(f"  {name[:10]:<10} " + " ".join(f"{conf_matrix[i][j]:10d}" for j in range(num_classes)))

def evaluate_and_print(apply_blur):
    preproc = XrayPreprocessVariant(apply_clahe=True, crop_margins=True, apply_blur=apply_blur)
    transform = transforms.Compose([
        preproc,
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])
    
    val_dir = "d:/Projects/Xray-Ip/backend/python_ml/dataset/val"
    ds = datasets.ImageFolder(val_dir, transform=transform)
    loader = DataLoader(ds, batch_size=128, shuffle=False, num_workers=0)
    
    all_preds = []
    all_labels = []
    
    with torch.no_grad():
        for images, labels in loader:
            images = images.to(DEVICE)
            outputs = model(images)
            _, preds = torch.max(outputs, 1)
            all_preds.extend(preds.cpu().numpy())
            all_labels.extend(labels.numpy())
            
    print(f"\n==========================================")
    print(f"RESULTS WITH {'BLUR' if apply_blur else 'NO BLUR'}")
    print(f"==========================================")
    print_metrics(all_preds, all_labels, class_names)

if __name__ == "__main__":
    evaluate_and_print(apply_blur=False)
