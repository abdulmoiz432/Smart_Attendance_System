"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ClipboardCheck, FileSpreadsheet, ScanFace, Sparkles, Users, ClipboardList, Percent } from "lucide-react";
import PageHeader from "@/components/dashboard/PageHeader";
import StatCard from "@/components/dashboard/StatCard";
import Button from "@/components/ui/Button";
import { Badge, Card, EmptyState } from "@/components/ui/primitives";
import { useDb } from "@/lib/store";
import { useSession } from "@/lib/services/auth";
import { classSessions, classStat, sessionStat } from "@/lib/stats";
import { className, fmtDate } from "@/lib/utils";

export default function TeacherClass() {
  const { id } = useParams();
  const db = useDb();
  const { user } = useSession();
  const c = db.classes.find((x) => x.id === id);
  if (!user) return null;
  if (!c || c.teacherId !== user.id) return <EmptyState title="Class not found" text="This class is not assigned to you." action={<Link href="/teacher"><Button>Back to dashboard</Button></Link>} />;
  const st = classStat(db, id);
  const sessions = classSessions(db, id).reverse();
  const base = `/teacher/classes/${id}`;
  const tile = (href, Icon, title, text, tone) => (
    <Link href={href}><Card className="group h-full p-5 transition hover:-translate-y-0.5 hover:border-primary/50"><span className={`mb-3 inline-flex rounded-xl p-2.5 ${tone}`}><Icon className="h-5 w-5" /></span><p className="font-semibold text-ink">{title}</p><p className="mt-1 text-sm text-soft">{text}</p></Card></Link>
  );

  return (
    <>
      <PageHeader back={{ href: "/teacher", label: "Dashboard" }} title={className(c)} subtitle={`Semester ${c.semester}, Section ${c.section} · ${c.year}`} />
      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard icon={Users} tone="accent" label="Students" value={st.students} />
        <StatCard icon={ClipboardList} label="Sessions held" value={st.sessions} />
        <StatCard icon={Percent} tone="ok" label="Class attendance" value={`${st.pct}%`} />
      </div>
      <div className="mt-5 grid gap-4 md:grid-cols-3">
        {tile(`${base}/mark`, ClipboardCheck, "Mark attendance", "Mark each student present or absent by hand.", "bg-primary/10 text-primary")}
        {tile(`${base}/ai`, Sparkles, "AI attendance", "Use classroom photos or the camera, then review the suggestions.", "bg-accent/10 text-accent")}
        {tile(`${base}/report`, FileSpreadsheet, "Attendance report", "See every student across all sessions and export it.", "bg-ok/10 text-ok")}
      </div>
      <Card className="mt-6 p-4 sm:p-5">
        <h3 className="mb-3 flex items-center gap-2 font-semibold text-ink"><ScanFace className="h-4 w-4 text-soft" />Recent sessions</h3>
        {sessions.slice(0, 8).map((s) => { const x = sessionStat(s); return (
          <div key={s.id} className="flex items-center justify-between border-b border-line py-2.5 text-sm last:border-0">
            <div><p className="font-medium text-ink">{s.title}</p><p className="text-xs text-soft">{fmtDate(s.date)}</p></div>
            <div className="flex items-center gap-2">{s.method !== "manual" && <Badge tone="accent">AI</Badge>}<Badge tone="ok">{x.present} present</Badge><Badge tone="bad">{x.absent} absent</Badge><Badge>{x.pct}%</Badge></div>
          </div>); })}
        {sessions.length === 0 && <p className="py-4 text-sm text-soft">No sessions yet. Take your first attendance above.</p>}
      </Card>
    </>
  );
}
