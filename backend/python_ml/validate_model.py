"""
Post-Training Validation Suite
===============================
Comprehensive validation covering all risks:
  1. Per-class precision / recall / F1
  2. Confusion matrix analysis
  3. VP false-positive check (overcompensation risk)
  4. COVID false-positive reduction check
  5. Class mapping consistency verification
  6. API prediction stability test
  7. Per-class recall targets validation

Usage:
    python validate_model.py
"""

import sys
import os

if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

import torch
import numpy as np
from torchvision import datasets, transforms
from torch.utils.data import DataLoader
from pathlib import Path
from collections import Counter

from covidClassifier import CovidClassifier

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "./covid_densenet_complete_model.pth"
DATASET_DIR = "./dataset"

# Per-class recall targets from the validation plan
RECALL_TARGETS = {
    "COVID19": 0.90,
    "LUNG_OPACITY": 0.85,
    "normal": 0.90,
    "VIRAL_PNEUMONIA": 0.80,
}


def load_model():
    """Load the trained model and return (model, class_names, temperature)."""
    if not Path(MODEL_PATH).exists():
        print(f"[ERROR] Model not found at {MODEL_PATH}")
        sys.exit(1)

    checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
    class_names = checkpoint.get('class_names', [])
    num_classes = checkpoint.get('num_classes', len(class_names))
    model = CovidClassifier(num_classes=num_classes)
    model.load_state_dict(checkpoint['model_state_dict'])
    model.to(DEVICE)
    model.eval()
    
    temperature = checkpoint.get('temperature', 1.0)
    return model, class_names, temperature


def compute_metrics(all_preds, all_labels, class_names):
    """Compute confusion matrix, per-class precision/recall/F1."""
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

    return precision, recall, f1, conf_matrix


def compute_ece(probs, labels, n_bins=10):
    """
    Computes Expected Calibration Error (ECE) for multi-class classification.
    """
    ece = 0.0
    confidences, predictions = torch.max(probs, dim=1)
    accuracies = predictions.eq(labels)
    
    bin_boundaries = torch.linspace(0, 1, n_bins + 1)
    
    for i in range(n_bins):
        bin_lower = bin_boundaries[i]
        bin_upper = bin_boundaries[i + 1]
        
        in_bin = confidences.gt(bin_lower.item()) & confidences.le(bin_upper.item())
        prop_in_bin = in_bin.float().mean().item()
        
        if prop_in_bin > 0:
            accuracy_in_bin = accuracies[in_bin].float().mean().item()
            avg_confidence_in_bin = confidences[in_bin].mean().item()
            ece += prop_in_bin * abs(avg_confidence_in_bin - accuracy_in_bin)
            
    return ece * 100


def evaluate_on_split(model, class_names, split_name, temperature=1.0):
    """Run evaluation on a dataset split and return metrics."""
    split_dir = os.path.join(DATASET_DIR, split_name)
    if not os.path.exists(split_dir):
        print(f"[WARN] {split_name} directory not found, skipping.")
        return None

    from covidClassifier import XrayPreprocessTransform

    transform = transforms.Compose([
        XrayPreprocessTransform(apply_clahe=True, crop_margins=True),
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])

    ds = datasets.ImageFolder(split_dir, transform=transform)
    loader = DataLoader(ds, batch_size=16, shuffle=False, num_workers=0)

    # Verify class mapping consistency
    print(f"\n  {split_name} class_to_idx: {ds.class_to_idx}")

    all_preds = []
    all_labels = []
    all_uncal_probs = []
    all_cal_probs = []

    with torch.no_grad():
        for images, labels in loader:
            images = images.to(DEVICE)
            logits = model(images)
            
            # Calibration calculations
            uncal_probs = torch.softmax(logits, dim=1)
            all_uncal_probs.append(uncal_probs.cpu())
            
            cal_probs = torch.softmax(logits / temperature, dim=1)
            all_cal_probs.append(cal_probs.cpu())
            
            _, preds = torch.max(logits, 1)
            all_preds.extend(preds.cpu().numpy())
            all_labels.extend(labels.cpu().numpy())

    uncal_probs = torch.cat(all_uncal_probs)
    cal_probs = torch.cat(all_cal_probs)
    labels_tensor = torch.tensor(all_labels)

    ece_uncal = compute_ece(uncal_probs, labels_tensor)
    ece_cal = compute_ece(cal_probs, labels_tensor)

    precision, recall, f1, conf_matrix = compute_metrics(all_preds, all_labels, class_names)
    overall_acc = sum(1 for p, l in zip(all_preds, all_labels) if p == l) / len(all_labels)
    macro_f1 = f1.mean()

    print(f"  Expected Calibration Error (ECE) - Uncalibrated: {ece_uncal:.2f}%")
    print(f"  Expected Calibration Error (ECE) - Calibrated:   {ece_cal:.2f}% (T = {temperature:.4f})")

    return precision, recall, f1, conf_matrix, overall_acc, macro_f1


