import os, base64, threading
import cv2, numpy as np

_model = None
_lock = threading.Lock()

def load():
    global _model
    from insightface.app import FaceAnalysis
    gpu = os.getenv("USE_GPU") == "1"
    providers = ["CUDAExecutionProvider", "CPUExecutionProvider"] if gpu else ["CPUExecutionProvider"]
    _model = FaceAnalysis(name=os.getenv("FACE_MODEL", "buffalo_l"), providers=providers)
    _model.prepare(ctx_id=0, det_size=(640, 640))

def decode(data_url):
    try:
        raw = base64.b64decode(data_url.split(",")[-1])
        return cv2.imdecode(np.frombuffer(raw, np.uint8), cv2.IMREAD_COLOR)
    except Exception:
        return None

def detect(img, big=False):
    """Every face in the image as (embedding, [x1, y1, x2, y2]). big=True looks harder for small faces (classroom photos)."""
    if img is None:
        return []
    with _lock:
        det = getattr(_model, "det_model", None)
        old = getattr(det, "input_size", None)
        try:
            if big and old is not None:
                det.input_size = (1280, 1280)
            found = _model.get(img)
        finally:
            if big and old is not None:
                det.input_size = old
    return [(f.normed_embedding, f.bbox.astype(int).tolist()) for f in found]

def thumb(img, size=96):
    h, w = img.shape[:2]
    s = min(h, w)
    crop = img[(h - s) // 2:(h - s) // 2 + s, (w - s) // 2:(w - s) // 2 + s]
    ok, buf = cv2.imencode(".jpg", cv2.resize(crop, (size, size)), [cv2.IMWRITE_JPEG_QUALITY, 70])
    return "data:image/jpeg;base64," + base64.b64encode(buf).decode()
