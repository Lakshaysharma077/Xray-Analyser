"""
Dataset Setup Script for XrayAI 4-Class Classifier
====================================================

This script helps you prepare the dataset structure for training.

REQUIRED DATASET STRUCTURE:
    dataset/
        train/
            COVID19/            <- chest X-rays with COVID-19
            LUNG_OPACITY/       <- chest X-rays with lung opacity
            NORMAL/             <- normal chest X-rays
            VIRAL_PNEUMONIA/    <- chest X-rays with viral pneumonia
        val/   (same 4 subfolders)
        test/  (same 4 subfolders)

RECOMMENDED SOURCE:
    "COVID-19 Radiography Database" on Kaggle:
    https://www.kaggle.com/datasets/tawsifurrahman/covid19-radiography-database

    Download and extract it, then run this script to auto-organize the files.

Usage:
    python setup_dataset.py                              # report current status
    python setup_dataset.py --source path/to/kaggle_dir  # auto-organize from Kaggle download
"""

import os
import sys
import shutil
import random
from pathlib import Path

DATASET_DIR = Path(__file__).parent / 'dataset'
SPLITS = ['train', 'val', 'test']
CLASSES = ['COVID19', 'LUNG_OPACITY', 'NORMAL', 'VIRAL_PNEUMONIA']
SPLIT_RATIO = (0.7, 0.15, 0.15)  # train, val, test


def ensure_dirs():
    """Create all required directories."""
    for split in SPLITS:
        for cls in CLASSES:
            d = DATASET_DIR / split / cls
            d.mkdir(parents=True, exist_ok=True)
    print("✅ All required directories exist.")


def report_status():
    """Print the current dataset counts."""
    print("\n📊 Dataset Status:")
    print("-" * 55)
    header = f"{'Class':<20}"
    for s in SPLITS:
        header += f"{'  ' + s.capitalize():<12}"
    print(header)
    print("-" * 55)

    for cls in CLASSES:
        row = f"{cls:<20}"
        for split in SPLITS:
            d = DATASET_DIR / split / cls
            count = len(list(d.glob('*'))) if d.exists() else 0
            row += f"  {count:<10}"
        print(row)
    print("-" * 55)

    # Check for old folders
    for split in SPLITS:
        for old in ['normal', 'opacity']:
            old_dir = DATASET_DIR / split / old
            if old_dir.exists() and any(old_dir.iterdir()):
                print(f"  ⚠️  Legacy folder detected: {split}/{old}/ (can be removed after migration)")
    print()


def organize_from_kaggle(source_dir: Path):
    """
    Auto-organize the Kaggle COVID-19 Radiography Database.
    Expected structure of source:
        source_dir/
            COVID/images/
            Lung_Opacity/images/
            Normal/images/
            Viral Pneumonia/images/
    """
    KAGGLE_MAP = {
        'COVID': 'COVID19',
        'Lung_Opacity': 'LUNG_OPACITY',
        'Normal': 'NORMAL',
        'Viral Pneumonia': 'VIRAL_PNEUMONIA',
    }

    if not source_dir.exists():
        print(f"❌ Source directory not found: {source_dir}")
        return

    for kaggle_name, target_name in KAGGLE_MAP.items():
        img_dir = source_dir / kaggle_name / 'images'
        if not img_dir.exists():
            img_dir = source_dir / kaggle_name  # try flat structure
        if not img_dir.exists():
            print(f"⚠️  Skipping {kaggle_name} — not found in {source_dir}")
            continue

        images = sorted([f for f in img_dir.iterdir() if f.suffix.lower() in ('.png', '.jpg', '.jpeg')])
        random.shuffle(images)
        n = len(images)
        n_train = int(n * SPLIT_RATIO[0])
        n_val = int(n * SPLIT_RATIO[1])

        splits = {
            'train': images[:n_train],
            'val': images[n_train:n_train + n_val],
            'test': images[n_train + n_val:],
        }

        for split_name, split_images in splits.items():
            dest = DATASET_DIR / split_name / target_name
            for img in split_images:
                shutil.copy2(str(img), str(dest / img.name))

        print(f"  ✅ {target_name}: {n} images → train({len(splits['train'])}), val({len(splits['val'])}), test({len(splits['test'])})")

    print("\n🎉 Dataset organized successfully!")


if __name__ == '__main__':
    ensure_dirs()

    if '--source' in sys.argv:
        idx = sys.argv.index('--source')
        if idx + 1 < len(sys.argv):
            organize_from_kaggle(Path(sys.argv[idx + 1]))
        else:
            print("❌ Please provide the path after --source")
    else:
        report_status()
        print("💡 To auto-organize from a Kaggle download:")
        print("   python setup_dataset.py --source /path/to/COVID-19_Radiography_Dataset")