def print_results(split_name, precision, recall, f1, conf_matrix, overall_acc, macro_f1, class_names):
    """Pretty-print all metrics."""
    print(f"\n{'='*60}")
    print(f"  {split_name.upper()} SET RESULTS")
    print(f"{'='*60}")
    print(f"  Overall Accuracy: {overall_acc*100:.2f}%")
    print(f"  Macro F1:         {macro_f1:.4f}")

    print(f"\n  {'Class':<22} {'Precision':>9} {'Recall':>9} {'F1':>9} {'Target':>9} {'Status':>8}")
    print("  " + "-" * 62)
    all_pass = True
    for i, name in enumerate(class_names):
        target = RECALL_TARGETS.get(name, 0.80)
        status = "PASS" if recall[i] >= target else "FAIL"
        if status == "FAIL":
            all_pass = False
        print(f"  {name:<22} {precision[i]:>9.4f} {recall[i]:>9.4f} {f1[i]:>9.4f} {target:>9.2f} {status:>8}")
    print("  " + "-" * 62)
    print(f"  {'MACRO AVERAGE':<22} {precision.mean():>9.4f} {recall.mean():>9.4f} {macro_f1:>9.4f}")

    # Confusion Matrix
    print(f"\n  Confusion Matrix (rows=actual, cols=predicted):")
    header = "  {:>18}".format("") + "".join(f"{n:>18}" for n in class_names)
    print(header)
    for i, name in enumerate(class_names):
        row = "  {:>18}".format(name) + "".join(f"{conf_matrix[i][j]:>18d}" for j in range(len(class_names)))
        print(row)

    return all_pass


def check_overcompensation(conf_matrix, class_names):
    """Check Risk 1: VP overcompensation — are other classes being falsely predicted as VP?"""
    print(f"\n{'='*60}")
    print("  RISK CHECK: Viral Pneumonia Overcompensation")
    print(f"{'='*60}")

    vp_idx = class_names.index("VIRAL_PNEUMONIA") if "VIRAL_PNEUMONIA" in class_names else -1
    if vp_idx == -1:
        print("  [WARN] VIRAL_PNEUMONIA class not found.")
        return

    total_vp_predictions = conf_matrix[:, vp_idx].sum()
    true_vp = conf_matrix[vp_idx][vp_idx]
    false_vp = total_vp_predictions - true_vp

    print(f"  Total VP predictions: {total_vp_predictions}")
    print(f"  True VP:              {true_vp}")
    print(f"  False VP:             {false_vp}")

    for i, name in enumerate(class_names):
        if i == vp_idx:
            continue
        false_as_vp = conf_matrix[i][vp_idx]
        total_actual = conf_matrix[i].sum()
        rate = false_as_vp / total_actual * 100 if total_actual > 0 else 0
        status = "OK" if rate < 10 else "WARNING"
        print(f"  {name} -> VP: {false_as_vp}/{total_actual} ({rate:.1f}%) [{status}]")


def check_covid_false_positives(conf_matrix, class_names):
    """Check Risk 5: Are VP/Opacity still being misclassified as COVID?"""
    print(f"\n{'='*60}")
    print("  RISK CHECK: COVID False Positive Reduction")
    print(f"{'='*60}")

    covid_idx = class_names.index("COVID19") if "COVID19" in class_names else -1
    if covid_idx == -1:
        print("  [WARN] COVID19 class not found.")
        return

    for i, name in enumerate(class_names):
        if i == covid_idx:
            continue
        false_as_covid = conf_matrix[i][covid_idx]
        total_actual = conf_matrix[i].sum()
        rate = false_as_covid / total_actual * 100 if total_actual > 0 else 0
        status = "OK" if rate < 10 else "WARNING"
        print(f"  {name} -> COVID: {false_as_covid}/{total_actual} ({rate:.1f}%) [{status}]")


