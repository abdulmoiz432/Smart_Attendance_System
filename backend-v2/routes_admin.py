import numpy as np
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from db import users, classes, students
from core import admin_only, current_user, oid, pub, now_ms, notify, log, cname, THRESHOLD
import face, roster

router = APIRouter()

# ---------- teachers ----------
ALLOWED = {"approved": ("pending", "rejected", "suspended"), "rejected": ("pending",), "suspended": ("approved",)}

class StatusIn(BaseModel):
    status: str

@router.post("/teachers/{tid}/status")
def teacher_status(tid: str, b: StatusIn, admin=Depends(admin_only)):
    t = users.find_one({"_id": oid(tid), "role": "teacher"})
    if not t:
        raise HTTPException(404, "Teacher not found")
    if b.status not in ALLOWED or t["status"] not in ALLOWED[b.status]:
        raise HTTPException(409, f"A {t['status']} account cannot become {b.status}")
    users.update_one({"_id": t["_id"]}, {"$set": {"status": b.status, **({"approvedSeen": False} if b.status == "approved" else {})}})
    verb = "reactivated" if b.status == "approved" and t["status"] == "suspended" else b.status
    notify(t["_id"], "system", f"Your account was {verb}")
    log(f"{t['name']} was {verb}")
    return {"ok": True}

# ---------- classes ----------
class ClassIn(BaseModel):
    program: str = Field(min_length=2, max_length=20)
    semester: int = Field(ge=1, le=8)
    section: str = Field(min_length=1, max_length=2)
    year: str = Field(min_length=4, max_length=12)
    teacherId: str = ""

def check_teacher(tid):
    if tid and not users.find_one({"_id": oid(tid), "role": "teacher", "status": "approved"}):
        raise HTTPException(422, "Choose an approved teacher")

def check_duplicate(b, skip=None):
    q = {"program": b.program, "semester": b.semester, "section": b.section.upper(), "archived": False}
    if skip:
        q["_id"] = {"$ne": skip}
    if classes.find_one(q):
        raise HTTPException(409, "This class already exists")

@router.post("/classes", status_code=201)
def create_class(b: ClassIn, admin=Depends(admin_only)):
    check_teacher(b.teacherId); check_duplicate(b)
    doc = {**b.model_dump(), "section": b.section.upper(), "archived": False, "createdAt": now_ms(), "history": []}
    doc["_id"] = classes.insert_one(doc).inserted_id
    if b.teacherId:
        notify(b.teacherId, "assign", f"You were assigned to {cname(doc)}")
    log(f"Class {cname(doc)} was created")
    return {"class": pub(doc)}

def get_class(cid):
    c = classes.find_one({"_id": oid(cid)})
    if not c:
        raise HTTPException(404, "Class not found")
    return c

@router.patch("/classes/{cid}")
def update_class(cid: str, b: ClassIn, admin=Depends(admin_only)):
    c = get_class(cid)
    check_teacher(b.teacherId); check_duplicate(b, skip=c["_id"])
    classes.update_one({"_id": c["_id"]}, {"$set": {**b.model_dump(), "section": b.section.upper()}})
    if b.teacherId and b.teacherId != c.get("teacherId"):
        notify(b.teacherId, "assign", f"You were assigned to {cname({**c, **b.model_dump(), 'section': b.section.upper()})}")
    return {"ok": True}

class ArchiveIn(BaseModel):
    archived: bool

@router.post("/classes/{cid}/archive")
def archive_class(cid: str, b: ArchiveIn, admin=Depends(admin_only)):
    c = get_class(cid)
    classes.update_one({"_id": c["_id"]}, {"$set": {"archived": b.archived}})
    log(f"Class {cname(c)} was {'archived' if b.archived else 'restored'}")
    return {"ok": True}

@router.post("/classes/{cid}/promote")
def promote_class(cid: str, admin=Depends(admin_only)):
    from db import sessions
    c = get_class(cid)
    if c["archived"] or c["semester"] >= 8:
        raise HTTPException(409, "This class cannot be promoted")
    n = sessions.count_documents({"classId": cid})
    entry = {"semester": c["semester"], "year": c["year"], "note": f"Completed ({n} sessions kept)"}
    classes.update_one({"_id": c["_id"]}, {"$set": {"semester": c["semester"] + 1, "history": [entry, *c.get("history", [])]}})
    log(f"{cname(c)} was promoted to semester {c['semester'] + 1}")
    return {"ok": True}

class AssignIn(BaseModel):
    teacherId: str

@router.post("/classes/{cid}/assign")
def assign_teacher(cid: str, b: AssignIn, admin=Depends(admin_only)):
    c = get_class(cid)
    check_teacher(b.teacherId)
    t = users.find_one({"_id": oid(b.teacherId)})
    classes.update_one({"_id": c["_id"]}, {"$set": {"teacherId": b.teacherId}})
    notify(b.teacherId, "assign", f"You were assigned to {cname(c)}")
    log(f"{t['name']} was assigned to {cname(c)}")
    return {"ok": True}

