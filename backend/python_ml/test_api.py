import requests
import os
from pathlib import Path

# Test script to verify the ACTUAL running API
URL = "http://127.0.0.1:5001/predict"

def test_api():
    test_dir = Path("d:/Projects/Xray-Ip/backend/python_ml/dataset/test/LUNG_OPACITY")
    if not test_dir.exists():
        return

    test_images = list(test_dir.glob("*.png"))[:5]

    print(f"Testing running API at {URL} with Lung Opacity images...\n")
    
    for img_path in test_images:
        with open(img_path, 'rb') as f:
            files = {'image': f}
            try:
                r = requests.post(URL, files=files)
                if r.status_code == 200:
                    data = r.json()
                    print(f"Image: {img_path.name} -> Prediction: {data['disease']} ({data['confidence']}%)")
                else:
                    print(f"Error: {r.status_code} - {r.text}")
            except Exception as e:
                print(f"Request failed: {e}")

if __name__ == "__main__":
    test_api()
