"""
XrayAI Training Script - 4-Class Chest X-ray Classifier (v2)
=============================================================

Trains a DenseNet-121 model on a dataset organized as:
    dataset/
        train/
            COVID19/
            NORMAL/
            LUNG_OPACITY/
            VIRAL_PNEUMONIA/
        val/   (same structure)
        test/  (same structure)

Improvements over v1:
  - Class-weighted CrossEntropyLoss to handle severe imbalance
  - WeightedRandomSampler for balanced batch composition
  - 25 epochs with early stopping (patience=5)
  - Best model saved by macro F1 score (not overall accuracy)
  - Per-class precision / recall / F1 / confusion matrix at each epoch
  - Medical-image-safe augmentation (no aggressive distortions)
"""

import os
import sys
import numpy as np
import torch
import torch.nn as nn
import torch.optim as optim
from torchvision import datasets, transforms
from torch.utils.data import DataLoader, WeightedRandomSampler
from collections import Counter

# ---------------------------------------------------------------------------
# Local classifier class
# ---------------------------------------------------------------------------
from covidClassifier import CovidClassifier, XrayPreprocessTransform, SimulatedJPEGCompression, AdditiveGaussianNoise
import torch.nn.functional as F

# Force UTF-8 output on Windows
if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8', errors='replace')

# ---------------------------------------------------------------------------
# Config
# ---------------------------------------------------------------------------
DATA_DIR = './dataset'
SAVE_PATH = './covid_densenet_complete_model.pth'
BATCH_SIZE = 16
EPOCHS = 25
LEARNING_RATE = 0.0001
PATIENCE = 5          # Early stopping patience (epochs without improvement)
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# ---------------------------------------------------------------------------
# Transforms — medical-image-safe augmentation
# ---------------------------------------------------------------------------
train_transform = transforms.Compose([
    XrayPreprocessTransform(apply_clahe=True, crop_margins=True),
    transforms.Resize((224, 224)),
    transforms.RandomHorizontalFlip(p=0.5),
    transforms.RandomAffine(
        degrees=10,
        translate=(0.05, 0.05),
        scale=(0.95, 1.05),
    ),
    transforms.ColorJitter(brightness=0.15, contrast=0.15),
    SimulatedJPEGCompression(quality_range=(50, 95), p=0.5),
    AdditiveGaussianNoise(std_range=(0.01, 0.04), p=0.4),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])

val_transform = transforms.Compose([
    XrayPreprocessTransform(apply_clahe=True, crop_margins=True),
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize([0.485, 0.456, 0.406], [0.229, 0.224, 0.225]),
])


# ---------------------------------------------------------------------------
# Metrics helpers
# ---------------------------------------------------------------------------
def compute_per_class_metrics(all_preds, all_labels, class_names):
    """Compute per-class precision, recall, F1 and confusion matrix."""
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

    macro_f1 = f1.mean()
    avg_recall = recall.mean()

    return precision, recall, f1, macro_f1, avg_recall, conf_matrix


def print_metrics(precision, recall, f1, macro_f1, avg_recall, conf_matrix, class_names):
    """Pretty-print per-class metrics and confusion matrix."""
    print(f"\n  {'Class':<22} {'Precision':>9} {'Recall':>9} {'F1':>9}")
    print("  " + "-" * 52)
    for i, name in enumerate(class_names):
        print(f"  {name:<22} {precision[i]:>9.4f} {recall[i]:>9.4f} {f1[i]:>9.4f}")
    print("  " + "-" * 52)
    print(f"  {'MACRO AVERAGE':<22} {precision.mean():>9.4f} {avg_recall:>9.4f} {macro_f1:>9.4f}")

    print(f"\n  Confusion Matrix (rows=actual, cols=predicted):")
    header = "  {:>18}".format("") + "".join(f"{n:>18}" for n in class_names)
    print(header)
    for i, name in enumerate(class_names):
        row = "  {:>18}".format(name) + "".join(f"{conf_matrix[i][j]:>18d}" for j in range(len(class_names)))
        print(row)
    print()


