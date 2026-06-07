import torch
from torchvision import transforms
from PIL import Image
import numpy as np
from pathlib import Path
from covidClassifier import CovidClassifier, XrayPreprocessTransform

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "d:/Projects/Xray-Ip/backend/python_ml/covid_densenet_complete_model.pth"

checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
class_names = checkpoint.get('class_names', ["COVID19", "LUNG_OPACITY", "VIRAL_PNEUMONIA", "normal"])
model = CovidClassifier(num_classes=len(class_names))
model.load_state_dict(checkpoint['model_state_dict'])
model.to(DEVICE)
model.eval()

# Let's find the latest upload files
upload_dir = Path("d:/Projects/Xray-Ip/backend/uploads")
files = sorted(list(upload_dir.glob("*.jpeg")) + list(upload_dir.glob("*.jpg")) + list(upload_dir.glob("*.png")), key=lambda f: f.stat().st_mtime, reverse=True)

if not files:
    print("No uploads found")
    exit(1)

latest_file = files[0]
print(f"Latest upload: {latest_file.name}")

image_pil = Image.open(latest_file)

# 1. Apply robust preprocessing
preprocess_fn = XrayPreprocessTransform(apply_clahe=True, crop_margins=True)
preprocessed_pil = preprocess_fn(image_pil)
preprocessed_pil.save("preprocessed_debug.png")
print("Saved preprocessed image to preprocessed_debug.png")

# 2. Run inference
resize_normalize = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

input_tensor = resize_normalize(preprocessed_pil).unsqueeze(0).to(DEVICE)

with torch.no_grad():
    output = model(input_tensor)
    probs = torch.softmax(output, dim=1)[0]
    
    print("\nModel Output (Logits):", output.cpu().numpy()[0])
    print("Model Output (Probabilities):")
    for i, c in enumerate(class_names):
        print(f"  {c}: {probs[i].item()*100:.2f}%")

# Let's inspect the original image size and values
img_np = np.array(image_pil)
print(f"\nOriginal Image Stats:")
print(f"  Shape: {img_np.shape}")
print(f"  Mean: {np.mean(img_np):.2f}, Std: {np.std(img_np):.2f}")
print(f"  Min: {np.min(img_np)}, Max: {np.max(img_np)}")
