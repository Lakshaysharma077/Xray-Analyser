import torch
import torch.nn as nn
from torchvision import models


class CovidClassifier(nn.Module):
    """DenseNet-121 based classifier for COVID-19 / Chest X-ray analysis."""

    def __init__(self, num_classes=2, pretrained=False):
        super(CovidClassifier, self).__init__()
        self.backbone = models.densenet121(
            weights=None if not pretrained else "DEFAULT"
        )

        num_features = self.backbone.classifier.in_features
        self.backbone.classifier = nn.Sequential(
            nn.Dropout(0.5),
            nn.Linear(num_features, 512),
            nn.ReLU(),
            nn.Dropout(0.3),
            nn.Linear(512, num_classes),
        )

        # Required for compatibility with saved model checkpoints
        self.features = None
        self.backbone.features.register_forward_hook(self.save_features)

    def save_features(self, module, input, output):
        self.features = output

    def forward(self, x):
        return self.backbone(x)
