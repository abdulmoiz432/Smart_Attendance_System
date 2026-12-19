"use client";
import { useState } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import { updateProfile } from "@/lib/services/auth";

const PREFS = [["requests", "Teacher registration requests"], ["attendance", "Attendance saved and corrected"], ["lowAttendance", "Low attendance alerts"]];

export default function ProfileModal({ user, open, onClose }) {
  const toast = useToast();
  const [name, setName] = useState(user.name);
  const [dept, setDept] = useState(user.department);
  const [prefs, setPrefs] = useState(user.prefs || {});
  const save = async () => { const r = await updateProfile(user.id, { name: name.trim() || user.name, department: dept, prefs }); if (!r.ok) return; toast("Profile updated"); onClose(); };
  return (
    <Modal open={open} onClose={onClose} title="Profile settings" subtitle={user.email} footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button onClick={save}>Save changes</Button></>}>
      <div className="space-y-4">
        <Field label="Full name"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
        <Field label="Department"><Input value={dept} onChange={(e) => setDept(e.target.value)} /></Field>
        <div>
          <p className="mb-2 text-xs font-medium text-soft">Notify me about</p>
          {PREFS.filter(([k]) => user.role === "admin" || k !== "requests").map(([k, label]) => (
            <label key={k} className="flex cursor-pointer items-center justify-between border-b border-line py-2.5 last:border-0">
              <span className="text-sm text-ink">{label}</span>
              <input type="checkbox" checked={prefs[k] !== false} onChange={(e) => setPrefs({ ...prefs, [k]: e.target.checked })} className="h-4 w-4 accent-[rgb(var(--primary))]" />
            </label>
          ))}
        </div>
      </div>
    </Modal>
  );
}
