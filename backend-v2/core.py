import os, time
import jwt, bcrypt
from bson import ObjectId
from bson.errors import InvalidId
from fastapi import Depends, HTTPException
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from db import users, notifications, activity

SECRET = os.getenv("SECRET_KEY", "change-me")
THRESHOLD = float(os.getenv("THRESHOLD", "0.45"))
bearer = HTTPBearer(auto_error=False)
PRIVATE = {"password", "embeddings", "photos", "thumb", "rollKey"}
DEFAULT_PREFS = {"requests": True, "attendance": True, "lowAttendance": True}

now_ms = lambda: int(time.time() * 1000)
cname = lambda c: f"{c['program']}-{c['semester']}-{c['section']}"

def oid(v):
    try:
        return ObjectId(v)
    except (InvalidId, TypeError):
        raise HTTPException(404, "Not found")

def pub(doc):
    d = {k: v for k, v in doc.items() if k not in PRIVATE and k != "_id"}
    d["id"] = str(doc["_id"])
    return d

def hash_pw(p):
    return bcrypt.hashpw(p.encode(), bcrypt.gensalt())

def make_token(user, hours):
    return jwt.encode({"sub": str(user["_id"]), "exp": int(time.time()) + hours * 3600}, SECRET, algorithm="HS256")

def current_user(creds: HTTPAuthorizationCredentials = Depends(bearer)):
    if not creds:
        raise HTTPException(401, "Please sign in")
    try:
        sub = jwt.decode(creds.credentials, SECRET, algorithms=["HS256"])["sub"]
    except jwt.PyJWTError:
        raise HTTPException(401, "Your session expired. Please sign in again")
    u = users.find_one({"_id": oid(sub)})
    if not u or u["status"] != "approved":  # suspended users lose access immediately
        raise HTTPException(401, "This account cannot sign in")
    return u

def admin_only(u=Depends(current_user)):
    if u["role"] != "admin":
        raise HTTPException(403, "Administrators only")
    return u

def teacher_only(u=Depends(current_user)):
    if u["role"] != "teacher":
        raise HTTPException(403, "Teachers only")
    return u

def notify(to, kind, text):
    notifications.insert_one({"to": str(to), "type": kind, "text": text, "at": now_ms(), "read": False})

def notify_admins(kind, text):
    for a in users.find({"role": "admin"}):
        notify(a["_id"], kind, text)

def log(text):
    activity.insert_one({"text": text, "at": now_ms()})

def ensure_admin():
    if users.find_one({"role": "admin"}):
        return
    email, pw = os.getenv("ADMIN_EMAIL"), os.getenv("ADMIN_PASSWORD")
    if not email or not pw or len(pw) < 8:
        raise RuntimeError("Set ADMIN_EMAIL and ADMIN_PASSWORD (8+ characters) in .env to create the first administrator.")
    users.insert_one({"role": "admin", "name": os.getenv("ADMIN_NAME", "Administrator"), "email": email.strip().lower(), "password": hash_pw(pw),
                      "department": "Administration", "designation": "Administrator", "status": "approved", "avatar": "",
                      "approvedSeen": True, "requestedAt": now_ms(), "prefs": dict(DEFAULT_PREFS)})
    print(f"Created administrator account: {email}")
