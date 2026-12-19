"use client";
import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { Field, Select } from "@/components/ui/Input";
import { Avatar, Badge } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/Toast";
import { useDb } from "@/lib/store";
import { assignTeacher } from "@/lib/services/admin";
import { className } from "@/lib/utils";

export default function AssignTeacherModal({ open, onClose, cls }) {
  const db = useDb();
  const toast = useToast();
  const [id, setId] = useState(cls.teacherId || "");
  const teachers = db.users.filter((u) => u.role === "teacher" && u.status === "approved");
  const t = teachers.find((x) => x.id === id);
  const current = t ? db.classes.filter((c) => c.teacherId === t.id && !c.archived) : [];
  const go = async () => { const r = await assignTeacher(cls.id, id); if (!r.ok) return; toast("Teacher assigned", "success", `${t.name} now teaches ${className(cls)}`); onClose(); };
  return (
    <Modal open={open} onClose={onClose} title="Assign teacher" subtitle={`Class ${className(cls)}`} size="sm"
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button disabled={!t || id === cls.teacherId} onClick={go}>Confirm assignment</Button></>}>
      <Field label="Teacher"><Select value={id} onChange={(e) => setId(e.target.value)}><option value="">Select a teacher</option>{teachers.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select></Field>
      {t && (
        <div className="mt-4 rounded-xl border border-line p-4">
          <div className="flex items-center gap-3"><Avatar name={t.name} src={t.avatar} size={44} /><div><p className="font-medium text-ink">{t.name}</p><p className="text-xs text-soft">{t.designation}, {t.department}</p></div></div>
          <p className="mt-3 text-sm text-soft">{t.email}</p>
          <p className="mb-1.5 mt-3 text-xs font-medium text-soft">Current classes</p>
          <div className="flex flex-wrap gap-1.5">{current.length ? current.map((c) => <Badge key={c.id} tone="primary">{className(c)}</Badge>) : <span className="text-sm text-soft">None yet</span>}</div>
        </div>
      )}
      <p className="mt-3 text-xs text-soft">Past attendance sessions keep the teacher who saved them.</p>
    </Modal>
  );
}
