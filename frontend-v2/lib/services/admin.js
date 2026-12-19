import { act, request } from "../api";
import { refresh } from "../store";

const go = (path, method, body, silent) => act(async () => { const d = await request(path, { method, body }); await refresh(); return { ok: true, ...d }; }, { silent });

const setStatus = (id, status) => go(`/teachers/${id}/status`, "POST", { status });
export const approveTeacher = (id) => setStatus(id, "approved");
export const rejectTeacher = (id) => setStatus(id, "rejected");
export const suspendTeacher = (id) => setStatus(id, "suspended");
export const reactivateTeacher = (id) => setStatus(id, "approved");

const classBody = (d) => ({ program: d.program, semester: Number(d.semester), section: d.section.trim(), year: d.year, teacherId: d.teacherId || "" });
export const createClass = (d) => go("/classes", "POST", classBody(d), true);
export const updateClass = (id, d) => go(`/classes/${id}`, "PATCH", classBody(d), true);
export const archiveClass = (id, archived = true) => go(`/classes/${id}/archive`, "POST", { archived });
export const promoteClass = (id) => go(`/classes/${id}/promote`, "POST");
export const assignTeacher = (classId, teacherId) => go(`/classes/${classId}/assign`, "POST", { teacherId });

export const addStudent = (d) => go("/students", "POST", { classId: d.classId, name: d.name.trim(), roll: d.roll.trim(), photos: d.photos || [] }, true);
export const updateStudent = (id, patch) => go(`/students/${id}`, "PATCH", patch, true);
export const getStudentPhotos = (id) => request(`/students/${id}/photos`).then((d) => d.photos);
export const importStudents = (classId, rows) => act(async () => { const d = await request(`/classes/${classId}/students/import`, { method: "POST", body: { rows } }); await refresh(); return d; });
