"use client";
import { useEffect, useState } from "react";
import Modal from "@/components/ui/Modal";
import Button from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import { useToast } from "@/components/ui/Toast";
import ImageUploader from "./ImageUploader";
import WebcamCapture from "./WebcamCapture";
import { addStudent, getStudentPhotos, updateStudent } from "@/lib/services/admin";
import { cn } from "@/lib/utils";

const MIN = 5, MAX = 8;

export default function StudentFormModal({ open, onClose, classId, student }) {
  const toast = useToast();
  const [name, setName] = useState(student?.name || "");
  const [roll, setRoll] = useState(student?.roll || "");
  const [photos, setPhotos] = useState([]);
  const [initial, setInitial] = useState(null); // photos as stored on the server, to tell if the user changed them
  const [mode, setMode] = useState("upload");
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!student) return;
    getStudentPhotos(student.id).then((p) => { setPhotos(p); setInitial(JSON.stringify(p)); }).catch(() => {});
  }, [student]);

  const changed = !student || (initial !== null && JSON.stringify(photos) !== initial);

  async function save() {
    const er = {};
    if (name.trim().length < 3) er.name = "Enter the student's full name";
    if (!roll.trim()) er.roll = "Enter the roll number";
    if (changed && photos.length < MIN && (!student || photos.length > 0 || initial !== "[]")) er.photos = `Add at least ${MIN} photos (you have ${photos.length})`;
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const res = student
      ? await updateStudent(student.id, { name: name.trim(), roll: roll.trim(), ...(changed ? { photos } : {}) })
      : await addStudent({ classId, name, roll, photos });
    setBusy(false);
    if (!res.ok) return setErr(/photo|face/i.test(res.message || "") ? { photos: res.message } : { roll: res.message });
    toast(student ? "Student updated" : "Student added", "success", name);
    onClose();
  }

  return (
    <Modal open={open} onClose={onClose} size="lg" title={student ? "Edit student" : "Add student"} subtitle={`Photos help the AI recognize the student. Use ${MIN} to ${MAX} clear photos, one face per photo.`}
      footer={<><Button variant="ghost" onClick={onClose}>Cancel</Button><Button loading={busy} onClick={save}>{student ? "Save changes" : "Add student"}</Button></>}>
      <div className="grid gap-5 md:grid-cols-2">
        <div className="space-y-4">
          <Field label="Full name" error={err.name}><Input value={name} invalid={!!err.name} onChange={(e) => setName(e.target.value)} placeholder="Student full name" /></Field>
          <Field label="University roll number" error={err.roll}><Input value={roll} invalid={!!err.roll} onChange={(e) => setRoll(e.target.value)} placeholder="e.g. 241412" /></Field>
          {photos.length > 0 && (
            <div>
              <p className="mb-2 text-xs font-medium text-soft">Photos ({photos.length} / {MAX}), click one to remove it</p>
              <div className="grid grid-cols-4 gap-2">
                {photos.map((p, i) => (
                  <button key={i} type="button" title="Click to remove" onClick={() => setPhotos(photos.filter((_, k) => k !== i))} className="relative aspect-square overflow-hidden rounded-lg ring-1 ring-line hover:ring-bad">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            </div>
          )}
          {err.photos && <p className="text-xs text-bad">{err.photos}</p>}
        </div>
        <div>
          <div className="mb-3 grid grid-cols-2 rounded-lg bg-sunken p-1">
            {[["upload", "Upload images"], ["camera", "Use webcam"]].map(([k, l]) => (
              <button key={k} type="button" onClick={() => setMode(k)} className={cn("rounded-md py-1.5 text-sm font-medium transition", mode === k ? "bg-surface text-ink shadow-sm" : "text-soft")}>{l}</button>
            ))}
          </div>
          {mode === "upload" ? <ImageUploader images={photos} onChange={setPhotos} max={MAX} /> : <WebcamCapture count={photos.length} max={MAX} onCapture={(img) => setPhotos((p) => [...p, img].slice(0, MAX))} />}
        </div>
      </div>
    </Modal>
  );
}
