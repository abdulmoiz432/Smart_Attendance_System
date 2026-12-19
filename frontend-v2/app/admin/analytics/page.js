"use client";
import { useMemo, useState } from "react";
import { Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, Legend, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import PageHeader from "@/components/dashboard/PageHeader";
import ChartCard, { tooltipStyle } from "@/components/dashboard/ChartCard";
import StatCard from "@/components/dashboard/StatCard";
import { Select, Input } from "@/components/ui/Input";
import { Badge, Card, Progress } from "@/components/ui/primitives";
import { AlertTriangle, Percent, TrendingDown, Users } from "lucide-react";
import { useDb } from "@/lib/store";
import { allStudentStats, classStat, distribution, series, sessionStat } from "@/lib/stats";
import { className } from "@/lib/utils";

export default function Analytics() {
  const db = useDb();
  const [f, setF] = useState({ classId: "", semester: "", teacherId: "", year: "", from: "", to: "", group: "week" });
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });
  const teachers = db.users.filter((u) => u.role === "teacher" && u.status === "approved");
  const years = [...new Set(db.classes.map((c) => c.year))];

  const classes = db.classes.filter((c) => (!f.classId || c.id === f.classId) && (!f.semester || c.semester === Number(f.semester)) && (!f.teacherId || c.teacherId === f.teacherId) && (!f.year || c.year === f.year));
  const ids = classes.map((c) => c.id);
  const range = { from: f.from, to: f.to };

  const d = useMemo(() => {
    const sess = db.sessions.filter((s) => ids.includes(s.classId) && (!f.from || s.date >= f.from) && (!f.to || s.date <= f.to));
    let present = 0, total = 0;
    sess.forEach((s) => { const x = sessionStat(s); present += x.present; total += x.total; });
    const rows = allStudentStats(db, ids, range);
    const byClass = classes.map((c) => ({ name: className(c), pct: classStat(db, c.id).pct }));
    const byTeacher = teachers.map((t) => { let p = 0, n = 0; db.sessions.filter((s) => ids.includes(s.classId) && db.classes.find((c) => c.id === s.classId)?.teacherId === t.id).forEach((s) => { const x = sessionStat(s); p += x.present; n += x.total; }); return { name: t.name.replace(/^(Dr|Mr|Ms)\.?\s/, ""), pct: n ? Math.round((p / n) * 100) : null }; }).filter((x) => x.pct !== null);
    return { sess, present, total, rows, byClass, byTeacher, trend: series(db, { classIds: ids, ...range, group: f.group }), dist: distribution(rows), daily: series(db, { classIds: ids, ...range, group: "day" }) };
  }, [db, f]); // eslint-disable-line
  const pct = d.total ? Math.round((d.present / d.total) * 100) : 0;
  const low = d.rows.filter((r) => r.total && r.pct < 75).sort((a, b) => a.pct - b.pct).slice(0, 8);
  const freq = [...d.rows].sort((a, b) => b.absent - a.absent).slice(0, 6);
  const cn = (id) => className(db.classes.find((c) => c.id === id));

  return (
    <>
      <PageHeader title="Analytics" subtitle="Trends, comparisons and students who need attention" />
      <Card className="mb-5 grid gap-2.5 p-3.5 sm:grid-cols-3 xl:grid-cols-7">
        <Select value={f.classId} onChange={set("classId")}><option value="">All classes</option>{db.classes.map((c) => <option key={c.id} value={c.id}>{className(c)}</option>)}</Select>
        <Select value={f.semester} onChange={set("semester")}><option value="">All semesters</option>{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>Semester {n}</option>)}</Select>
        <Select value={f.teacherId} onChange={set("teacherId")}><option value="">All teachers</option>{teachers.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>
        <Select value={f.year} onChange={set("year")}><option value="">All years</option>{years.map((y) => <option key={y}>{y}</option>)}</Select>
        <Input type="date" value={f.from} onChange={set("from")} aria-label="From date" /><Input type="date" value={f.to} onChange={set("to")} aria-label="To date" />
        <Select value={f.group} onChange={set("group")}><option value="day">Daily</option><option value="week">Weekly</option><option value="month">Monthly</option></Select>
      </Card>

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard icon={Percent} tone="ok" label="Overall attendance" value={`${pct}%`} hint={`${d.sess.length} sessions`} />
        <StatCard icon={Users} tone="accent" label="Students tracked" value={d.rows.length} />
        <StatCard icon={TrendingDown} tone="warn" label="Below 75%" value={d.rows.filter((r) => r.total && r.pct < 75).length} hint="Low attendance" />
        <StatCard icon={AlertTriangle} tone="bad" label="Below 60%" value={d.rows.filter((r) => r.total && r.pct < 60).length} hint="At risk" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <ChartCard className="lg:col-span-2" title="Attendance trend" subtitle={`Grouped ${f.group === "day" ? "daily" : f.group === "week" ? "weekly" : "monthly"}`}>
          {(c) => <ResponsiveContainer><AreaChart data={d.trend} margin={{ left: -20, right: 8 }}>
            <defs><linearGradient id="g3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={c.primary} stopOpacity={0.35} /><stop offset="100%" stopColor={c.primary} stopOpacity={0} /></linearGradient></defs>
            <CartesianGrid stroke={c.line} vertical={false} /><XAxis dataKey="label" stroke={c.soft} fontSize={11} tickLine={false} axisLine={false} /><YAxis domain={[40, 100]} stroke={c.soft} fontSize={11} tickLine={false} axisLine={false} unit="%" />
            <Tooltip {...tooltipStyle(c)} formatter={(v) => [`${v}%`, "Attendance"]} /><Area dataKey="pct" stroke={c.primary} strokeWidth={2.5} fill="url(#g3)" animationDuration={900} />
          </AreaChart></ResponsiveContainer>}
        </ChartCard>
        <ChartCard title="Present vs absent" subtitle="Share of all marked records">
          {(c) => <ResponsiveContainer><PieChart>
            <Pie data={[{ name: "Present", value: d.present }, { name: "Absent", value: d.total - d.present }]} dataKey="value" innerRadius={60} outerRadius={88} paddingAngle={3} stroke="none" animationDuration={900}><Cell fill={c.ok} /><Cell fill={c.bad} /></Pie>
            <Tooltip {...tooltipStyle(c)} /><Legend iconType="circle" wrapperStyle={{ fontSize: 12, color: c.soft }} />
          </PieChart></ResponsiveContainer>}
        </ChartCard>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <ChartCard title="Class-wise attendance">{(c) => <ResponsiveContainer><BarChart data={d.byClass} margin={{ left: -20, right: 8 }}><CartesianGrid stroke={c.line} vertical={false} /><XAxis dataKey="name" stroke={c.soft} fontSize={10} tickLine={false} axisLine={false} /><YAxis domain={[0, 100]} stroke={c.soft} fontSize={11} tickLine={false} axisLine={false} /><Tooltip {...tooltipStyle(c)} cursor={{ fill: c.line, opacity: 0.4 }} formatter={(v) => [`${v}%`, "Attendance"]} /><Bar dataKey="pct" fill={c.accent} radius={[6, 6, 0, 0]} /></BarChart></ResponsiveContainer>}</ChartCard>
        <ChartCard title="Teacher comparison">{(c) => <ResponsiveContainer><BarChart data={d.byTeacher} layout="vertical" margin={{ left: 10, right: 8 }}><CartesianGrid stroke={c.line} horizontal={false} /><XAxis type="number" domain={[0, 100]} stroke={c.soft} fontSize={11} tickLine={false} axisLine={false} /><YAxis type="category" dataKey="name" stroke={c.soft} fontSize={11} width={90} tickLine={false} axisLine={false} /><Tooltip {...tooltipStyle(c)} cursor={{ fill: c.line, opacity: 0.4 }} formatter={(v) => [`${v}%`, "Attendance"]} /><Bar dataKey="pct" fill={c.primary} radius={[0, 6, 6, 0]} /></BarChart></ResponsiveContainer>}</ChartCard>
        <ChartCard title="Attendance distribution" subtitle="Students per attendance band">{(c) => <ResponsiveContainer><BarChart data={d.dist} margin={{ left: -20, right: 8 }}><CartesianGrid stroke={c.line} vertical={false} /><XAxis dataKey="name" stroke={c.soft} fontSize={11} tickLine={false} axisLine={false} /><YAxis stroke={c.soft} fontSize={11} tickLine={false} axisLine={false} allowDecimals={false} /><Tooltip {...tooltipStyle(c)} cursor={{ fill: c.line, opacity: 0.4 }} formatter={(v) => [v, "Students"]} /><Bar dataKey="value" radius={[6, 6, 0, 0]}>{d.dist.map((x, i) => <Cell key={i} fill={[c.bad, c.warn, c.primary, c.ok][i]} />)}</Bar></BarChart></ResponsiveContainer>}</ChartCard>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card className="p-4 sm:p-5"><h3 className="mb-3 font-semibold text-ink">Low-attendance students (below 75%)</h3>
          {low.length === 0 && <p className="py-6 text-center text-sm text-soft">Nobody is below 75% for these filters.</p>}
          {low.map((r) => <div key={r.student.id} className="flex items-center gap-3 border-b border-line py-2.5 last:border-0"><div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-ink">{r.student.name}</p><p className="text-xs text-soft">{r.student.roll} · {cn(r.classId)}</p></div><div className="w-28"><Progress value={r.pct} /></div><Badge tone={r.pct < 60 ? "bad" : "warn"}>{r.pct}%</Badge></div>)}
        </Card>
        <Card className="p-4 sm:p-5"><h3 className="mb-3 font-semibold text-ink">Frequently absent</h3>
          {freq.map((r) => <div key={r.student.id} className="flex items-center justify-between border-b border-line py-2.5 text-sm last:border-0"><div><p className="font-medium text-ink">{r.student.name}</p><p className="text-xs text-soft">{r.student.roll} · {cn(r.classId)}</p></div><span className="text-bad"><b>{r.absent}</b> absences</span></div>)}
        </Card>
      </div>
    </>
  );
}
