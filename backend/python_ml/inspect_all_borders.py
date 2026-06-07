from PIL import Image
import numpy as np
from pathlib import Path

upload_dir = Path("d:/Projects/Xray-Ip/backend/uploads")
latest_images = [
    "6a0fe44e02d8bcc337702581_1779723519330.jpeg",
    "6a0fe44e02d8bcc337702581_1779723492831.jpeg",
    "6a0fe44e02d8bcc337702581_1779723468066.jpeg",
    "6a0fe44e02d8bcc337702581_1779723441645.jpeg",
    "6a0fe44e02d8bcc337702581_1779723414610.jpeg",
]

for filename in latest_images:
    img_path = upload_dir / filename
    if not img_path.exists():
        continue
    img = Image.open(img_path).convert("L")
    img_np = np.array(img)
    h, w = img_np.shape
    
    black_ratio = np.sum(img_np < 20) / (h * w) * 100
    white_ratio = np.sum(img_np > 235) / (h * w) * 100
    
    print(f"\nFile: {filename}")
    print(f"  Size: {img.size}")
    print(f"  Edges (Top Left Corner): {img_np[0, :5]}, (Bottom Left Corner): {img_np[h-1, :5]}")
    print(f"  Black (<20) pixels: {black_ratio:.2f}%")
    print(f"  White (>235) pixels: {white_ratio:.2f}%")
    print(f"  Mean: {np.mean(img_np):.2f}, Std: {np.std(img_np):.2f}")
