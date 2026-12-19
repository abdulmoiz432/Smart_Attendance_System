"use client";
import { CheckCircle2, UserCheck, UserX, Percent } from "lucide-react";
import { sessionStat } from "@/lib/stats";
import { fmtDate } from "@/lib/utils";
import { Badge } from "@/components/ui/primitives";

const METHOD = { manual: "Manual", "ai-upload": "AI (classroom photos)", "ai-live": "AI (live camera)" };

export default function AttendanceSessionSummary({ session }) {
  const s = sessionStat(session);
  const cell = (Icon, label, v, c) => <div className="rounded-xl bg-sunken p-3 text-center"><Icon className={`mx-auto mb-1 h-4 w-4 ${c}`} /><p className="text-xl font-semibold tabular text-ink">{v}</p><p className="text-xs text-soft">{label}</p></div>;
  return (
    <div>
      <div className="mb-4 flex items-center gap-2 text-ok"><CheckCircle2 className="h-5 w-5" /><span className="font-medium">Attendance saved</span></div>
      <p className="mb-3 text-sm text-soft">{session.title} · {fmtDate(session.date)} <Badge className="ml-1">{METHOD[session.method]}</Badge></p>
      <div className="grid grid-cols-3 gap-2">{cell(UserCheck, "Present", s.present, "text-ok")}{cell(UserX, "Absent", s.absent, "text-bad")}{cell(Percent, "Attendance", `${s.pct}%`, "text-primary")}</div>
    </div>
  );
}
