import os
from contextlib import asynccontextmanager
from dotenv import load_dotenv

load_dotenv()
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
import face, roster
from core import ensure_admin, THRESHOLD
from routes_auth import router as auth_router
from routes_admin import router as admin_router
from routes_attendance import router as attendance_router

@asynccontextmanager
async def lifespan(app):
    ensure_admin()
    face.load()
    roster.rebuild()
    yield

app = FastAPI(title="AttendIQ API", lifespan=lifespan)
origins = [o.strip() for o in os.getenv("FRONTEND_ORIGIN", "http://localhost:3000,http://localhost:3001").split(",") if o.strip()]
app.add_middleware(CORSMiddleware, allow_origins=origins, allow_methods=["*"], allow_headers=["*"])
for r in (auth_router, admin_router, attendance_router):
    app.include_router(r)

@app.get("/health")
def health():
    return {"ok": True, "enrolled_faces": len(roster.state["meta"]), "threshold": THRESHOLD}
