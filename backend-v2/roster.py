import numpy as np
from db import students

state = {"E": np.zeros((0, 512), dtype=np.float32), "meta": []}

def rebuild():
    """Average face fingerprint of every active student that has photos, kept in memory for fast matching."""
    E, meta = [], []
    for s in students.find({"active": True}):
        if not s.get("embeddings"):
            continue
        m = np.mean(s["embeddings"], axis=0)
        E.append(m / np.linalg.norm(m))
        meta.append({"id": str(s["_id"]), "name": s["name"], "roll": s["roll"], "classId": s["classId"]})
    state["E"] = np.array(E, dtype=np.float32) if E else np.zeros((0, 512), dtype=np.float32)
    state["meta"] = meta

def best(emb):
    """(student meta, similarity) of the closest enrolled student, or (None, 0)."""
    if not state["meta"]:
        return None, 0.0
    sims = state["E"] @ emb
    i = int(sims.argmax())
    return state["meta"][i], float(sims[i])
