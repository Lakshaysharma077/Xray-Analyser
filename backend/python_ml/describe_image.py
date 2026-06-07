from PIL import Image
import numpy as np
from pathlib import Path

# Get latest upload
upload_dir = Path("d:/Projects/Xray-Ip/backend/uploads")
files = sorted(list(upload_dir.glob("*.jpeg")) + list(upload_dir.glob("*.jpg")) + list(upload_dir.glob("*.png")), key=lambda f: f.stat().st_mtime, reverse=True)

if not files:
    print("No uploads found")
    exit(1)

latest_file = files[0]
print(f"Text Visualization of: {latest_file.name}")

img = Image.open(latest_file).convert("L")
img_np = np.array(img)
h, w = img_np.shape

# Downsample to 10x10 grid
grid_h = h // 10
grid_w = w // 10
grid = np.zeros((10, 10), dtype=np.uint8)

for r in range(10):
    for c in range(10):
        r_start = r * grid_h
        r_end = (r + 1) * grid_h if r < 9 else h
        c_start = c * grid_w
        c_end = (c + 1) * grid_w if c < 9 else w
        grid[r, c] = int(np.mean(img_np[r_start:r_end, c_start:c_end]))

# Print the grid as text
print("\nDownsampled 10x10 Pixel Grid (0=Black, 255=White):")
print("-" * 61)
for r in range(10):
    row_str = " | ".join(f"{grid[r, c]:3d}" for c in range(10))
    print(f"| {row_str} |")
print("-" * 61)

# Also check the preprocessed debug image
debug_file = Path("preprocessed_debug.png")
if debug_file.exists():
    print(f"\nText Visualization of preprocessed image:")
    img_dbg = Image.open(debug_file).convert("L")
    img_dbg_np = np.array(img_dbg)
    hd, wd = img_dbg_np.shape
    grid_hd = hd // 10
    grid_wd = wd // 10
    grid_d = np.zeros((10, 10), dtype=np.uint8)
    for r in range(10):
        for c in range(10):
            r_start = r * grid_hd
            r_end = (r + 1) * grid_hd if r < 9 else hd
            c_start = c * grid_wd
            c_end = (c + 1) * grid_wd if c < 9 else wd
            grid_d[r, c] = int(np.mean(img_dbg_np[r_start:r_end, c_start:c_end]))
            
    print("\nDownsampled 10x10 Preprocessed Grid (0=Black, 255=White):")
    print("-" * 61)
    for r in range(10):
        row_str = " | ".join(f"{grid_d[r, c]:3d}" for c in range(10))
        print(f"| {row_str} |")
    print("-" * 61)
