import re, time
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from db import classes, students, sessions, audit, users
from core import current_user, admin_only, teacher_only, oid, pub, now_ms, notify, notify_admins, log, cname, THRESHOLD
import face, roster

router = APIRouter()
MARGIN = 0.10          # matches this close to the threshold are flagged "uncertain"
DATE = re.compile(r"^\d{4}-\d{2}-\d{2}$")

def own_class(user, cid):
    c = classes.find_one({"_id": oid(cid)})
    if not c or c.get("teacherId") != str(user["_id"]):
        raise HTTPException(404, "Class not found")
    if c["archived"]:
        raise HTTPException(409, "This class is archived")
    return c

# ---------- saving attendance ----------
class SessionIn(BaseModel):
    classId: str
    date: str = Field(pattern=r"^\d{4}-\d{2}-\d{2}$")
    title: str = Field(min_length=1, max_length=60)
    records: dict[str, str]
    method: str = "manual"

@router.post("/sessions", status_code=201)
def save_session(b: SessionIn, user=Depends(teacher_only)):
    c = own_class(user, b.classId)
    if b.method not in ("manual", "ai-upload", "ai-live"):
        raise HTTPException(422, "Unknown method")
    ids = {str(s["_id"]) for s in students.find({"classId": b.classId, "active": True})}
    if not b.records or set(b.records) - ids or any(v not in ("P", "A", "L") for v in b.records.values()):
        raise HTTPException(422, "The attendance data does not match this class")
    doc = {"classId": b.classId, "date": b.date, "title": b.title.strip(), "records": b.records, "method": b.method, "savedBy": str(user["_id"]), "savedAt": now_ms()}
    doc["_id"] = sessions.insert_one(doc).inserted_id
    present = sum(v != "A" for v in b.records.values())
    log(f"{user['name']} saved attendance for {cname(c)} ({round(100 * present / len(b.records))}%)")
    notify_admins("attendance", f"Attendance saved for {cname(c)} ({present}/{len(b.records)} present)")
    low = low_attendance(b.classId, ids)
    if low and user.get("prefs", {}).get("lowAttendance", True):
        notify(user["_id"], "alert", f"{low} student{'s' if low > 1 else ''} in {cname(c)} {'are' if low > 1 else 'is'} below 75% attendance")
    return {"session": pub(doc)}

def low_attendance(cid, ids):
    total, present = {}, {}
    for s in sessions.find({"classId": cid}):
        for sid, v in s["records"].items():
            total[sid] = total.get(sid, 0) + 1
            present[sid] = present.get(sid, 0) + (v != "A")
    return sum(1 for sid in ids if total.get(sid) and present[sid] / total[sid] < 0.75)

class CorrectIn(BaseModel):
    studentId: str
    to: str
    reason: str = Field(min_length=5, max_length=200)

@router.post("/sessions/{sid}/correct")
def correct(sid: str, b: CorrectIn, admin=Depends(admin_only)):
    s = sessions.find_one({"_id": oid(sid)})
    if not s or b.studentId not in s["records"] or b.to not in ("P", "A", "L"):
        raise HTTPException(404, "Session or student not found")
    old = s["records"][b.studentId]
    sessions.update_one({"_id": s["_id"]}, {"$set": {f"records.{b.studentId}": b.to}})
    audit.insert_one({"sessionId": sid, "studentId": b.studentId, "from": old, "to": b.to, "reason": b.reason.strip(), "by": admin["name"], "at": now_ms()})
    c = classes.find_one({"_id": oid(s["classId"])})
    notify(s["savedBy"], "correction", f"{admin['name']} corrected an attendance record in {cname(c)}")
    return {"ok": True}

# ---------- recognition (suggestions only, the teacher reviews them) ----------
conf = lambda sim: round(max(0.0, min(1.0, (sim - 0.2) / 0.6)), 2)
uncertain = lambda sim: sim < THRESHOLD + MARGIN

