import requests
from pathlib import Path

URL = "http://127.0.0.1:5001/predict"

def test_api_vp():
    test_dir = Path("d:/Projects/Xray-Ip/backend/python_ml/dataset/test/VIRAL_PNEUMONIA")
    if not test_dir.exists():
        print(f"Directory {test_dir} not found")
        return

    test_images = list(test_dir.glob("*.png"))[:10]

    print(f"Testing running API at {URL} with 10 Viral Pneumonia images...\n")
    
    for img_path in test_images:
        with open(img_path, 'rb') as f:
            files = {'image': f}
            try:
                r = requests.post(URL, files=files)
                if r.status_code == 200:
                    data = r.json()
                    print(f"Image: {img_path.name} -> Prediction: {data['disease']} ({data['confidence']}%)")
                else:
                    print(f"Error {img_path.name}: {r.status_code} - {r.text}")
            except Exception as e:
                print(f"Request failed for {img_path.name}: {e}")

if __name__ == "__main__":
    test_api_vp()
