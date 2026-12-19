"use client";
import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { useDb } from "@/lib/store";
import { createClass, updateClass } from "@/lib/services/admin";
import { PROGRAMS } from "@/lib/seed";
import { className } from "@/lib/utils";

export default function ClassFormModal({ open, onClose, cls }) {
  const db = useDb();
  const toast = useToast();
  const [f, setF] = useState({ program: cls?.program || PROGRAMS[0], semester: cls?.semester || 1, section: cls?.section || "A", year: cls?.year || "2026-27", teacherId: cls?.teacherId || "" });
  const [err, setErr] = useState("");
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const teachers = db.users.filter((u) => u.role === "teacher" && u.status === "approved");

  async function save() {
    if (!f.section.trim()) return setErr("Section is required");
    const dup = db.classes.some((c) => c.id !== cls?.id && c.program === f.program && Number(c.semester) === Number(f.semester) && c.section === f.section.trim().toUpperCase() && !c.archived);
    if (dup) return setErr("This class already exists");
    const res = cls ? await updateClass(cls.id, f) : await createClass(f);
    if (!res.ok) return setErr(res.message);
    toast(cls ? "Class updated" : "Class created", "success", className({ ...f, section: f.section.toUpperCase() }));
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} title={cls ? "Edit class" : "Create class"} subtitle={`Class name preview: ${className({ ...f, section: f.section.toUpperCase() })}`} size="md"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save}>{cls ? "Save" : "Create class"}</Button></>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Program"><Select value={f.program} onChange={set("program")}>{PROGRAMS.map((p) => <option key={p}>{p}</option>)}</Select></Field>
        <Field label="Semester"><Select value={f.semester} onChange={set("semester")}>{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n}>{n}</option>)}</Select></Field>
        <Field label="Section"><Input value={f.section} maxLength={2} onChange={set("section")} /></Field>
        <Field label="Academic year"><Input value={f.year} onChange={set("year")} placeholder="2026-27" /></Field>
        <Field label="Assigned teacher (optional)" className="sm:col-span-2"><Select value={f.teacherId} onChange={set("teacherId")}><option value="">Not assigned yet</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name} ({t.department})</option>)}</Select></Field>
      </div>
      {err && <p className="mt-3 text-sm text-bad">{err}</p>}
    </Modal>
  );
}
