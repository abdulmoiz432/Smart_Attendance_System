"use client";
import { Check, X, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

const OPTS = [["P", Check, "Present", "bg-ok text-white"], ["A", X, "Absent", "bg-bad text-white"]];

// Unmarked until the teacher picks Present or Absent. Click the active option again to clear it.
export default function AttendanceToggle({ value, onChange, late = false, disabled }) {
  const opts = late ? [...OPTS, ["L", Clock, "Late", "bg-warn text-white"]] : OPTS;
  return (
    <div className={cn("inline-flex rounded-lg bg-sunken p-0.5", disabled && "pointer-events-none opacity-60")} role="group" aria-label="Attendance">
      {opts.map(([k, Icon, label, on]) => (
        <button key={k} type="button" aria-pressed={value === k} onClick={() => onChange(value === k ? undefined : k)} className={cn("flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition active:scale-95", value === k ? on : "text-soft hover:text-ink")}>
          <Icon className="h-3.5 w-3.5" /><span className="hidden sm:inline">{label}</span>
        </button>
      ))}
    </div>
  );
}

export function StatusPill({ v }) {
  const map = { P: ["Present", "bg-ok/10 text-ok"], L: ["Late", "bg-warn/15 text-warn"], A: ["Absent", "bg-bad/10 text-bad"] };
  const [label, cls] = map[v] || ["Not marked", "bg-sunken text-soft"];
  return <span className={`inline-flex rounded-md px-2 py-0.5 text-xs font-medium ${cls}`}>{label}</span>;
}
