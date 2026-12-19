"use client";
import { cn, shortDate } from "@/lib/utils";
import { pctTone } from "@/components/ui/primitives";

const CELL = { P: "bg-ok/12 text-ok", A: "bg-bad/12 text-bad", L: "bg-warn/15 text-warn" };

// Rows: students. Columns: one per saved session. Sticky header and sticky student columns.
export default function AttendanceMatrix({ rows, sessions, onRow }) {
  return (
    <div className="max-h-[70vh] overflow-auto rounded-xl border border-line bg-surface print:max-h-none">
      <table className="w-max min-w-full border-separate border-spacing-0 text-sm">
        <thead>
          <tr>
            {["#", "Roll no.", "Student"].map((h, i) => (
              <th key={h} className={cn("sticky top-0 z-20 border-b border-line bg-sunken px-3 py-2.5 text-left text-xs font-semibold text-soft", i === 0 && "left-0 z-30 w-10", i === 1 && "left-10 z-30 w-24", i === 2 && "left-[8.5rem] z-30 min-w-44 border-r")}>{h}</th>
            ))}
            {sessions.map((s) => <th key={s.id} title={s.title} className="sticky top-0 z-10 border-b border-line bg-sunken px-2 py-2.5 text-center text-xs font-semibold text-soft"><span className="block whitespace-nowrap">{shortDate(s.date)}</span></th>)}
            {["Present", "Absent", "%"].map((h) => <th key={h} className="sticky top-0 z-10 border-b border-l border-line bg-sunken px-3 py-2.5 text-center text-xs font-semibold text-soft first:border-l-0">{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.student.id} onClick={() => onRow?.(r)} className="group cursor-pointer">
              <td className="sticky left-0 z-10 border-b border-line bg-surface px-3 py-2 tabular text-soft group-hover:bg-sunken">{i + 1}</td>
              <td className="sticky left-10 z-10 border-b border-line bg-surface px-3 py-2 tabular text-ink group-hover:bg-sunken">{r.student.roll}</td>
              <td className="sticky left-[8.5rem] z-10 whitespace-nowrap border-b border-r border-line bg-surface px-3 py-2 font-medium text-ink group-hover:bg-sunken">{r.student.name}</td>
              {sessions.map((s) => {
                const v = s.records[r.student.id];
                return <td key={s.id} className="border-b border-line px-1.5 py-1.5 text-center group-hover:bg-sunken/60"><span className={cn("inline-flex h-7 w-7 items-center justify-center rounded-md text-xs font-semibold", CELL[v] || "text-soft/50")}>{v || "-"}</span></td>;
              })}
              <td className="border-b border-line px-3 py-2 text-center tabular group-hover:bg-sunken/60">{r.present}</td>
              <td className="border-b border-l border-line px-3 py-2 text-center tabular group-hover:bg-sunken/60">{r.absent}</td>
              <td className={`border-b border-l border-line px-3 py-2 text-center font-semibold tabular text-${pctTone(r.pct)} group-hover:bg-sunken/60`}>{r.pct}%</td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="p-8 text-center text-sm text-soft">No students match your search</p>}
    </div>
  );
}
