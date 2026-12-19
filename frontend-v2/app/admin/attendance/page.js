"use client";
import { useEffect, useMemo, useState } from "react";
import { Download, History, Pencil, Search } from "lucide-react";
import PageHeader from "@/components/dashboard/PageHeader";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import ConfirmDialog from "@/components/ui/ConfirmDialog";
import { Field, Input, Select } from "@/components/ui/Input";
import { Badge, Card, EmptyState, Progress, pctTone } from "@/components/ui/primitives";
import { StatusPill } from "@/components/attendance/AttendanceToggle";
import { useToast } from "@/components/ui/Toast";
import { useDb } from "@/lib/store";
import { classSessions, studentStats, sessionStat } from "@/lib/stats";
import { correctAttendance } from "@/lib/services/attendance";
import { useSession } from "@/lib/services/auth";
import { className, downloadCsv, fmtDate, timeAgo } from "@/lib/utils";

export default function AdminAttendance() {
  const db = useDb();
  const toast = useToast();
  const { user } = useSession();
  const classes = db.classes.filter((c) => !c.archived);
  const [classId, setClassId] = useState(classes[0]?.id || "");
  const [date, setDate] = useState("");
  const [sid, setSid] = useState("");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("all");
  const [fix, setFix] = useState(null);
  const [hist, setHist] = useState(false);

  const sessions = classSessions(db, classId);
  useEffect(() => { setDate(sessions[sessions.length - 1]?.date || ""); setSid(""); }, [classId]); // eslint-disable-line
  const onDate = sessions.filter((s) => s.date === date);
  const session = onDate.find((s) => s.id === sid) || onDate[0];
  const totals = useMemo(() => Object.fromEntries(studentStats(db, classId).map((r) => [r.student.id, r])), [db, classId]);
  const rows = (session ? db.students.filter((s) => s.classId === classId && session.records[s.id] !== undefined) : []).filter((s) => (!q || (s.name + s.roll).toLowerCase().includes(q.toLowerCase())) && (status === "all" || (status === "none" ? !session.records[s.id] : session.records[s.id] === status)));
  const audit = db.audit.filter((a) => session && a.sessionId === session.id);

  function exportCsv() {
    const all = studentStats(db, classId);
    downloadCsv(`attendance_${className(db.classes.find((c) => c.id === classId))}_${date}.csv`, [["Roll no", "Student", `Status on ${date}`, "Total classes", "Present", "Absent", "Attendance %"], ...all.map((r) => [r.student.roll, r.student.name, session?.records[r.student.id] || "-", r.total, r.present, r.absent, r.pct])]);
  }

  return (
    <>
      <PageHeader title="Attendance" subtitle="View and correct attendance for any class" actions={<><Button variant="outline" icon={History} onClick={() => setHist(true)}>Audit history</Button><Button variant="outline" icon={Download} onClick={exportCsv} disabled={!classId}>Export CSV</Button></>} />
      <div className="mb-5 flex flex-wrap gap-2.5">
        <Select className="w-48" value={classId} onChange={(e) => setClassId(e.target.value)}>{classes.map((c) => <option key={c.id} value={c.id}>{className(c)}</option>)}</Select>
        <Select className="w-48" value={date} onChange={(e) => { setDate(e.target.value); setSid(""); }}>{[...new Set(sessions.map((s) => s.date))].reverse().map((d) => <option key={d} value={d}>{fmtDate(d)}</option>)}</Select>
        {onDate.length > 1 && <Select className="w-40" value={session?.id} onChange={(e) => setSid(e.target.value)}>{onDate.map((s) => <option key={s.id} value={s.id}>{s.title}</option>)}</Select>}
        <div className="relative min-w-52 flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-soft" /><Input className="pl-9" placeholder="Search name or roll number" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select className="w-36" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">All statuses</option><option value="P">Present</option><option value="L">Late</option><option value="A">Absent</option><option value="none">Not marked</option></Select>
      </div>

      {!session ? <EmptyState title="No attendance saved" text="There is no attendance session for this class and date." /> : (
        <>
          <div className="mb-3 flex flex-wrap items-center gap-2 text-sm text-soft">
            <span className="font-medium text-ink">{session.title}</span> · {fmtDate(session.date)}
            <Badge tone="ok">{sessionStat(session).present} present</Badge><Badge tone="bad">{sessionStat(session).absent} absent</Badge><Badge>{sessionStat(session).pct}%</Badge>
          </div>
          <Card className="overflow-x-auto">
            <table className="w-full min-w-[760px] text-sm">
              <thead className="bg-sunken text-left text-xs font-semibold text-soft"><tr><th className="px-3 py-2.5">#</th><th className="px-3 py-2.5">Roll no.</th><th className="px-3 py-2.5">Student</th><th className="px-3 py-2.5">Status</th><th className="w-40 px-3 py-2.5">Attendance</th><th className="px-3 py-2.5 text-center">Total</th><th className="px-3 py-2.5 text-center">Present</th><th className="px-3 py-2.5 text-center">Absent</th><th className="px-3 py-2.5" /></tr></thead>
              <tbody>
                {rows.map((s, i) => {
                  const t = totals[s.id] || { pct: 0, total: 0, present: 0, absent: 0 };
                  return (
                    <tr key={s.id} className="border-t border-line hover:bg-sunken/60">
                      <td className="px-3 py-2.5 tabular text-soft">{i + 1}</td><td className="px-3 py-2.5 tabular">{s.roll}</td><td className="px-3 py-2.5 font-medium text-ink">{s.name}</td>
                      <td className="px-3 py-2.5"><StatusPill v={session.records[s.id]} /></td>
                      <td className="px-3 py-2.5"><div className="flex items-center gap-2"><Progress value={t.pct} className="flex-1" /><span className={`w-9 text-right text-xs font-semibold text-${pctTone(t.pct)}`}>{t.pct}%</span></div></td>
                      <td className="px-3 py-2.5 text-center tabular">{t.total}</td><td className="px-3 py-2.5 text-center tabular">{t.present}</td><td className="px-3 py-2.5 text-center tabular">{t.absent}</td>
                      <td className="px-3 py-2.5 text-right"><Button variant="ghost" size="sm" icon={Pencil} onClick={() => setFix({ s, to: session.records[s.id] === "A" ? "P" : "A", reason: "" })}>Correct</Button></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {rows.length === 0 && <p className="p-8 text-center text-sm text-soft">No students match these filters</p>}
          </Card>
        </>
      )}

      <ConfirmDialog open={!!fix} onClose={() => setFix(null)} title="Correct attendance" confirmText="Save correction" onConfirm={async () => {
        if (fix.reason.trim().length < 5) return toast("Please give a reason", "error", "At least a few words, so the audit trail makes sense.");
        const r = await correctAttendance({ sessionId: session.id, studentId: fix.s.id, to: fix.to, reason: fix.reason.trim() });
        if (!r.ok) return;
        toast("Attendance corrected", "success", fix.s.name); setFix(null);
      }}>
        {fix && <div className="space-y-4">
          <p className="text-sm text-soft">{fix.s.name} ({fix.s.roll}) is currently <StatusPill v={session.records[fix.s.id]} />. This change is recorded in the audit history.</p>
          <Field label="New status"><Select value={fix.to} onChange={(e) => setFix({ ...fix, to: e.target.value })}><option value="P">Present</option><option value="L">Late</option><option value="A">Absent</option></Select></Field>
          <Field label="Reason"><Input value={fix.reason} onChange={(e) => setFix({ ...fix, reason: e.target.value })} placeholder="e.g. Teacher confirmed student was present" /></Field>
        </div>}
      </ConfirmDialog>
      <Modal open={hist} onClose={() => setHist(false)} title="Audit history" subtitle={session ? `${session.title} · ${fmtDate(session.date)}` : ""} size="md">
        {audit.length === 0 ? <p className="py-6 text-center text-sm text-soft">No corrections for this session.</p> : audit.map((a) => { const s = db.students.find((x) => x.id === a.studentId); return (
          <div key={a.id} className="border-b border-line py-3 text-sm last:border-0"><p className="text-ink"><b>{s?.name}</b>: {a.from} to {a.to}</p><p className="text-soft">{a.reason}</p><p className="text-xs text-soft">{a.by} · {timeAgo(a.at)}</p></div>
        ); })}
      </Modal>
    </>
  );
}
