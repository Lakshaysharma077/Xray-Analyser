import torch
import torch.nn as nn
from torchvision import models


class CovidClassifier(nn.Module):
    """DenseNet-121 based classifier for multi-class Chest X-ray analysis.

    Supports an arbitrary number of output classes (default 4):
        0 — COVID19
        1 — LUNG_OPACITY
        2 — NORMAL
        3 — VIRAL_PNEUMONIA
    (Actual mapping depends on alphabetical folder order in the dataset.)
    """

    def __init__(self, num_classes=4, pretrained=False):
        super(CovidClassifier, self).__init__()
        self.backbone = models.densenet121(
            weights="DEFAULT" if pretrained else None
        )

        num_features = self.backbone.classifier.in_features
        self.backbone.classifier = nn.Sequential(
            nn.Dropout(0.5),
            nn.Linear(num_features, 512),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(512, num_classes),
        )

        # Cache last feature maps for Grad-CAM
        self.features = None
        self.backbone.features.register_forward_hook(self._save_features)

    def _save_features(self, module, input, output):
        self.features = output

    # Keep old name for backward compat with any saved hooks
    def save_features(self, module, input, output):
        self.features = output

    def forward(self, x):
        return self.backbone(x)


import numpy as np
import cv2
import io
from PIL import Image

class XrayPreprocessTransform(object):
    """
    Unified deterministic preprocessing for Chest X-ray images.
    Applies border removal, center cropping (artifact removal), CLAHE, and Gaussian Blur.
    """
    def __init__(self, apply_clahe=True, crop_margins=True, min_dim_threshold=220):
        self.apply_clahe = apply_clahe
        self.crop_margins = crop_margins
        self.min_dim_threshold = min_dim_threshold

    def __call__(self, img):
        # 0. Cache original size to determine if the image is high-resolution
        orig_w, orig_h = img.size

        # 1. Intermediate resize to 256x256 to speed up CPU-heavy OpenCV/numpy operations
        img_resized = img.resize((256, 256))
        
        # 2. Convert PIL image to grayscale
        img_gray_pil = img_resized.convert("L")
        img_gray = np.array(img_gray_pil)

        # 3. Border removal (find bounding box of non-black pixels)
        mask = img_gray > 10
        if mask.any():
            rows = np.any(mask, axis=1)
            cols = np.any(mask, axis=0)
            ymin, ymax = np.where(rows)[0][[0, -1]]
            xmin, xmax = np.where(cols)[0][[0, -1]]
            if ymax > ymin and xmax > xmin:
                img_cropped = img_gray[ymin:ymax+1, xmin:xmax+1]
            else:
                img_cropped = img_gray
        else:
            img_cropped = img_gray

        # 4. Crop peripheral margins (remove text annotations / markers in outer 7.5%)
        if self.crop_margins:
            h, w = img_cropped.shape
            margin_h = int(0.075 * h)
            margin_w = int(0.075 * w)
            ymin = margin_h
            ymax = h - margin_h
            xmin = margin_w
            xmax = w - margin_w
            if ymax > ymin and xmax > xmin:
                img_cropped = img_cropped[ymin:ymax, xmin:xmax]

        # 5. Apply CLAHE
        if self.apply_clahe:
            clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
            img_processed = clahe.apply(img_cropped)
        else:
            img_processed = img_cropped

        # 6. Gaussian Blur to denoise: only apply if the original image was high-resolution
        if min(orig_w, orig_h) >= self.min_dim_threshold:
            img_processed = cv2.GaussianBlur(img_processed, (3, 3), 0)

        # 7. Convert back to RGB PIL image (DenseNet expectations)
        return Image.fromarray(img_processed).convert("RGB")


class SimulatedJPEGCompression(object):
    """
    Simulates JPEG compression artifacts in Chrome-uploaded/screenshot images.
    """
    def __init__(self, quality_range=(50, 95), p=0.5):
        self.quality_range = quality_range
        self.p = p

    def __call__(self, img):
        if np.random.rand() > self.p:
            return img
        buffer = io.BytesIO()
        quality = np.random.randint(self.quality_range[0], self.quality_range[1] + 1)
        img.save(buffer, format="JPEG", quality=quality)
        buffer.seek(0)
        return Image.open(buffer)


class AdditiveGaussianNoise(object):
    """
    Simulates sensor noise of mobile capture photographs of radiology screens/films.
    """
    def __init__(self, std_range=(0.01, 0.05), p=0.5):
        self.std_range = std_range
        self.p = p

    def __call__(self, img):
        if np.random.rand() > self.p:
            return img
        img_np = np.array(img).astype(np.float32) / 255.0
        std = np.random.uniform(self.std_range[0], self.std_range[1])
        noise = np.random.normal(0, std, img_np.shape)
        noisy_img = np.clip(img_np + noise, 0.0, 1.0) * 255.0
        return Image.fromarray(noisy_img.astype(np.uint8))

