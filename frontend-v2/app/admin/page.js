"use client";
import Link from "next/link";
import { useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { UserCheck, Clock, Users, School, Percent, GraduationCap, Plus, UserPlus, BarChart3 } from "lucide-react";
import PageHeader from "@/components/dashboard/PageHeader";
import StatCard from "@/components/dashboard/StatCard";
import ChartCard, { tooltipStyle } from "@/components/dashboard/ChartCard";
import TeacherApprovalCard from "@/components/dashboard/TeacherApprovalCard";
import ClassFormModal from "@/components/classes/ClassFormModal";
import Button from "@/components/ui/Button";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { useDb } from "@/lib/store";
import { classStat, overallPct, series, sessionStat } from "@/lib/stats";
import { className, fmtDate, timeAgo } from "@/lib/utils";

export default function AdminDashboard() {
  const db = useDb();
  const [create, setCreate] = useState(false);
  const teachers = db.users.filter((u) => u.role === "teacher");
  const pending = teachers.filter((t) => t.status === "pending");
  const active = db.classes.filter((c) => !c.archived);
  const recent = [...db.sessions].sort((a, b) => b.savedAt - a.savedAt).slice(0, 6);
  const daily = series(db, { group: "day" }).slice(-14);
  const weekly = series(db, { group: "week" });
  const byClass = active.map((c) => ({ name: className(c), pct: classStat(db, c.id).pct }));

  return (
    <>
      <PageHeader title="Overview" subtitle="Attendance across the whole university" actions={<>
        <Button variant="outline" icon={UserPlus} onClick={() => (window.location.href = "/admin/teachers")}>Review requests</Button>
        <Button icon={Plus} onClick={() => setCreate(true)}>New class</Button>
      </>} />
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard delay={0} icon={GraduationCap} label="Total teachers" value={teachers.length} />
        <StatCard delay={0.04} icon={UserCheck} tone="ok" label="Approved" value={teachers.filter((t) => t.status === "approved").length} />
        <StatCard delay={0.08} icon={Clock} tone="warn" label="Pending requests" value={pending.length} />
        <StatCard delay={0.12} icon={Users} tone="accent" label="Students" value={db.students.filter((s) => s.active).length} />
        <StatCard delay={0.16} icon={School} label="Classes" value={active.length} />
        <StatCard delay={0.2} icon={Percent} tone="ok" label="Overall attendance" value={`${overallPct(db)}%`} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Attendance overview" subtitle="Average attendance per day, last 14 sessions">
          {(c) => (
            <ResponsiveContainer><AreaChart data={daily} margin={{ left: -20, right: 8 }}>
              <defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={c.primary} stopOpacity={0.35} /><stop offset="100%" stopColor={c.primary} stopOpacity={0} /></linearGradient></defs>
              <CartesianGrid stroke={c.line} vertical={false} /><XAxis dataKey="label" stroke={c.soft} fontSize={11} tickLine={false} axisLine={false} /><YAxis domain={[50, 100]} stroke={c.soft} fontSize={11} tickLine={false} axisLine={false} unit="%" />
              <Tooltip {...tooltipStyle(c)} formatter={(v) => [`${v}%`, "Attendance"]} /><Area dataKey="pct" stroke={c.primary} strokeWidth={2.5} fill="url(#g1)" animationDuration={900} />
            </AreaChart></ResponsiveContainer>
          )}
        </ChartCard>
        <Card className="p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between"><h3 className="font-semibold text-ink">Pending requests</h3><Badge tone="warn">{pending.length}</Badge></div>
          <div className="space-y-2.5">
            {pending.slice(0, 3).map((t) => <TeacherApprovalCard key={t.id} t={t} />)}
            {pending.length === 0 && <EmptyState icon={UserCheck} title="No pending requests" text="New teacher requests will show up here." />}
          </div>
          {pending.length > 3 && <Link href="/admin/teachers" className="mt-3 inline-block text-sm font-medium text-primary">See all {pending.length}</Link>}
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <ChartCard title="Class-wise attendance" subtitle="Average per class">
          {(c) => (
            <ResponsiveContainer><BarChart data={byClass} margin={{ left: -20, right: 8 }}>
              <CartesianGrid stroke={c.line} vertical={false} /><XAxis dataKey="name" stroke={c.soft} fontSize={10} tickLine={false} axisLine={false} /><YAxis domain={[0, 100]} stroke={c.soft} fontSize={11} tickLine={false} axisLine={false} unit="%" />
              <Tooltip {...tooltipStyle(c)} cursor={{ fill: c.line, opacity: 0.4 }} formatter={(v) => [`${v}%`, "Attendance"]} /><Bar dataKey="pct" fill={c.accent} radius={[6, 6, 0, 0]} animationDuration={900} />
            </BarChart></ResponsiveContainer>
          )}
        </ChartCard>
        <ChartCard title="Weekly trend" subtitle="All classes combined">
          {(c) => (
            <ResponsiveContainer><LineChart data={weekly} margin={{ left: -20, right: 8 }}>
              <CartesianGrid stroke={c.line} vertical={false} /><XAxis dataKey="label" stroke={c.soft} fontSize={11} tickLine={false} axisLine={false} /><YAxis domain={[50, 100]} stroke={c.soft} fontSize={11} tickLine={false} axisLine={false} unit="%" />
              <Tooltip {...tooltipStyle(c)} formatter={(v) => [`${v}%`, "Attendance"]} /><Line dataKey="pct" stroke={c.ok} strokeWidth={2.5} dot={{ r: 3, fill: c.ok }} animationDuration={900} />
            </LineChart></ResponsiveContainer>
          )}
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card className="p-4 sm:p-5">
          <h3 className="mb-3 font-semibold text-ink">Recent attendance sessions</h3>
          {recent.map((s) => {
            const c = db.classes.find((x) => x.id === s.classId), st = sessionStat(s);
            return (
              <div key={s.id} className="flex items-center justify-between border-b border-line py-2.5 text-sm last:border-0">
                <div><p className="font-medium text-ink">{className(c)} <span className="font-normal text-soft">· {s.title}</span></p><p className="text-xs text-soft">{fmtDate(s.date)}</p></div>
                <Badge tone={st.pct >= 85 ? "ok" : st.pct >= 75 ? "warn" : "bad"}>{st.present}/{st.total} · {st.pct}%</Badge>
              </div>
            );
          })}
        </Card>
        <div className="space-y-5">
          <Card className="p-4 sm:p-5">
            <h3 className="mb-3 font-semibold text-ink">Recently created classes</h3>
            <div className="space-y-2">{[...db.classes].sort((a, b) => b.createdAt - a.createdAt).slice(0, 3).map((c) => (
              <Link key={c.id} href={`/admin/classes/${c.id}`} className="flex items-center justify-between rounded-lg px-3 py-2 text-sm hover:bg-sunken"><span className="font-medium text-ink">{className(c)}</span><span className="text-xs text-soft">{timeAgo(c.createdAt)}</span></Link>
            ))}</div>
          </Card>
          <Card className="p-4 sm:p-5">
            <h3 className="mb-3 font-semibold text-ink">Recent activity</h3>
            <div className="space-y-2.5">{db.activity.slice(0, 5).map((a) => <div key={a.id} className="flex items-start gap-2.5 text-sm"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary" /><div><p className="text-ink">{a.text}</p><p className="text-xs text-soft">{timeAgo(a.at)}</p></div></div>)}</div>
          </Card>
        </div>
      </div>
      {create && <ClassFormModal open onClose={() => setCreate(false)} />}
    </>
  );
}
