import torch
import torch.nn.functional as F
import numpy as np
import cv2


class GradCAM:
    """Generate Gradient-weighted Class Activation Maps."""

    def __init__(self, model, target_layer):
        self.model = model
        self.target_layer = target_layer
        self.gradients = None
        self.activations = None
        target_layer.register_forward_hook(self._save_activation)
        target_layer.register_backward_hook(self._save_gradient)

    def _save_activation(self, module, input, output):
        self.activations = output.clone().detach()

    def _save_gradient(self, module, grad_input, grad_output):
        self.gradients = grad_output[0].clone().detach()

    # Aliases for compatibility with saved model hooks
    def save_activation(self, *args, **kwargs):
        return self._save_activation(*args, **kwargs)

    def save_gradient(self, *args, **kwargs):
        return self._save_gradient(*args, **kwargs)

    def generate_cam(self, input_tensor, class_idx):
        output = self.model(input_tensor)
        self.model.zero_grad()
        one_hot = torch.zeros_like(output)
        one_hot[0][class_idx] = 1
        output.backward(gradient=one_hot)

        gradients = self.gradients
        activations = self.activations
        weights = torch.mean(gradients, dim=(2, 3))

        cam = torch.zeros(activations.shape[2:]).to(activations.device)
        for i, w in enumerate(weights[0]):
            cam = cam + w * activations[0, i, :, :]

        cam = F.relu(cam)
        if cam.max() > 0:
            cam = cam - cam.min()
            cam = cam / cam.max()
        return cam.cpu().numpy()


def overlay_cam_on_image(image_np, cam, img_size=(224, 224)):
    """
    Resize cam to match image and blend as a jet heatmap.
    Returns a base64-encoded PNG of the overlay.
    """
    import base64
    import io
    from PIL import Image

    cam_resized = cv2.resize(cam, (image_np.shape[1], image_np.shape[0]))
    heatmap = cv2.applyColorMap(np.uint8(255 * cam_resized), cv2.COLORMAP_JET)
    heatmap = cv2.cvtColor(heatmap, cv2.COLOR_BGR2RGB)
    overlay = (0.5 * image_np + 0.5 * heatmap).astype(np.uint8)

    img_pil = Image.fromarray(overlay)
    buffer = io.BytesIO()
    img_pil.save(buffer, format="PNG")
    encoded = base64.b64encode(buffer.getvalue()).decode("utf-8")
    return f"data:image/png;base64,{encoded}"
