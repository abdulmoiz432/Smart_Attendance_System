import time
from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
import bcrypt
from db import users, classes, students, sessions, notifications, activity, audit
from core import pub, hash_pw, make_token, current_user, now_ms, notify_admins, DEFAULT_PREFS

router = APIRouter()
EMAIL = r"^\S+@\S+\.\S+$"
_fails = {}

def _limit(key):
    now = time.time()
    _fails[key] = [t for t in _fails.get(key, []) if now - t < 600]
    if len(_fails[key]) >= 8:
        raise HTTPException(429, "Too many failed attempts. Try again in a few minutes.")

class RegisterIn(BaseModel):
    name: str = Field(min_length=3, max_length=80)
    email: str = Field(pattern=EMAIL, max_length=120)
    password: str = Field(min_length=8, max_length=72)
    department: str = Field(min_length=2, max_length=80)
    designation: str = Field(min_length=2, max_length=80)
    avatar: str = Field(default="", max_length=400000)

class LoginIn(BaseModel):
    email: str
    password: str
    role: str
    remember: bool = False

class ProfileIn(BaseModel):
    name: str | None = Field(default=None, min_length=3, max_length=80)
    department: str | None = Field(default=None, max_length=80)
    prefs: dict[str, bool] | None = None

@router.post("/auth/register-teacher", status_code=201)
def register_teacher(b: RegisterIn):
    email = b.email.strip().lower()
    if users.find_one({"email": email}):
        raise HTTPException(409, "An account with this email already exists.")
    doc = {"role": "teacher", "name": b.name.strip(), "email": email, "password": hash_pw(b.password), "department": b.department,
           "designation": b.designation, "status": "pending", "avatar": b.avatar, "approvedSeen": False, "requestedAt": now_ms(), "prefs": dict(DEFAULT_PREFS)}
    doc["_id"] = users.insert_one(doc).inserted_id
    notify_admins("request", f"{doc['name']} requested a teacher account")
    return {"user": pub(doc)}

@router.post("/auth/login")
def login(b: LoginIn):
    email = b.email.strip().lower()
    _limit(email)
    u = users.find_one({"email": email})
    if not u or not bcrypt.checkpw(b.password.encode(), u["password"]):
        _fails.setdefault(email, []).append(time.time())
        raise HTTPException(401, "Wrong email or password.")
    if u["role"] != b.role:
        raise HTTPException(403, {"code": "role", "message": f"This account is not registered as {'an administrator' if b.role == 'admin' else 'a teacher'}."})
    if u["status"] != "approved":
        raise HTTPException(403, {"code": u["status"], "user": {"name": u["name"], "email": u["email"]}})
    return {"token": make_token(u, 24 * 7 if b.remember else 12), "user": pub(u), "firstApproval": u["role"] == "teacher" and not u.get("approvedSeen", False)}

@router.post("/auth/approval-seen")
def approval_seen(u=Depends(current_user)):
    users.update_one({"_id": u["_id"]}, {"$set": {"approvedSeen": True}})
    return {"ok": True}

@router.patch("/me")
def update_me(b: ProfileIn, u=Depends(current_user)):
    patch = {k: v for k, v in b.model_dump().items() if v is not None}
    if patch:
        users.update_one({"_id": u["_id"]}, {"$set": patch})
    return {"ok": True}

@router.post("/notifications/read")
def read_notifications(u=Depends(current_user)):
    notifications.update_many({"to": str(u["_id"])}, {"$set": {"read": True}})
    return {"ok": True}

@router.get("/state")
def state(u=Depends(current_user)):
    me = str(u["_id"])
    student = lambda s: {**pub(s), "photos": [s["thumb"]] if s.get("thumb") else [], "photoCount": len(s.get("photos") or [])}
    if u["role"] == "admin":
        cls = list(classes.find())
        data = {"users": [pub(x) for x in users.find()], "activity": [pub(x) for x in activity.find().sort("at", -1).limit(40)],
                "audit": [pub(x) for x in audit.find().sort("at", -1).limit(200)]}
        stu, ses = list(students.find()), list(sessions.find())
    else:
        cls = list(classes.find({"teacherId": me}))
        ids = [str(c["_id"]) for c in cls]
        data = {"users": [pub(u)], "activity": [], "audit": []}
        stu, ses = list(students.find({"classId": {"$in": ids}})), list(sessions.find({"classId": {"$in": ids}}))
    return {**data, "me": pub(u), "classes": [pub(c) for c in cls], "students": [student(s) for s in stu], "sessions": [pub(s) for s in ses],
            "notifications": [pub(n) for n in notifications.find({"to": me}).sort("at", -1).limit(60)]}
