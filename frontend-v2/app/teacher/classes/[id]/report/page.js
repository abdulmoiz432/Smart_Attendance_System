"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Download, Printer, Search } from "lucide-react";
import PageHeader from "@/components/dashboard/PageHeader";
import AttendanceMatrix from "@/components/attendance/AttendanceMatrix";
import StudentDetailModal from "@/components/attendance/StudentDetailModal";
import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/primitives";
import { useDb } from "@/lib/store";
import { useSession } from "@/lib/services/auth";
import { classSessions, studentStats } from "@/lib/stats";
import { className, downloadCsv, iso, shortDate } from "@/lib/utils";

export default function Report() {
  const { id } = useParams();
  const db = useDb();
  const { user } = useSession();
  const [q, setQ] = useState("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState(iso());
  const [quick, setQuick] = useState("all");
  const [row, setRow] = useState(null);
  const c = db.classes.find((x) => x.id === id);
  const all = c ? classSessions(db, id) : [];

  const sessions = useMemo(() => {
    const cut = quick === "week" ? iso(new Date(Date.now() - 7 * 864e5)) : quick === "month" ? iso(new Date(Date.now() - 30 * 864e5)) : from;
    return all.filter((s) => (!cut || s.date >= cut) && (!to || s.date <= to));
  }, [all, quick, from, to]);
  const rows = useMemo(() => (c ? studentStats(db, id, sessions) : []).filter((r) => !q || (r.student.name + r.student.roll).toLowerCase().includes(q.toLowerCase())), [db, id, c, sessions, q]);

  if (!user) return null;
  if (!c || c.teacherId !== user.id) return <EmptyState title="Class not found" action={<Link href="/teacher"><Button>Back to dashboard</Button></Link>} />;

  const exportCsv = () => downloadCsv(`report_${className(c)}.csv`, [["#", "Roll no", "Student", ...sessions.map((s) => s.date), "Present", "Absent", "%"], ...rows.map((r, i) => [i + 1, r.student.roll, r.student.name, ...sessions.map((s) => s.records[r.student.id] || "-"), r.present, r.absent, r.pct])]);

  return (
    <>
      <PageHeader back={{ href: `/teacher/classes/${id}`, label: className(c) }} title="Attendance report" subtitle={`${className(c)} · ${sessions.length} sessions · P present, A absent, L late`} actions={<><Button variant="outline" icon={Printer} onClick={() => window.print()}>Print</Button><Button icon={Download} onClick={exportCsv}>Export CSV</Button></>} />
      <div className="no-print mb-4 flex flex-wrap gap-2.5">
        <div className="relative min-w-52 flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-soft" /><Input className="pl-9" placeholder="Search student or roll number" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        <Select className="w-40" value={quick} onChange={(e) => setQuick(e.target.value)}><option value="all">Whole semester</option><option value="week">Last 7 days</option><option value="month">Last 30 days</option></Select>
        {quick === "all" && <><Input type="date" className="w-40" value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From" /><Input type="date" className="w-40" value={to} onChange={(e) => setTo(e.target.value)} aria-label="To" /></>}
      </div>
      {sessions.length === 0 ? <EmptyState title="No sessions in this range" text="Change the dates or take attendance first." /> : <AttendanceMatrix rows={rows} sessions={sessions} onRow={setRow} />}
      <p className="no-print mt-2 text-xs text-soft">Click a student to see their full history.{sessions.length > 0 && ` Showing ${shortDate(sessions[0].date)} to ${shortDate(sessions[sessions.length - 1].date)}.`}</p>
      <StudentDetailModal row={row} sessions={all} onClose={() => setRow(null)} />
    </>
  );
}
