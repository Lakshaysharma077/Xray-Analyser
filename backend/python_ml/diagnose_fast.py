"""
Diagnostic script: Tests current model with BOTH pipelines side-by-side on a subset of the dataset.
"""
import sys
if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

import torch
import numpy as np
from torchvision import transforms, datasets
from torch.utils.data import DataLoader, Subset
from pathlib import Path
from collections import Counter
from covidClassifier import CovidClassifier, XrayPreprocessTransform
import random

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "./covid_densenet_complete_model.pth"

def main():
    # Load model
    checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
    class_names = checkpoint.get('class_names', [])
    num_classes = checkpoint.get('num_classes', len(class_names))
    temperature = checkpoint.get('temperature', 1.0)
    
    model = CovidClassifier(num_classes=num_classes)
    model.load_state_dict(checkpoint['model_state_dict'])
    model.to(DEVICE)
    model.eval()

    print(f"Model classes: {class_names}")
    print(f"Temperature: {temperature}")
    print(f"Device: {DEVICE}")
    
    # Pipeline A: Raw (no XrayPreprocessTransform)
    transform_raw = transforms.Compose([
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])

    # Pipeline B: With XrayPreprocessTransform (matching train.py val_transform)
    transform_preproc = transforms.Compose([
        XrayPreprocessTransform(apply_clahe=True, crop_margins=True),
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])

    for split in ['val', 'test']:
        split_dir = f"./dataset/{split}"
        if not Path(split_dir).exists():
            continue

        print(f"\n{'='*70}")
        print(f"  SPLIT: {split.upper()} (Subsampled to max 50 images per class)")
        print(f"{'='*70}")

        # To ensure we sub-sample the same indices for both pipelines, we first load without transform or with dummy
        temp_ds = datasets.ImageFolder(split_dir)
        # Group indices by class
        class_indices = {}
        for idx, (_, label) in enumerate(temp_ds.imgs):
            if label not in class_indices:
                class_indices[label] = []
            class_indices[label].append(idx)
        
        # Subsample indices
        sub_indices = []
        random.seed(42)
        for label, idxs in class_indices.items():
            sampled = random.sample(idxs, min(len(idxs), 50))
            sub_indices.extend(sampled)

        for label, tfm, name in [(transform_raw, transform_raw, "Pipeline A (Raw)"),
                                   (transform_preproc, transform_preproc, "Pipeline B (Preprocessed)")]:
            ds = datasets.ImageFolder(split_dir, transform=tfm)
            sub_ds = Subset(ds, sub_indices)
            loader = DataLoader(sub_ds, batch_size=32, shuffle=False, num_workers=0)

            all_preds = []
            all_labels = []
            with torch.no_grad():
                for images, labels in loader:
                    images = images.to(DEVICE)
                    outputs = model(images)
                    _, preds = torch.max(outputs, 1)
                    all_preds.extend(preds.cpu().numpy())
                    all_labels.extend(labels.cpu().numpy())

            # Per-class accuracy
            correct = sum(1 for p, l in zip(all_preds, all_labels) if p == l)
            total = len(all_labels)
            overall_acc = correct / total * 100

            print(f"\n  {name}: Overall Accuracy = {overall_acc:.2f}%")
            
            # Per-class breakdown
            for cls_idx, cls_name in enumerate(ds.classes):
                cls_mask = [i for i, l in enumerate(all_labels) if l == cls_idx]
                if not cls_mask:
                    continue
                cls_correct = sum(1 for i in cls_mask if all_preds[i] == cls_idx)
                cls_total = len(cls_mask)
                cls_acc = cls_correct / cls_total * 100
                
                # What are the wrong predictions?
                wrong_preds = Counter(ds.classes[all_preds[i]] for i in cls_mask if all_preds[i] != cls_idx)
                wrong_str = ", ".join(f"{k}:{v}" for k, v in wrong_preds.most_common(3)) if wrong_preds else "none"
                
                print(f"    {cls_name:<20} {cls_correct}/{cls_total} ({cls_acc:.1f}%) | misclassified as: {wrong_str}")

if __name__ == "__main__":
    main()
