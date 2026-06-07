import os
from PIL import Image
import numpy as np
from pathlib import Path

def inspect_images():
    upload_path = Path("d:/Projects/Xray-Ip/backend/uploads/6a0d5318d4270ad3be7dd1db_1779422998324.jpeg")
    test_path = Path("d:/Projects/Xray-Ip/backend/python_ml/dataset/test/VIRAL_PNEUMONIA/Viral Pneumonia-1004.png")
    
    for label, path in [("Uploaded Image", upload_path), ("Test Dataset Image", test_path)]:
        if not path.exists():
            print(f"{label} not found at {path}")
            continue
        img = Image.open(path)
        img_np = np.array(img)
        print(f"{label}:")
        print(f"  Format: {img.format}")
        print(f"  Mode: {img.mode}")
        print(f"  Size: {img.size}")
        print(f"  Shape: {img_np.shape}")
        print(f"  Mean: {np.mean(img_np):.2f}, Std: {np.std(img_np):.2f}")
        print(f"  Min: {np.min(img_np)}, Max: {np.max(img_np)}")

if __name__ == "__main__":
    inspect_images()
