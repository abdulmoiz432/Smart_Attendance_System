"use client";
import { useMemo, useState } from "react";
import { AlertTriangle, Search, UserX, Copy, Info } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Avatar, Badge } from "@/components/ui/primitives";
import AttendanceToggle from "@/components/attendance/AttendanceToggle";

// Suggestions only: the teacher can change every row before saving.
export default function RecognitionReview({ students, suggestions, records, onChange, unrecognized = 0, duplicates = [], otherSection = [] }) {
  const [q, setQ] = useState("");
  const [only, setOnly] = useState("all");
  const byId = useMemo(() => Object.fromEntries(suggestions.map((s) => [s.studentId, s])), [suggestions]);
  const rows = students.filter((s) => {
    const sg = byId[s.id];
    if (q && !(s.name + s.roll).toLowerCase().includes(q.toLowerCase())) return false;
    if (only === "uncertain") return sg?.uncertain || duplicates.includes(s.id);
    if (only === "absent") return records[s.id] !== "P";
    return true;
  });
  const uncertain = suggestions.filter((s) => s.uncertain).length;

  return (
    <div>
      <div className="mb-3 grid gap-2 sm:grid-cols-3">
        <div className="flex items-center gap-2 rounded-lg bg-warn/10 px-3 py-2 text-sm text-warn"><AlertTriangle className="h-4 w-4" />{uncertain} uncertain match{uncertain === 1 ? "" : "es"}</div>
        <div className="flex items-center gap-2 rounded-lg bg-bad/10 px-3 py-2 text-sm text-bad"><UserX className="h-4 w-4" />{unrecognized} unrecognized face{unrecognized === 1 ? "" : "s"}</div>
        <div className="flex items-center gap-2 rounded-lg bg-primary/10 px-3 py-2 text-sm text-primary"><Copy className="h-4 w-4" />{duplicates.length} possible duplicate{duplicates.length === 1 ? "" : "s"}</div>
      </div>
      {otherSection.length > 0 && (
        <div className="mb-3 rounded-lg border border-line px-3 py-2 text-sm text-soft"><b className="text-ink">Students from other classes were seen:</b> {otherSection.map((o) => `${o.name} (${o.section})`).join(", ")}</div>
      )}
      <div className="mb-3 flex gap-2 rounded-lg bg-surface text-xs text-soft"><Info className="mt-0.5 h-3.5 w-3.5 shrink-0" /><span>These are suggestions, not facts. Check the uncertain rows and fix anything that looks wrong before you save.</span></div>
      <div className="mb-3 flex flex-wrap gap-2">
        <div className="relative min-w-48 flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-soft" /><Input className="pl-9" placeholder="Search name or roll number" value={q} onChange={(e) => setQ(e.target.value)} /></div>
        {[["all", "All"], ["uncertain", "Needs review"], ["absent", "Not present"]].map(([k, l]) => <button key={k} onClick={() => setOnly(k)} className={`rounded-lg px-3 text-sm ${only === k ? "bg-primary/10 font-medium text-primary" : "text-soft hover:bg-sunken"}`}>{l}</button>)}
      </div>
      <div className="max-h-[28rem] overflow-y-auto rounded-xl border border-line">
        {rows.map((s) => {
          const sg = byId[s.id];
          return (
            <div key={s.id} className="flex flex-wrap items-center gap-3 border-b border-line px-3.5 py-2.5 last:border-0">
              <Avatar name={s.name} src={s.photos?.[0]} size={34} />
              <div className="min-w-0 flex-1"><p className="truncate text-sm font-medium text-ink">{s.name}</p><p className="text-xs tabular text-soft">{s.roll}</p></div>
              <div className="flex items-center gap-1.5">
                {sg?.confidence != null && <Badge tone={sg.uncertain ? "warn" : "ok"}>{Math.round(sg.confidence * 100)}% match</Badge>}
                {sg?.confidence == null && records[s.id] !== "P" && <Badge>Not detected</Badge>}
                {duplicates.includes(s.id) && <Badge tone="primary">Possible duplicate</Badge>}
              </div>
              <AttendanceToggle value={records[s.id]} onChange={(v) => onChange(s.id, v)} />
            </div>
          );
        })}
        {rows.length === 0 && <p className="p-8 text-center text-sm text-soft">Nothing to show</p>}
      </div>
    </div>
  );
}
