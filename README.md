# Smart Attendance System (AttendIQ)

A full-stack university attendance platform with AI face recognition. Teachers take attendance by hand, from classroom photos, or from a live camera. The AI only suggests, and the teacher reviews every result before it is saved. Administrators manage teachers, classes, students and reports.

> Semester project for **AI335 Deep Learning** and **Web Engineering & AI**.

## Features

**Administrator**
- Teacher registration requests: approve, reject, suspend, reactivate
- Classes (for example `BS-AI-5-A`): create, edit, archive, assign a teacher, promote a batch to the next semester without changing old records
- Students: add with 5 to 8 photos (upload or webcam), edit, deactivate, bulk import from CSV
- Attendance for any class and date, with corrections and an audit history
- Analytics: trends, class and teacher comparison, low-attendance students, distribution charts

**Teacher**
- Dashboard with assigned classes and statistics
- Manual attendance with a save confirmation and an unsaved-changes warning
- AI attendance from 1 to 6 classroom photos, or from the live camera
- Review screen with match confidence, uncertain matches, unrecognized faces, possible duplicates and students from other classes
- Attendance report matrix (sticky columns, CSV export, print)

**General**
- Light and dark theme, responsive layout, notifications, activity feed
- The camera never opens by itself. It starts only when the user presses a button and stops when closed

## How the AI part works

```
photo or camera frame
  -> face detection (SCRFD)
  -> face embedding, 512 numbers per face (ArcFace, ResNet-50)
  -> cosine similarity against the enrolled students
  -> present / uncertain / unrecognized / student of another class
  -> teacher reviews and corrects
  -> attendance saved
```

- Models: InsightFace `buffalo_l` pack (detector `det_10g`, recognizer `w600k_r50`)
- Only face embeddings and the enrollment photos are stored for students. Strangers' embeddings are kept in memory for a few minutes and then dropped
- In live mode, a stranger or a student from another class triggers a notification only after being seen in 3 frames, at most once per 5 minutes

## Tech stack

| Layer | Technology |
| --- | --- |
| Frontend | Next.js 14, React 18, Tailwind CSS, Framer Motion, Lucide, Recharts |
| Backend | FastAPI, Pydantic, PyJWT, bcrypt |
| Database | MongoDB |
| AI | InsightFace, ONNX Runtime, OpenCV, NumPy |

## Project structure

```
backend-v2/     FastAPI app: auth, admin, attendance, face recognition
frontend-v2/    Next.js app: pages, components, API services
```

## Run it locally

**Requirements:** Python 3.10 or 3.11, Node.js 18+, MongoDB Community running on port 27017, a webcam (optional).

### 1. Backend
```bash
cd backend-v2
python -m venv venv
venv\Scripts\activate          # Windows   (Linux/Mac: source venv/bin/activate)
pip install -r requirements.txt
copy .env.example .env         # Linux/Mac: cp .env.example .env
```
Edit `.env`: set `SECRET_KEY` (a long random string), `ADMIN_EMAIL` and `ADMIN_PASSWORD` (8+ characters). Then:
```bash
python -m uvicorn main:app --reload --port 8000
```
The first start downloads the face models (about 300 MB). Check `http://localhost:8000/health`.

### 2. Frontend
```bash
cd frontend-v2
copy .env.local.example .env.local
npm install
npm run dev -- -p 3001
```
Open `http://localhost:3001`.

### 3. First run
The database starts empty.
1. Sign in as **Administrator** with the email and password from `.env`.
2. In a private window, choose **Request access** and register a teacher. Approve it under **Teachers**.
3. Create a class and assign the teacher.
4. Add students with 5 to 8 photos each (one clear face per photo).
5. Sign in as the teacher and try manual attendance, AI attendance and the report.

## Configuration

| Variable (`backend-v2/.env`) | Meaning |
| --- | --- |
| `THRESHOLD` | Minimum similarity to accept a face (default `0.45`). Raise it if wrong people are accepted, lower it if real students are missed |
| `FACE_MODEL` | `buffalo_l` (accurate) or `buffalo_s` (faster) |
| `USE_GPU` | `1` to use the GPU if `onnxruntime-gpu` is installed |
| `FRONTEND_ORIGIN` | Allowed frontend addresses, comma separated |

## Privacy and limits

- Get written consent from every student whose face is enrolled
- Matches are suggestions, never a final decision. A person reviews every result
- Accuracy drops with poor light, extreme angles, masks and small faces at the back of a wide photo. Two to four closer photos work better than one wide shot
- Passwords are hashed, sessions use short-lived tokens, suspended accounts lose access immediately, and repeated failed logins are blocked for a few minutes
- Use HTTPS and a strong `SECRET_KEY` for any real deployment. The browser camera only works on `localhost` or HTTPS

## Roadmap

- Liveness check against photo spoofing
- Alerts page with short-lived snapshots for outsiders
- Engagement estimation from short video clips
- Deployment with Docker
## For backend
..\backend\venv\Scripts\activate
python -m uvicorn main:app --reload --port 8000
## Screenshots
![Login page](image-1.png)
![Admin Dashboard](image-2.png)
![Admin Classes](image-3.png)
![Admin Teachers](image-4.png)
![Admin Attendance](image-5.png)
![Admin Analytics](image-6.png)
![Teacher dashboard](image-7.png)
![Teacher Classview](image-8.png)
![Teacher Ai Attendance](image-9.png)
![After Attendance verification](image-10.png)
