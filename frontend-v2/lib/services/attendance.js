import { act, request } from "../api";
import { refresh } from "../store";

export const saveSession = ({ classId, date, title, records, method = "manual" }) =>
  act(async () => { const d = await request("/sessions", { method: "POST", body: { classId, date, title, records, method } }); await refresh(); return { ok: true, session: d.session }; });

export const correctAttendance = ({ sessionId, studentId, to, reason }) =>
  act(async () => { await request(`/sessions/${sessionId}/correct`, { method: "POST", body: { studentId, to, reason } }); await refresh(); return { ok: true }; });

// Recognition runs on the server's face model. Results are suggestions for the teacher to review.
export const recognizeImages = ({ classId, images }) => request("/recognize/photos", { method: "POST", body: { classId, images } });
export const recognizeFrame = ({ classId, image }) => request("/recognize/frame", { method: "POST", body: { classId, image } });
