"use client";
import { useState } from "react";
import Link from "next/link";
import { ClipboardCheck, ClipboardList, Percent, School, Search, Users, Sparkles } from "lucide-react";
import PageHeader from "@/components/dashboard/PageHeader";
import StatCard from "@/components/dashboard/StatCard";
import ClassCard from "@/components/classes/ClassCard";
import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { Avatar, Badge, Card, EmptyState } from "@/components/ui/primitives";
import { useDb } from "@/lib/store";
import { useSession } from "@/lib/services/auth";
import { classStat, overallPct, sessionStat } from "@/lib/stats";
import { className, fmtDate, iso, timeAgo } from "@/lib/utils";

export default function TeacherDashboard() {
  const db = useDb();
  const { user } = useSession();
  const [q, setQ] = useState("");
  const [sem, setSem] = useState("");
  if (!user) return null;
  const mine = db.classes.filter((c) => c.teacherId === user.id && !c.archived);
  const ids = mine.map((c) => c.id);
  const shown = mine.filter((c) => (!q || className(c).toLowerCase().includes(q.toLowerCase())) && (!sem || c.semester === Number(sem)));
  const today = db.sessions.filter((s) => ids.includes(s.classId) && s.date === iso()).length;
  const recent = db.sessions.filter((s) => ids.includes(s.classId)).sort((a, b) => b.savedAt - a.savedAt).slice(0, 6);
  const hour = new Date().getHours();

  return (
    <>
      <PageHeader title={`${hour < 12 ? "Good morning" : hour < 18 ? "Good afternoon" : "Good evening"}, ${user.name.split(" ").slice(0, 2).join(" ")}`} subtitle="Here is how your classes are doing" />
      <div className="grid gap-4 xl:grid-cols-[18rem_1fr]">
        <Card className="flex items-center gap-4 p-4 xl:flex-col xl:items-start">
          <Avatar name={user.name} src={user.avatar} size={64} />
          <div><p className="font-semibold text-ink">{user.name}</p><p className="text-sm text-soft">{user.designation}</p><p className="text-sm text-soft">{user.department}</p><p className="mt-1 text-xs text-soft">{user.email}</p></div>
        </Card>
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <StatCard icon={School} label="Assigned classes" value={mine.length} />
          <StatCard icon={Users} tone="accent" label="Total students" value={mine.reduce((n, c) => n + classStat(db, c.id).students, 0)} />
          <StatCard icon={ClipboardList} tone="warn" label="Sessions today" value={today} />
          <StatCard icon={Percent} tone="ok" label="Overall attendance" value={`${overallPct(db, ids)}%`} />
        </div>
      </div>

      <div className="mb-3 mt-8 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-ink">Your classes</h2>
        <div className="flex gap-2">
          <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-soft" /><Input className="w-52 pl-9" placeholder="Search classes" value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Select className="w-36" value={sem} onChange={(e) => setSem(e.target.value)}><option value="">All semesters</option>{[...new Set(mine.map((c) => c.semester))].sort().map((n) => <option key={n} value={n}>Semester {n}</option>)}</Select>
        </div>
      </div>
      {shown.length === 0 ? <EmptyState icon={School} title={mine.length ? "No class matches" : "No classes assigned yet"} text={mine.length ? "Try clearing the search." : "An administrator will assign your classes. They show up here right away."} /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {shown.map((c, i) => <ClassCard key={c.id} c={c} showTeacher={false} href={`/teacher/classes/${c.id}`} delay={i * 0.04} actions={<div className="flex w-full gap-2"><Link href={`/teacher/classes/${c.id}`}><Button variant="outline" size="sm">View class</Button></Link><Link href={`/teacher/classes/${c.id}/mark`}><Button size="sm" icon={ClipboardCheck}>Take attendance</Button></Link></div>} />)}
        </div>
      )}

      <Card className="mt-8 p-4 sm:p-5">
        <h3 className="mb-3 font-semibold text-ink">Recent attendance activity</h3>
        {recent.length === 0 && <p className="py-4 text-sm text-soft">No sessions saved yet.</p>}
        {recent.map((s) => { const c = db.classes.find((x) => x.id === s.classId), st = sessionStat(s); return (
          <div key={s.id} className="flex items-center justify-between border-b border-line py-2.5 text-sm last:border-0">
            <div><p className="font-medium text-ink">{className(c)} <span className="font-normal text-soft">· {s.title}</span></p><p className="text-xs text-soft">{fmtDate(s.date)} · saved {timeAgo(s.savedAt)}</p></div>
            <div className="flex items-center gap-2">{s.method !== "manual" && <Badge tone="accent"><Sparkles className="h-3 w-3" />AI</Badge>}<Badge tone={st.pct >= 85 ? "ok" : st.pct >= 75 ? "warn" : "bad"}>{st.present}/{st.total}</Badge></div>
          </div>); })}
      </Card>
    </>
  );
}