def check_class_mapping_consistency(class_names):
    """Check Risk 6: Verify training/inference class mapping consistency."""
    print(f"\n{'='*60}")
    print("  RISK CHECK: Class Mapping Consistency")
    print(f"{'='*60}")

    checkpoint = torch.load(MODEL_PATH, map_location='cpu', weights_only=False)
    saved_names = checkpoint.get('class_names', [])

    # Check what ImageFolder would produce
    train_dir = os.path.join(DATASET_DIR, 'train')
    if os.path.exists(train_dir):
        folder_names = sorted(os.listdir(train_dir))
        folder_names = [f for f in folder_names if os.path.isdir(os.path.join(train_dir, f))]
    else:
        folder_names = []

    print(f"  Saved class_names:     {saved_names}")
    print(f"  Dataset folder order:  {folder_names}")

    if saved_names == folder_names:
        print("  [PASS] Class mapping is consistent.")
    else:
        print("  [FAIL] CLASS MAPPING MISMATCH! Predictions will be wrong.")
        print(f"  Saved:  {saved_names}")
        print(f"  Folder: {folder_names}")


def check_prediction_stability(model, class_names):
    """Check Risk 7: Send the same image multiple times, verify deterministic output."""
    print(f"\n{'='*60}")
    print("  RISK CHECK: Prediction Stability (Determinism)")
    print(f"{'='*60}")

    from covidClassifier import XrayPreprocessTransform

    transform = transforms.Compose([
        XrayPreprocessTransform(apply_clahe=True, crop_margins=True),
        transforms.Resize((224, 224)),
        transforms.ToTensor(),
        transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
    ])

    # Find a test image
    test_dir = Path(DATASET_DIR) / "test"
    test_images = []
    for class_dir in sorted(test_dir.iterdir()):
        if class_dir.is_dir():
            imgs = list(class_dir.glob("*.png"))[:1]
            test_images.extend(imgs)

    if not test_images:
        print("  [WARN] No test images found for stability check.")
        return

    from PIL import Image

    all_pass = True
    for img_path in test_images[:4]:  # Test 1 image per class
        predictions = []
        confidences = []

        for _ in range(5):  # Run 5 times
            img = Image.open(img_path).convert("RGB")
            tensor = transform(img).unsqueeze(0).to(DEVICE)
            with torch.no_grad():
                output = model(tensor)
                probs = torch.softmax(output, dim=1)
                pred_idx = torch.argmax(probs, dim=1).item()
                conf = probs[0][pred_idx].item()
                predictions.append(pred_idx)
                confidences.append(conf)

        unique_preds = set(predictions)
        conf_std = np.std(confidences)
        status = "PASS" if len(unique_preds) == 1 and conf_std < 0.01 else "FAIL"
        if status == "FAIL":
            all_pass = False
        print(f"  {img_path.parent.name}/{img_path.name}: "
              f"pred={class_names[predictions[0]]}, "
              f"conf_mean={np.mean(confidences)*100:.2f}%, "
              f"conf_std={conf_std*100:.4f}%, "
              f"unique_preds={len(unique_preds)} [{status}]")

    if all_pass:
        print("  [PASS] All predictions are deterministic.")
    else:
        print("  [FAIL] Non-deterministic predictions detected!")


def main():
    print("=" * 60)
    print("  XrayAI Post-Training Validation Suite")
    print("=" * 60)

    model, class_names, temperature = load_model()
    print(f"\n  Model loaded: {len(class_names)} classes = {class_names}")
    print(f"  Device: {DEVICE}")

    # --- Check 6: Class mapping consistency ---
    check_class_mapping_consistency(class_names)

    # --- Evaluate on TEST set ---
    result = evaluate_on_split(model, class_names, "test", temperature)
    if result:
        precision, recall, f1, conf_matrix, overall_acc, macro_f1 = result
        all_pass = print_results("test", precision, recall, f1, conf_matrix, overall_acc, macro_f1, class_names)

        # --- Risk checks ---
        check_overcompensation(conf_matrix, class_names)
        check_covid_false_positives(conf_matrix, class_names)

        # --- Final verdict ---
        print(f"\n{'='*60}")
        print("  RECALL TARGETS SUMMARY")
        print(f"{'='*60}")
        if all_pass:
            print("  [PASS] All per-class recall targets met!")
        else:
            print("  [FAIL] Some recall targets not met. See details above.")

    # --- Check 7: Prediction stability ---
    check_prediction_stability(model, class_names)

    # --- Evaluate on VAL set for comparison ---
    result_val = evaluate_on_split(model, class_names, "val", temperature)
    if result_val:
        precision_v, recall_v, f1_v, conf_matrix_v, overall_acc_v, macro_f1_v = result_val
        print_results("validation", precision_v, recall_v, f1_v, conf_matrix_v, overall_acc_v, macro_f1_v, class_names)

    print(f"\n{'='*60}")
    print("  Validation suite complete.")
    print(f"{'='*60}")


if __name__ == "__main__":
    main()
