# Smart Classroom

Face-recognition attendance with outsider alerts.
Camera -> face detection -> face embedding (deep learning) -> match against the class roster -> present / other section / outsider.

Stack: Next.js (frontend), FastAPI (backend), MongoDB (database), InsightFace (pretrained face detector + ArcFace recognizer).

## What it does
- Admin enrolls students by taking photos with the webcam (or uploading photos). Only face embeddings are stored, never the photos.
- Teacher picks a section and starts attendance. The browser sends one frame per second to the backend.
- Green box = student of this class (marked present automatically). Orange = student of another section. Red = outsider.
- Outsider and other-section alerts fire only after the same person is seen in 3 frames, at most once per 5 minutes per person. Each alert keeps a small snapshot that is deleted automatically after 7 days.
- Pages: Live, Students, Attendance (with CSV download), Alerts.
- Security: bcrypt password hashes, JWT login, roles (the first account is the admin, later accounts are teachers). Only the admin can enroll or remove students.

## Requirements
- Python 3.10 or 3.11
- Node.js 18 or newer
- MongoDB Community running locally (default port 27017)
- A webcam

## Run the backend
```
cd backend
python -m venv venv
venv\Scripts\activate          (Windows)   or   source venv/bin/activate   (Linux/Mac)
pip install -r requirements.txt
copy .env.example .env         (Windows)   or   cp .env.example .env
```
Open `.env` and set SECRET_KEY to a long random string. Then:
```
uvicorn main:app --reload --port 8000
```
The first start downloads the InsightFace models (about 300 MB, internet needed once). Check http://localhost:8000/health.

If `pip install insightface` fails on Windows, install "Microsoft C++ Build Tools" first, or run the backend on Kaggle/Colab/Linux.

## Run the frontend
```
cd frontend
npm install
copy .env.local.example .env.local      (or cp)
npm run dev
```
Open http://localhost:3000 (the camera only works on localhost or HTTPS).

## How to use it
1. Register the first account: it becomes the admin.
2. Students page: take 5 to 8 photos of a classmate (with their consent), enter name, roll number and section, press Enroll.
3. Live page: type the section, press Start attendance, and point the camera at the class.
4. Test the outsider alert: let someone who is not enrolled stand in front of the camera for about 3 seconds.
5. Attendance page: see present/absent for any date and download the CSV. Alerts page: review the alerts.

## Tuning
- `THRESHOLD` in `.env` (default 0.45) is the minimum similarity to accept a face as an enrolled student. Raise it if strangers are accepted as students. Lower it if real students are shown as outsiders.
- `FACE_MODEL=buffalo_s` is faster on a weak CPU. `USE_GPU=1` uses the GPU if onnxruntime-gpu is installed.

## Privacy
Get written consent from every student you enroll. Stored data: name, roll number, section, face embeddings. Outsider embeddings are kept in memory only for a few minutes, and alert snapshots expire after 7 days. Alerts are a "needs a human check" message and never a final accusation.

## API (http://localhost:8000/docs)
POST /register, POST /token, GET/POST/DELETE /students, POST /predict, GET /attendance, GET /alerts, PATCH /alerts/{id}/review, GET /health
