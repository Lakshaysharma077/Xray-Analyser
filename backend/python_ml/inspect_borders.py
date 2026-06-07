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
print(f"Inspecting borders of: {latest_file.name}")

img = Image.open(latest_file).convert("L")
img_np = np.array(img)
h, w = img_np.shape

# Print the edge pixel values (first and last rows, first and last columns)
print(f"\nTop edge (first row) sample: {img_np[0, :min(20, w)]}")
print(f"Bottom edge (last row) sample: {img_np[h-1, :min(20, w)]}")
print(f"Left edge (first col) sample: {img_np[:min(20, h), 0]}")
print(f"Right edge (last col) sample: {img_np[:min(20, h), w-1]}")

# Count how many pixels are close to white (> 240) and close to black (< 15)
white_pixels = np.sum(img_np > 240)
black_pixels = np.sum(img_np < 15)
total_pixels = h * w

print(f"\nPixel Distribution:")
print(f"  Total pixels: {total_pixels}")
print(f"  White (>240): {white_pixels} ({white_pixels/total_pixels*100:.2f}%)")
print(f"  Black (<15) : {black_pixels} ({black_pixels/total_pixels*100:.2f}%)")
print(f"  Gray (15-240): {total_pixels - white_pixels - black_pixels} ({(total_pixels - white_pixels - black_pixels)/total_pixels*100:.2f}%)")