class FocalLoss(nn.Module):
    """
    Focal Loss with support for Class Weights and Label Smoothing.
    Standardized formula: FL(p_t) = -alpha_t * (1 - p_t)^gamma * log(p_t)
    """
    def __init__(self, alpha=None, gamma=2.0, reduction='mean', label_smoothing=0.1):
        super(FocalLoss, self).__init__()
        self.alpha = alpha
        self.gamma = gamma
        self.reduction = reduction
        self.label_smoothing = label_smoothing

    def forward(self, inputs, targets):
        num_classes = inputs.size(1)
        log_probs = F.log_softmax(inputs, dim=-1)
        
        if self.label_smoothing > 0.0:
            smooth_targets = torch.full_like(inputs, self.label_smoothing / (num_classes - 1))
            smooth_targets.scatter_(1, targets.unsqueeze(1), 1.0 - self.label_smoothing)
            ce_loss = -(smooth_targets * log_probs).sum(dim=-1)
        else:
            ce_loss = F.nll_loss(log_probs, targets, reduction='none')
        
        probs = torch.softmax(inputs, dim=-1)
        p_t = probs.gather(1, targets.unsqueeze(1)).squeeze(1)
        focal_weight = (1.0 - p_t) ** self.gamma
        
        if self.alpha is not None:
            alpha_t = self.alpha[targets]
            loss = alpha_t * focal_weight * ce_loss
        else:
            loss = focal_weight * ce_loss
            
        if self.reduction == 'mean':
            return loss.mean()
        elif self.reduction == 'sum':
            return loss.sum()
        else:
            return loss


def compute_optimal_temperature(model, val_loader, device):
    """
    Optimizes the temperature T parameter on validation set logits to minimize NLL loss.
    """
    print("\n[*] Optimizing temperature scaling calibration on validation set...")
    model.eval()
    logits_list = []
    labels_list = []
    
    with torch.no_grad():
        for images, labels in val_loader:
            images = images.to(device)
            logits = model(images)
            logits_list.append(logits.cpu())
            labels_list.append(labels)
            
    logits = torch.cat(logits_list)
    labels = torch.cat(labels_list)
    
    # We optimize temperature (scalar, initialized to 1.5)
    temperature = nn.Parameter(torch.ones(1) * 1.5)
    
    # We use L-BFGS to find the optimal temperature
    optimizer = optim.LBFGS([temperature], lr=0.01, max_iter=100)
    criterion = nn.CrossEntropyLoss()
    
    def eval_loss():
        optimizer.zero_grad()
        loss = criterion(logits / temperature, labels)
        loss.backward()
        return loss
        
    optimizer.step(eval_loss)
    
    t_opt = temperature.item()
    print(f"  Optimal Temperature T: {t_opt:.4f}")
    return max(0.1, t_opt)


