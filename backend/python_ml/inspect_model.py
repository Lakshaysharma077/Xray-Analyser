import torch
from pathlib import Path

MODEL_PATH = "d:/Projects/Xray-Ip/backend/python_ml/covid_densenet_complete_model.pth"

def inspect_model():
    if not Path(MODEL_PATH).exists():
        print(f"Model not found at {MODEL_PATH}")
        return

    checkpoint = torch.load(MODEL_PATH, map_location='cpu')
    print(f"Type: {type(checkpoint)}")
    
    if isinstance(checkpoint, dict):
        print(f"Keys: {list(checkpoint.keys())}")
        if 'class_names' in checkpoint:
            print(f"class_names: {checkpoint['class_names']}")
        if 'num_classes' in checkpoint:
            print(f"num_classes: {checkpoint['num_classes']}")
    else:
        print("Checkpoint is not a dict")

if __name__ == "__main__":
    inspect_model()
