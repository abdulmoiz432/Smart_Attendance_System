"use client";
import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { CheckCheck, RotateCcw, Save, Search } from "lucide-react";
import PageHeader from "@/components/dashboard/PageHeader";
import AttendanceToggle from "@/components/attendance/AttendanceToggle";
import AttendanceSessionSummary from "@/components/attendance/AttendanceSessionSummary";
import Button from "@/components/ui/Button";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Modal from "@/components/ui/Modal";
import { Field, Input } from "@/components/ui/Input";
import { Avatar, Card, EmptyState } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/Toast";
import { useDb } from "@/lib/store";
import { useSession } from "@/lib/services/auth";
import { classSessions, classStudents } from "@/lib/stats";
import { saveSession } from "@/lib/services/attendance";
import { setDirty } from "@/lib/guard";
import { className, iso, pct } from "@/lib/utils";

export default function Mark() {
  const { id } = useParams();
  const router = useRouter();
  const db = useDb();
  const toast = useToast();
  const { user } = useSession();
  const c = db.classes.find((x) => x.id === id);
  const students = c ? classStudents(db, id) : [];
  const [records, setRecords] = useState({});
  const [q, setQ] = useState("");
  const [date, setDate] = useState(iso());
  const [title, setTitle] = useState("");
  const [confirm, setConfirm] = useState(false);
  const [saved, setSaved] = useState(null);
  const n = classSessions(db, id).length;
  useEffect(() => { if (!title) setTitle(`Lecture ${n + 1}`); }, [n]); // eslint-disable-line

  const marked = Object.values(records).filter(Boolean);
  const present = marked.filter((v) => v !== "A").length, absent = marked.filter((v) => v === "A").length;
  const unmarked = students.length - marked.length;
  const dirty = marked.length > 0 && !saved;
  useEffect(() => {
    setDirty(dirty);
    const h = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", h);
    return () => { window.removeEventListener("beforeunload", h); setDirty(false); };
  }, [dirty]);

  const shown = useMemo(() => students.filter((s) => !q || (s.name + s.roll).toLowerCase().includes(q.toLowerCase())), [students, q]);
  if (!user) return null;
  if (!c || c.teacherId !== user.id) return <EmptyState title="Class not found" action={<Link href="/teacher"><Button>Back to dashboard</Button></Link>} />;

  const set = (sid, v) => setRecords((r) => ({ ...r, [sid]: v }));
  const markAll = () => setRecords(Object.fromEntries(students.map((s) => [s.id, "P"])));
  const save = async () => {
    const full = Object.fromEntries(students.map((s) => [s.id, records[s.id] || "A"]));
    const res = await saveSession({ classId: id, date, title: title.trim() || `Lecture ${n + 1}`, records: full, method: "manual" });
    if (!res.ok) return;
    setDirty(false); setConfirm(false); setSaved(res.session); toast("Attendance saved", "success", `${className(c)}: ${present} present`);
  };

  return (
    <>
      <PageHeader back={{ href: `/teacher/classes/${id}`, label: className(c) }} title="Mark attendance" subtitle={`${className(c)} · ${students.length} students`} actions={<><Button variant="outline" icon={RotateCcw} onClick={() => setRecords({})}>Reset</Button><Button variant="outline" icon={CheckCheck} onClick={markAll}>Mark all present</Button></>} />
      <Card className="mb-4 grid gap-3 p-4 sm:grid-cols-3">
        <Field label="Session title"><Input value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
        <Field label="Date"><Input type="date" value={date} max={iso()} onChange={(e) => setDate(e.target.value)} /></Field>
        <Field label="Find a student"><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-soft" /><Input className="pl-9" placeholder="Name or roll number" value={q} onChange={(e) => setQ(e.target.value)} /></div></Field>
      </Card>

      <Card className="mb-24 overflow-hidden">
        {shown.map((s, i) => (
          <div key={s.id} className="flex items-center gap-3 border-b border-line px-4 py-2.5 last:border-0 hover:bg-sunken/50">
            <span className="w-6 text-xs tabular text-soft">{i + 1}</span>
            <Avatar name={s.name} src={s.photos?.[0]} size={34} />
            <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-ink">{s.name}</p><p className="text-xs tabular text-soft">{s.roll}</p></div>
            <AttendanceToggle value={records[s.id]} onChange={(v) => set(s.id, v)} />
          </div>
        ))}
        {shown.length === 0 && <p className="p-8 text-center text-sm text-soft">No students match your search</p>}
      </Card>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface/95 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-[1400px] flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-8">
          <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <span className="text-soft">Total <b className="text-ink">{students.length}</b></span>
            <span className="text-soft">Present <b className="text-ok">{present}</b></span>
            <span className="text-soft">Absent <b className="text-bad">{absent}</b></span>
            <span className="text-soft">Unmarked <b className="text-ink">{unmarked}</b></span>
            <span className="text-soft">Attendance <b className="text-ink">{pct(present, marked.length)}%</b></span>
          </div>
          <Button icon={Save} disabled={marked.length === 0} onClick={() => setConfirm(true)}>Save attendance</Button>
        </div>
      </div>

      <ConfirmDialog open={confirm} onClose={() => setConfirm(false)} onConfirm={save} confirmText="Save attendance" title="Save this attendance?">
        <div className="space-y-3 text-sm text-soft">
          <p>{title} on {date}: <b className="text-ok">{present} present</b>, <b className="text-bad">{absent} absent</b>{unmarked > 0 && <>, <b className="text-ink">{unmarked} unmarked</b></>}.</p>
          {unmarked > 0 && <p className="rounded-lg bg-warn/10 p-2.5 text-warn">{unmarked} students are not marked. They will be saved as absent.</p>}
        </div>
      </ConfirmDialog>
      <Modal open={!!saved} onClose={() => router.push(`/teacher/classes/${id}`)} title="Done" size="sm" footer={<><Button variant="ghost" onClick={() => router.push(`/teacher/classes/${id}/report`)}>View report</Button><Button onClick={() => router.push(`/teacher/classes/${id}`)}>Back to class</Button></>}>
        {saved && <AttendanceSessionSummary session={saved} />}
      </Modal>
    </>
  );
}
