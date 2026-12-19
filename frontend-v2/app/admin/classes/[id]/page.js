"use client";
import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Archive, ArchiveRestore, FileUp, History, Pencil, Search, TrendingUp, UserCog, UserPlus, Users, ClipboardList, Percent } from "lucide-react";
import PageHeader from "@/components/dashboard/PageHeader";
import StatCard from "@/components/dashboard/StatCard";
import ChartCard, { tooltipStyle } from "@/components/dashboard/ChartCard";
import StudentTable from "@/components/students/StudentTable";
import StudentFormModal from "@/components/students/StudentFormModal";
import CsvImportModal from "@/components/students/CsvImportModal";
import ClassFormModal from "@/components/classes/ClassFormModal";
import AssignTeacherModal from "@/components/classes/AssignTeacherModal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Avatar, Badge, Card, EmptyState } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/Toast";
import { useDb } from "@/lib/store";
import { classSessions, classStat, studentStats } from "@/lib/stats";
import { archiveClass, promoteClass, updateStudent } from "@/lib/services/admin";
import { className, shortDate } from "@/lib/utils";

export default function ClassDetails() {
  const { id } = useParams();
  const router = useRouter();
  const db = useDb();
  const toast = useToast();
  const [q, setQ] = useState("");
  const [modal, setModal] = useState(null);
  const [edit, setEdit] = useState(null);
  const c = db.classes.find((x) => x.id === id);
  const rows = useMemo(() => (c ? studentStats(db, id) : []), [db, id, c]);
  if (!c) return <EmptyState title="Class not found" action={<Button onClick={() => router.push("/admin/classes")}>Back to classes</Button>} />;

  const st = classStat(db, id);
  const t = db.users.find((u) => u.id === c.teacherId);
  const all = db.students.filter((s) => s.classId === id).map((s) => rows.find((r) => r.student.id === s.id) || { student: s, pct: 0, present: 0, absent: 0, total: 0 });
  const shown = all.filter((r) => !q || (r.student.name + r.student.roll).toLowerCase().includes(q.toLowerCase()));
  const trend = classSessions(db, id).map((s) => { const v = Object.values(s.records); return { label: shortDate(s.date), pct: Math.round((v.filter((x) => x !== "A").length / (v.length || 1)) * 100) }; });

  const toggle = async (s) => { const r = await updateStudent(s.id, { active: !s.active }); if (r.ok) toast(s.active ? "Student deactivated" : "Student activated", "info", s.name); };

  return (
    <>
      <PageHeader back={{ href: "/admin/classes", label: "All classes" }} title={className(c)} subtitle={`Academic year ${c.year}${c.archived ? " · Archived" : ""}`} actions={<>
        <Button variant="outline" icon={Pencil} onClick={() => setModal("edit")}>Edit</Button>
        <Button variant="outline" icon={TrendingUp} disabled={c.archived || c.semester >= 8} onClick={() => setModal("promote")}>Promote to semester {c.semester + 1}</Button>
        <Button variant="outline" icon={c.archived ? ArchiveRestore : Archive} onClick={() => setModal("archive")}>{c.archived ? "Restore" : "Archive"}</Button>
      </>} />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <Card className="p-4">
          <p className="text-sm text-soft">Assigned teacher</p>
          <div className="mt-2.5 flex items-center gap-2.5">{t ? <Avatar name={t.name} src={t.avatar} size={36} /> : null}<div className="min-w-0"><p className="truncate font-medium text-ink">{t ? t.name : "Not assigned"}</p>{t && <p className="truncate text-xs text-soft">{t.department}</p>}</div></div>
          <Button variant="soft" size="sm" icon={UserCog} className="mt-3" onClick={() => setModal("assign")}>{t ? "Change teacher" : "Assign teacher"}</Button>
        </Card>
        <StatCard icon={Users} tone="accent" label="Students" value={st.students} hint={`Semester ${c.semester}, Section ${c.section}`} />
        <StatCard icon={ClipboardList} label="Sessions held" value={st.sessions} hint="This semester" />
        <StatCard icon={Percent} tone="ok" label="Attendance" value={`${st.pct}%`} hint="Class average" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Attendance overview" subtitle="Present rate for each session">
          {(col) => (
            <ResponsiveContainer><AreaChart data={trend} margin={{ left: -20, right: 8 }}>
              <defs><linearGradient id="g2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={col.accent} stopOpacity={0.35} /><stop offset="100%" stopColor={col.accent} stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke={col.line} vertical={false} /><XAxis dataKey="label" stroke={col.soft} fontSize={11} tickLine={false} axisLine={false} /><YAxis domain={[0, 100]} stroke={col.soft} fontSize={11} tickLine={false} axisLine={false} unit="%" />
              <Tooltip {...tooltipStyle(col)} formatter={(v) => [`${v}%`, "Present"]} /><Area dataKey="pct" stroke={col.accent} strokeWidth={2.5} fill="url(#g2)" animationDuration={900} />
            </AreaChart></ResponsiveContainer>
          )}
        </ChartCard>
        <Card className="p-4 sm:p-5">
          <h3 className="mb-3 flex items-center gap-2 font-semibold text-ink"><History className="h-4 w-4 text-soft" />Semester history</h3>
          <div className="space-y-2.5">
            <div className="flex items-center justify-between rounded-lg bg-primary/10 px-3 py-2 text-sm"><span className="font-medium text-primary">Semester {c.semester}</span><Badge tone="primary">Current</Badge></div>
            {c.history.map((h, i) => <div key={i} className="flex items-center justify-between rounded-lg bg-sunken px-3 py-2 text-sm"><span className="text-ink">Semester {h.semester} <span className="text-soft">· {h.year}</span></span><span className="text-xs text-soft">{h.note}</span></div>)}
            {c.history.length === 0 && <p className="text-sm text-soft">This is the first semester for this batch.</p>}
          </div>
          <p className="mt-3 text-xs text-soft">Promoting a batch never changes old attendance records.</p>
        </Card>
      </div>

      <div className="mt-6">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-ink">Students ({all.length})</h2>
          <div className="flex flex-wrap gap-2">
            <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-soft" /><Input className="w-56 pl-9" placeholder="Search name or roll number" value={q} onChange={(e) => setQ(e.target.value)} /></div>
            <Button variant="outline" icon={FileUp} onClick={() => setModal("csv")}>Import CSV</Button>
            <Button icon={UserPlus} onClick={() => setModal("student")}>Add student</Button>
          </div>
        </div>
        <StudentTable rows={shown} onEdit={(s) => { setEdit(s); setModal("student"); }} onToggle={toggle} />
        <div className="mt-3"><Link href="/admin/attendance" className="text-sm font-medium text-primary hover:underline">Open attendance records</Link></div>
      </div>

      {modal === "student" && <StudentFormModal key={edit?.id || "new"} open onClose={() => { setModal(null); setEdit(null); }} classId={id} student={edit} />}
      {modal === "csv" && <CsvImportModal open onClose={() => setModal(null)} classId={id} />}
      {modal === "edit" && <ClassFormModal open onClose={() => setModal(null)} cls={c} />}
      {modal === "assign" && <AssignTeacherModal open onClose={() => setModal(null)} cls={c} />}
      <ConfirmDialog open={modal === "promote"} onClose={() => setModal(null)} title={`Promote to semester ${c.semester + 1}?`} message={`${className(c)} becomes ${c.program}-${c.semester + 1}-${c.section}. The ${st.sessions} sessions saved so far stay in the records.`} confirmText="Promote batch" onConfirm={async () => { const r = await promoteClass(id); if (!r.ok) return; setModal(null); toast("Batch promoted", "success"); }} />
      <ConfirmDialog open={modal === "archive"} onClose={() => setModal(null)} danger={!c.archived} title={c.archived ? "Restore this class?" : "Archive this class?"} message={c.archived ? "It will appear in the active class list again." : "It is hidden from the active list. Its attendance history is kept."} confirmText={c.archived ? "Restore" : "Archive"} onConfirm={async () => { const r = await archiveClass(id, !c.archived); if (!r.ok) return; setModal(null); toast(c.archived ? "Class restored" : "Class archived", "info"); }} />
    </>
  );
}