def start_training():
    # --- Banner ---
    print("\n" + "=" * 60)
    print("[*] XrayAI 4-Class Chest X-ray Training (v2 - Balanced)")
    print("=" * 60 + "\n")
    # ------------------------------------------------------------------
    # 1. Check folders exist
    # ------------------------------------------------------------------
    train_dir = os.path.join(DATA_DIR, 'train')
    val_dir = os.path.join(DATA_DIR, 'val')

    if not os.path.exists(train_dir):
        print(f"[ERROR] Training dataset folder not found at '{train_dir}'.")
        return

    # ------------------------------------------------------------------
    # 2. Load datasets
    # ------------------------------------------------------------------
    train_ds = datasets.ImageFolder(train_dir, transform=train_transform)

    num_classes = len(train_ds.classes)
    class_names = train_ds.classes  # sorted alphabetically by PyTorch

    print(f"[OK] Detected {num_classes} classes: {class_names}")
    print(f"[OK] Training images: {len(train_ds)}")

    # --- Class distribution ---
    class_counts = Counter(train_ds.targets)
    print("\n  Training class distribution:")
    for idx in range(num_classes):
        count = class_counts.get(idx, 0)
        print(f"    {class_names[idx]}: {count} ({count / len(train_ds) * 100:.1f}%)")

    # ------------------------------------------------------------------
    # 2a. WeightedRandomSampler — oversample minority classes
    # ------------------------------------------------------------------
    class_count_list = [class_counts[i] for i in range(num_classes)]
    class_weights = 1.0 / torch.tensor(class_count_list, dtype=torch.float)
    sample_weights = class_weights[train_ds.targets]

    sampler = WeightedRandomSampler(
        weights=sample_weights,
        num_samples=len(train_ds),
        replacement=True,
    )

    train_loader = DataLoader(
        train_ds, batch_size=BATCH_SIZE,
        sampler=sampler,  # replaces shuffle=True
        num_workers=0, pin_memory=True,
    )

    # ------------------------------------------------------------------
    # 2b. Validation set
    # ------------------------------------------------------------------
    val_loader = None
    if os.path.exists(val_dir):
        val_ds = datasets.ImageFolder(val_dir, transform=val_transform)
        val_loader = DataLoader(val_ds, batch_size=BATCH_SIZE, shuffle=False, num_workers=0, pin_memory=True)
        print(f"[OK] Validation images: {len(val_ds)}")
    else:
        print("[WARN] No validation folder found - skipping validation.")

    # ------------------------------------------------------------------
    # 3. Build model
    # ------------------------------------------------------------------
    model = CovidClassifier(num_classes=num_classes, pretrained=True)
    model = model.to(DEVICE)

    # --- Class-weighted loss ---
    loss_weights = 1.0 / torch.tensor(class_count_list, dtype=torch.float)
    loss_weights = loss_weights / loss_weights.sum()  # normalize to sum=1
    loss_weights = loss_weights.to(DEVICE)

    print(f"\n  Loss weights: {dict(zip(class_names, [f'{w:.4f}' for w in loss_weights]))}")

    criterion = FocalLoss(alpha=loss_weights, gamma=2.0, label_smoothing=0.1)
    optimizer = optim.Adam(model.parameters(), lr=LEARNING_RATE)
    scheduler = optim.lr_scheduler.StepLR(optimizer, step_size=7, gamma=0.5)

    print(f"\n[CFG] Device: {DEVICE}")
    print(f"[CFG] Epochs: {EPOCHS}, Batch: {BATCH_SIZE}, LR: {LEARNING_RATE}")
    print(f"[CFG] Early stopping patience: {PATIENCE}\n")

    # ------------------------------------------------------------------
    # 4. Training loop with early stopping
    # ------------------------------------------------------------------
    best_macro_f1 = 0.0
    patience_counter = 0
    best_state_dict = None

    for epoch in range(EPOCHS):
        model.train()
        running_loss = 0.0
        correct = 0
        total = 0

        for images, labels in train_loader:
            images, labels = images.to(DEVICE), labels.to(DEVICE)
            optimizer.zero_grad()
            outputs = model(images)
            loss = criterion(outputs, labels)
            loss.backward()
            optimizer.step()

            running_loss += loss.item() * images.size(0)
            _, preds = torch.max(outputs, 1)
            correct += (preds == labels).sum().item()
            total += labels.size(0)

        epoch_loss = running_loss / total
        epoch_acc = correct / total * 100
        scheduler.step()

        print(f"  Epoch {epoch + 1}/{EPOCHS}  —  Loss: {epoch_loss:.4f}  Train Acc: {epoch_acc:.2f}%")

        # --- Validation ---
        if val_loader:
            model.eval()
            val_preds = []
            val_labels = []
            with torch.no_grad():
                for images, labels in val_loader:
                    images, labels = images.to(DEVICE), labels.to(DEVICE)
                    outputs = model(images)
                    _, preds = torch.max(outputs, 1)
                    val_preds.extend(preds.cpu().numpy())
                    val_labels.extend(labels.cpu().numpy())

            precision, recall, f1, macro_f1, avg_recall, conf_matrix = \
                compute_per_class_metrics(val_preds, val_labels, class_names)

            val_acc = sum(1 for p, l in zip(val_preds, val_labels) if p == l) / len(val_labels) * 100

            print(f"  Val Acc: {val_acc:.2f}%  |  Macro F1: {macro_f1:.4f}  |  Avg Recall: {avg_recall:.4f}")
            print_metrics(precision, recall, f1, macro_f1, avg_recall, conf_matrix, class_names)

            # --- Save best model by macro F1 ---
            if macro_f1 > best_macro_f1:
                best_macro_f1 = macro_f1
                patience_counter = 0
                best_state_dict = model.state_dict().copy()
                print(f"  [BEST] New best macro F1: {macro_f1:.4f} - model saved.")
            else:
                patience_counter += 1
                print(f"  [WAIT] No improvement for {patience_counter}/{PATIENCE} epochs.")

            if patience_counter >= PATIENCE:
                print(f"\n  [STOP] Early stopping triggered after {epoch + 1} epochs.")
                break
        else:
            # No validation — just save latest
            best_state_dict = model.state_dict().copy()

    # ------------------------------------------------------------------
    # 5. Save the best model (state_dict + metadata)
    # ------------------------------------------------------------------
    if best_state_dict is None:
        best_state_dict = model.state_dict()

    # Load best state dict back to optimize temperature scaling on the best checkpoint
    model.load_state_dict(best_state_dict)
    
    optimal_t = 1.0
    if val_loader:
        optimal_t = compute_optimal_temperature(model, val_loader, DEVICE)

    torch.save({
        'model_state_dict': best_state_dict,
        'num_classes': num_classes,
        'class_names': class_names,
        'temperature': optimal_t,
    }, SAVE_PATH)

    print(f"\n[DONE] Training complete! Model saved to {SAVE_PATH}")
    print(f"   Classes: {class_names}")
    if val_loader:
        print(f"   Best macro F1: {best_macro_f1:.4f}")


if __name__ == "__main__":
    start_training()