# ---------- students ----------
MAX_PHOTO = 600_000

class StudentIn(BaseModel):
    classId: str
    name: str = Field(min_length=3, max_length=80)
    roll: str = Field(min_length=1, max_length=20)
    photos: list[str] = Field(default_factory=list, max_length=15)

class StudentPatch(BaseModel):
    name: str | None = Field(default=None, min_length=3, max_length=80)
    roll: str | None = Field(default=None, min_length=1, max_length=20)
    photos: list[str] | None = Field(default=None, max_length=15)
    active: bool | None = None

class ImportIn(BaseModel):
    rows: list[list[str]] = Field(max_length=500)

def embed_photos(photos):
    """Needs 3+ photos that each hold exactly one face. Returns (embeddings, first usable image)."""
    embs, first = [], None
    for p in photos:
        if len(p) > MAX_PHOTO:
            continue
        img = face.decode(p)
        found = face.detect(img)
        if len(found) == 1:
            embs.append(found[0][0].tolist())
            first = img if first is None else first
    if len(embs) < 3:
        raise HTTPException(422, f"Only {len(embs)} photos were usable. Each photo needs exactly one clear face (3 or more photos).")
    return embs, first

def check_twin(embs, skip=None):
    m = np.mean(embs, axis=0)
    twin, sim = roster.best(m / np.linalg.norm(m))
    if twin and sim >= THRESHOLD and twin["id"] != skip:
        raise HTTPException(409, f"This face is already enrolled as {twin['name']} ({twin['roll']})")

def roll_taken(roll, skip=None):
    q = {"rollKey": roll.strip().lower()}
    if skip:
        q["_id"] = {"$ne": skip}
    return students.find_one(q) is not None

@router.post("/students", status_code=201)
def add_student(b: StudentIn, admin=Depends(admin_only)):
    c = get_class(b.classId)
    if roll_taken(b.roll):
        raise HTTPException(409, "This roll number already exists.")
    doc = {"classId": b.classId, "name": b.name.strip(), "roll": b.roll.strip(), "rollKey": b.roll.strip().lower(), "active": True,
           "photos": [], "embeddings": [], "thumb": "", "createdAt": now_ms()}
    if b.photos:
        embs, first = embed_photos(b.photos)
        check_twin(embs)
        doc.update(photos=b.photos, embeddings=embs, thumb=face.thumb(first))
    students.insert_one(doc)
    roster.rebuild()
    log(f"{doc['name']} was added to {cname(c)}")
    return {"ok": True}

@router.patch("/students/{sid}")
def update_student(sid: str, b: StudentPatch, admin=Depends(admin_only)):
    s = students.find_one({"_id": oid(sid)})
    if not s:
        raise HTTPException(404, "Student not found")
    patch = {}
    if b.name is not None:
        patch["name"] = b.name.strip()
    if b.roll is not None:
        if roll_taken(b.roll, skip=s["_id"]):
            raise HTTPException(409, "This roll number already exists.")
        patch.update(roll=b.roll.strip(), rollKey=b.roll.strip().lower())
    if b.active is not None:
        patch["active"] = b.active
    if b.photos is not None:
        if b.photos:
            embs, first = embed_photos(b.photos)
            check_twin(embs, skip=str(s["_id"]))
            patch.update(photos=b.photos, embeddings=embs, thumb=face.thumb(first))
        else:
            patch.update(photos=[], embeddings=[], thumb="")
    if patch:
        students.update_one({"_id": s["_id"]}, {"$set": patch})
        roster.rebuild()
    return {"ok": True}

@router.get("/students/{sid}/photos")
def student_photos(sid: str, admin=Depends(admin_only)):
    s = students.find_one({"_id": oid(sid)})
    if not s:
        raise HTTPException(404, "Student not found")
    return {"photos": s.get("photos", [])}

@router.post("/classes/{cid}/students/import")
def import_students(cid: str, b: ImportIn, admin=Depends(admin_only)):
    c = get_class(cid)
    added, skipped = 0, []
    for row in b.rows:
        roll, name = (row + ["", ""])[:2]
        roll, name = roll.strip(), name.strip()
        if not roll or len(name) < 3 or roll_taken(roll):
            skipped.append(roll or "(empty)")
            continue
        students.insert_one({"classId": cid, "name": name, "roll": roll, "rollKey": roll.lower(), "active": True, "photos": [], "embeddings": [], "thumb": "", "createdAt": now_ms()})
        added += 1
    if added:
        log(f"{added} students were imported into {cname(c)}")
    return {"added": added, "skipped": skipped}
