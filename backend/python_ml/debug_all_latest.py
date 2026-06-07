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

preprocess_fn = XrayPreprocessTransform(apply_clahe=True, crop_margins=True)
resize_normalize = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])

latest_images = [
    "6a0fe44e02d8bcc337702581_1779723519330.jpeg",
    "6a0fe44e02d8bcc337702581_1779723492831.jpeg",
    "6a0fe44e02d8bcc337702581_1779723468066.jpeg",
    "6a0fe44e02d8bcc337702581_1779723441645.jpeg",
    "6a0fe44e02d8bcc337702581_1779723414610.jpeg",
]

for filename in latest_images:
    img_path = Path(f"d:/Projects/Xray-Ip/backend/uploads/{filename}")
    if not img_path.exists():
        print(f"\n{filename} does not exist")
        continue
        
    image_pil = Image.open(img_path)
    preprocessed_pil = preprocess_fn(image_pil)
    input_tensor = resize_normalize(preprocessed_pil).unsqueeze(0).to(DEVICE)
    
    with torch.no_grad():
        output = model(input_tensor)
        probs = torch.softmax(output, dim=1)[0]
        
    print(f"\nFile: {filename}")
    print(f"  Original Size: {image_pil.size}, Mode: {image_pil.mode}")
    print(f"  Original Stats: Mean: {np.mean(np.array(image_pil)):.2f}, Std: {np.std(np.array(image_pil)):.2f}")
    print(f"  Prediction probabilities:")
    for i, c in enumerate(class_names):
        print(f"    {c}: {probs[i].item()*100:.2f}%")
