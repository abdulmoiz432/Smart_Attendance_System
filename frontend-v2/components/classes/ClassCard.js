"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { Users, ArrowUpRight, ClipboardList } from "lucide-react";
import { Avatar, Badge, Card, Progress, pctTone } from "@/components/ui/primitives";
import { className } from "@/lib/utils";
import { classStat, teacherName } from "@/lib/stats";
import { useDb } from "@/lib/store";

export default function ClassCard({ c, href, delay = 0, showTeacher = true, actions }) {
  const db = useDb();
  const st = classStat(db, c.id);
  const t = db.users.find((u) => u.id === c.teacherId);
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.3 }} whileHover={{ y: -3 }}>
      <Card className="group flex h-full flex-col p-4">
        <div className="flex items-start justify-between">
          <div>
            <Link href={href} className="text-lg font-semibold text-ink hover:text-primary">{className(c)}</Link>
            <p className="text-xs text-soft">Academic year {c.year}</p>
          </div>
          <div className="flex gap-1.5">{c.archived && <Badge>Archived</Badge>}<Badge tone="primary">Sem {c.semester}</Badge><Badge tone="accent">Sec {c.section}</Badge></div>
        </div>
        {showTeacher && (
          <div className="mt-4 flex items-center gap-2.5">
            {t ? <Avatar name={t.name} src={t.avatar} size={28} /> : <span className="h-7 w-7 rounded-full bg-sunken" />}
            <span className="truncate text-sm text-ink">{t ? t.name : "No teacher assigned"}</span>
          </div>
        )}
        <div className="mt-4 flex items-center justify-between text-sm">
          <span className="flex items-center gap-1.5 text-soft"><Users className="h-4 w-4" />{st.students} students</span>
          <span className="flex items-center gap-1.5 text-soft"><ClipboardList className="h-4 w-4" />{st.sessions} sessions</span>
        </div>
        <div className="mt-4">
          <div className="mb-1.5 flex justify-between text-xs"><span className="text-soft">Attendance</span><span className={`font-semibold text-${pctTone(st.pct)}`}>{st.pct}%</span></div>
          <Progress value={st.pct} />
        </div>
        <div className="mt-4 flex flex-1 items-end gap-2">
          {actions || <Link href={href} className="inline-flex items-center gap-1 text-sm font-medium text-primary">View class<ArrowUpRight className="h-4 w-4 transition group-hover:translate-x-0.5 group-hover:-translate-y-0.5" /></Link>}
        </div>
      </Card>
    </motion.div>
  );
}
