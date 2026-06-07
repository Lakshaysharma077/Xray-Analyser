import torch
from torchvision import transforms
from PIL import Image
import numpy as np
from pathlib import Path
from covidClassifier import CovidClassifier
import cv2

DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODEL_PATH = "d:/Projects/Xray-Ip/backend/python_ml/covid_densenet_complete_model.pth"

checkpoint = torch.load(MODEL_PATH, map_location=DEVICE, weights_only=False)
class_names = checkpoint.get('class_names', ["COVID19", "LUNG_OPACITY", "VIRAL_PNEUMONIA", "normal"])
model = CovidClassifier(num_classes=len(class_names))
model.load_state_dict(checkpoint['model_state_dict'])
model.to(DEVICE)
model.eval()

img_path = Path("d:/Projects/Xray-Ip/backend/uploads/6a0d5318d4270ad3be7dd1db_1779422998324.jpeg")
if not img_path.exists():
    print(f"File not found: {img_path}")
    exit(1)

image_pil = Image.open(img_path)
print(f"Loaded image {img_path.name}: Size {image_pil.size}, Mode {image_pil.mode}")

def predict_with_transform(img, name, transform):
    try:
        input_tensor = transform(img).unsqueeze(0).to(DEVICE)
        with torch.no_grad():
            output = model(input_tensor)
            probs = torch.softmax(output, dim=1)[0]
            pred_idx = torch.argmax(probs).item()
            conf = probs[pred_idx].item()
            print(f"  {name}: {class_names[pred_idx]} ({conf*100:.2f}%)")
            for i, c in enumerate(class_names):
                print(f"    {c}: {probs[i].item()*100:.2f}%")
    except Exception as e:
        print(f"  {name} failed: {e}")

# 1. Simple Resize
t_simple = transforms.Compose([
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])
predict_with_transform(image_pil.convert("RGB"), "1. Simple Resize", t_simple)

# 2. Convert to Grayscale first, then Resize
t_gray_resize = transforms.Compose([
    transforms.Grayscale(num_output_channels=3),
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])
predict_with_transform(image_pil, "2. Grayscale + Resize", t_gray_resize)

# 3. Intensity Clipping (removes solid whites like letters or margins)
def intensity_clipping(img):
    img_gray = np.array(img.convert("L"))
    mask = img_gray > 240
    img_gray[mask] = 180
    return Image.fromarray(img_gray).convert("RGB")

t_clip = transforms.Compose([
    transforms.Lambda(intensity_clipping),
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])
predict_with_transform(image_pil, "3. Intensity Clipping + Resize", t_clip)

# 4. Aspect Ratio Preservation (padding to square, then resize)
def pad_to_square(img):
    w, h = img.size
    max_wh = max(w, h)
    new_img = Image.new("RGB", (max_wh, max_wh), (0, 0, 0))
    new_img.paste(img, ((max_wh - w) // 2, (max_wh - h) // 2))
    return new_img

t_pad = transforms.Compose([
    transforms.Lambda(pad_to_square),
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])
predict_with_transform(image_pil, "4. Pad to Square + Resize", t_pad)

# 5. Aspect Ratio Preservation + Grayscale + Blur
def preproc_complex(img):
    # Pad
    w, h = img.size
    max_wh = max(w, h)
    new_img = Image.new("L", (max_wh, max_wh), 0)
    new_img.paste(img.convert("L"), ((max_wh - w) // 2, (max_wh - h) // 2))
    
    # Resize to 256
    new_img = new_img.resize((256, 256))
    img_np = np.array(new_img)
    
    # Clip intensity
    mask = img_np > 240
    img_np[mask] = 180
    
    # Blur
    img_np = cv2.GaussianBlur(img_np, (3, 3), 0)
    
    return Image.fromarray(img_np).convert("RGB")

t_complex = transforms.Compose([
    transforms.Lambda(preproc_complex),
    transforms.Resize((224, 224)),
    transforms.ToTensor(),
    transforms.Normalize(mean=[0.485, 0.456, 0.406], std=[0.229, 0.224, 0.225]),
])
predict_with_transform(image_pil, "5. Complex (Pad + Resize + Clip + Blur)", t_complex)