def analyze(faces_per_image, cid):
    """Matches every face. Returns best similarity per student of this class, possible duplicates,
    students of other classes, and the embeddings of faces nobody matched."""
    best, dup, other, unknown = {}, set(), {}, []
    for faces in faces_per_image:
        seen_here = {}
        for emb, box in faces:
            m, sim = roster.best(emb)
            if not m or sim < THRESHOLD:
                unknown.append(emb)
            elif m["classId"] == cid:
                best[m["id"]] = max(best.get(m["id"], 0), sim)
                seen_here[m["id"]] = seen_here.get(m["id"], 0) + 1
            else:
                other[m["id"]] = m
        dup |= {k for k, n in seen_here.items() if n > 1}
    return best, dup, other, unknown

def other_info(other):
    out = []
    for m in other.values():
        c = classes.find_one({"_id": oid(m["classId"])})
        out.append({"name": m["name"], "roll": m["roll"], "section": cname(c) if c else ""})
    return out

class PhotosIn(BaseModel):
    classId: str
    images: list[str] = Field(min_length=1, max_length=6)

@router.post("/recognize/photos")
def recognize_photos(b: PhotosIn, user=Depends(teacher_only)):
    own_class(user, b.classId)
    per_image = []
    for img in b.images:
        decoded = face.decode(img)
        if decoded is None:
            raise HTTPException(422, "One of the photos could not be read")
        per_image.append(face.detect(decoded, big=True))
    best, dup, other, unknown = analyze(per_image, b.classId)
    results = []
    for s in students.find({"classId": b.classId, "active": True}):
        sid = str(s["_id"])
        if sid in best:
            results.append({"studentId": sid, "status": "P", "confidence": conf(best[sid]), "uncertain": uncertain(best[sid])})
        else:
            results.append({"studentId": sid, "status": "A", "confidence": None})
    return {"results": results, "unrecognizedFaces": len(unknown), "duplicates": sorted(dup), "otherSection": other_info(other),
            "facesDetected": sum(len(f) for f in per_image), "simulated": False}

# Live mode: alerts only fire after the same person is seen in 3 frames, at most once per 5 minutes.
_seen, _unknowns = {}, []

def confirm(key, need=3):
    now = time.time()
    for k in [k for k, v in _seen.items() if now - v["last"] > 600]:
        del _seen[k]
    s = _seen.setdefault(key, {"n": 0, "last": now, "alerted": 0})
    if now - s["last"] > 60:
        s["n"] = 0
    s["n"] += 1
    s["last"] = now
    if s["n"] >= need and now - s["alerted"] > 300:
        s["alerted"] = now
        return True
    return False

def unknown_key(emb, cid):
    now = time.time()
    _unknowns[:] = [u for u in _unknowns if now - u["t"] < 600]
    for u in _unknowns:
        if u["cid"] == cid and float(u["emb"] @ emb) > 0.5:
            u["t"] = now
            return u["id"]
    u = {"emb": emb, "t": now, "cid": cid, "id": f"u{int(now * 1000)}"}
    _unknowns.append(u)
    return u["id"]

class FrameIn(BaseModel):
    classId: str
    image: str

@router.post("/recognize/frame")
def recognize_frame(b: FrameIn, user=Depends(teacher_only)):
    c = own_class(user, b.classId)
    img = face.decode(b.image)
    if img is None:
        raise HTTPException(422, "The camera frame could not be read")
    faces = face.detect(img)
    best, dup, other, unknown = analyze([faces], b.classId)
    for emb in unknown:
        if confirm(unknown_key(emb, b.classId)):
            for uid in {str(user["_id"]), *[str(a["_id"]) for a in users.find({"role": "admin"})]}:
                notify(uid, "alert", f"An unrecognized person was seen in {cname(c)}")
    for m in other.values():
        if confirm(f"s:{m['id']}"):
            notify(user["_id"], "alert", f"{m['name']} ({m['roll']}) from another class was seen in {cname(c)}")
    return {"seen": [{"studentId": k, "confidence": conf(v), "uncertain": uncertain(v)} for k, v in best.items()],
            "faces": len(faces), "unknown": len(unknown), "otherSection": other_info(other)}
