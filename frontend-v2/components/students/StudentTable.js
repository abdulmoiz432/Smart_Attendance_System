"use client";
import { Pencil, UserMinus, UserPlus } from "lucide-react";
import Button from "@/components/ui/Button";
import { Avatar, Badge, Progress, pctTone } from "@/components/ui/primitives";

export default function StudentTable({ rows, onEdit, onToggle }) {
  return (
    <div className="overflow-x-auto rounded-xl border border-line">
      <table className="w-full min-w-[640px] text-sm">
        <thead className="bg-sunken text-left text-xs font-semibold text-soft"><tr><th className="px-3 py-2.5">#</th><th className="px-3 py-2.5">Student</th><th className="px-3 py-2.5">Roll no.</th><th className="px-3 py-2.5">Photos</th><th className="w-40 px-3 py-2.5">Attendance</th><th className="px-3 py-2.5 text-right">Actions</th></tr></thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.student.id} className="border-t border-line transition hover:bg-sunken/60">
              <td className="px-3 py-2.5 tabular text-soft">{i + 1}</td>
              <td className="px-3 py-2.5"><div className="flex items-center gap-2.5"><Avatar name={r.student.name} src={r.student.photos?.[0]} size={30} /><div><p className="font-medium text-ink">{r.student.name}</p>{!r.student.active && <Badge>Inactive</Badge>}</div></div></td>
              <td className="px-3 py-2.5 tabular text-ink">{r.student.roll}</td>
              <td className="px-3 py-2.5 text-soft">{r.student.photoCount ?? r.student.photos?.length ?? 0}</td>
              <td className="px-3 py-2.5"><div className="flex items-center gap-2"><Progress value={r.pct} className="flex-1" /><span className={`w-9 text-right text-xs font-semibold tabular text-${pctTone(r.pct)}`}>{r.pct}%</span></div></td>
              <td className="px-3 py-2.5"><div className="flex justify-end gap-1.5"><Button variant="ghost" size="sm" icon={Pencil} onClick={() => onEdit(r.student)}>Edit</Button><Button variant="ghost" size="sm" icon={r.student.active ? UserMinus : UserPlus} onClick={() => onToggle(r.student)}>{r.student.active ? "Deactivate" : "Activate"}</Button></div></td>
            </tr>
          ))}
        </tbody>
      </table>
      {rows.length === 0 && <p className="p-8 text-center text-sm text-soft">No students found</p>}
    </div>
  );
}
