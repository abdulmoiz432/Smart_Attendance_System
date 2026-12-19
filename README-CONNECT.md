# Connecting the new frontend to the new backend

Put both folders next to your old ones:

```
smart-classroom\
  backend\        (old, unchanged)
  frontend\       (old, unchanged)
  backend-v2\     NEW: API for the new design, its own database "attendiq"
  frontend-v2\    NEW: the design you approved, now connected
```

## 1. Backend
Stop the old backend first (both use port 8000). Use the same virtual environment as before.
```
cd C:\Users\ABDUL MOIZ\Pictures\smart-classroom\backend-v2
..\backend\venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
```
Edit `.env`:
- `SECRET_KEY`: a long random string (`python -c "import secrets; print(secrets.token_hex(32))"`)
- `ADMIN_EMAIL` and `ADMIN_PASSWORD` (8+ characters): this becomes the administrator account, created on the first start
- Leave the rest as it is

Start it (MongoDB must be running):
```
python -m uvicorn main:app --reload --port 8000
```
Wait for `Application startup complete`, then open http://localhost:8000/health.

## 2. Frontend
```
cd C:\Users\ABDUL MOIZ\Pictures\smart-classroom\frontend-v2
copy .env.local.example .env.local
npm install
npm run dev -- -p 3001
```
Open http://localhost:3001.

## 3. First run (the database starts empty)
1. Sign in as **Administrator** with the email and password from `.env`.
2. Open the app in a private window, choose **Request access**, and register a teacher. Back in the admin window, open **Teachers** and approve the request.
3. **Classes**: create a class (for example BS-AI-5-A) and assign the teacher.
4. Open the class, **Add student**: enter name and roll number and add 5 to 8 photos (upload or webcam). Each photo needs exactly one clear face.
5. Sign in as the teacher. Try **Mark attendance**, **AI attendance** (upload classroom photos or use the live camera), and the **Attendance report**.

## What is real now
- Accounts, approvals, classes, students, sessions, corrections, audit history, notifications and analytics are stored in MongoDB.
- Face recognition runs on the server with InsightFace. Results are suggestions: the teacher reviews them before saving.
- Faces that match nobody are counted as unrecognized, and students from other classes are listed. In live mode a stranger or other-class student raises a notification after 3 frames (once per 5 minutes).
- Only students with enrolled photos can be recognized. Students added by CSV are marked absent until photos are added.

## Tuning
`THRESHOLD` in `backend-v2\.env` (default 0.45): raise it if wrong people are accepted, lower it if real students are missed. Restart the backend after changing it.
Use `FACE_MODEL=buffalo_s` for faster recognition on a weak computer.

## Notes
- Classroom photos work best when faces are large and clear. Faces at the back of a wide shot can be missed; take 2 to 4 closer photos instead.
- Suspended teachers lose access immediately. Passwords are hashed. Too many failed logins are blocked for a few minutes.
- For a real deployment use HTTPS and a strong SECRET_KEY. The camera only works on localhost or HTTPS.
