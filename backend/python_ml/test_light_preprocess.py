import torch
import torch.nn as nn
from torchvision import transforms, datasets
from torch.utils.data import DataLoader, Subset
from PIL import Image
import numpy as np
from pathlib import Path
from covidClassifier import CovidClassifier
import random

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "d:/Projects/Xray-Ip/backend/python_ml/covid_densenet_complete_model.pth"

def light_preprocess_fn(img):
    # 1. Convert PIL image to grayscale
    img_gray = img.convert("L")
    img_np = np.array(img_gray)

    # 2. Border removal (find bounding box of non-black pixels)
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

    # 3. Pad to square to preserve aspect ratio
    w, h = img_cropped.size
    max_wh = max(w, h)
    new_img = Image.new("L", (max_wh, max_wh), 0)
    new_img.paste(img_cropped, ((max_wh - w) // 2, (max_wh - h) // 2))

    return new_img.convert("RGB")

def test_light_preprocess():
    checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
    class_names = checkpoint.get('class_names', ["COVID19", "LUNG_OPACITY", "VIRAL_PNEUMONIA", "normal"])
    model = CovidClassifier(num_classes=len(class_names))
    model.load_state_dict(checkpoint['model_state_dict'])
    model.to(DEVICE)
    model.eval()

    transform_light = transforms.Compose([
        transforms.Lambda(light_preprocess_fn),
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
    ])

    # Let's run this on validation split (subsampled for speed)
    val_dir = "d:/Projects/Xray-Ip/backend/python_ml/dataset/val"
    if not Path(val_dir).exists():
        print("Val split not found")
        return

    ds = datasets.ImageFolder(val_dir, transform=transform_light)
    # Group indices by class
    class_indices = {}
    for idx, (_, label) in enumerate(ds.imgs):
        if label not in class_indices:
            class_indices[label] = []
        class_indices[label].append(idx)
    
    # Subsample indices (max 50 per class)
    sub_indices = []
    random.seed(42)
    for label, idxs in class_indices.items():
        sampled = random.sample(idxs, min(len(idxs), 50))
        sub_indices.extend(sampled)

    sub_ds = Subset(ds, sub_indices)
    loader = DataLoader(sub_ds, batch_size=32, shuffle=False)

    correct = 0
    total = 0
    with torch.no_grad():
        for images, labels in loader:
            images = images.to(DEVICE)
            outputs = model(images)
            _, preds = torch.max(outputs, 1)
            correct += (preds.cpu() == labels).sum().item()
            total += labels.size(0)

    print(f"Accuracy with Light Preprocessing on Val Subset: {correct/total*100:.2f}%")

if __name__ == "__main__":
    test_light_preprocess()
