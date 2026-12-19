"use client";
import Modal from "@/components/ui/Modal";
import { Ring, Avatar, Badge } from "@/components/ui/primitives";
import { StatusPill } from "./AttendanceToggle";
import { fmtDate } from "@/lib/utils";

export default function StudentDetailModal({ row, sessions, onClose }) {
  if (!row) return null;
  const s = row.student;
  return (
    <Modal open onClose={onClose} title="Student attendance" size="md">
      <div className="flex items-center gap-4">
        <Avatar name={s.name} src={s.photos?.[0]} size={56} />
        <div className="flex-1"><p className="text-lg font-semibold text-ink">{s.name}</p><p className="text-sm text-soft">Roll no. {s.roll}</p>
          <div className="mt-1.5 flex gap-1.5"><Badge tone="ok">{row.present} present</Badge><Badge tone="bad">{row.absent} absent</Badge><Badge>{row.total} sessions</Badge></div></div>
        <Ring value={row.pct} />
      </div>
      <div className="mt-5 max-h-72 overflow-y-auto rounded-xl border border-line">
        {[...sessions].reverse().map((x) => (
          <div key={x.id} className="flex items-center justify-between border-b border-line px-3.5 py-2.5 text-sm last:border-0">
            <span className="text-ink">{fmtDate(x.date)} <span className="text-soft">· {x.title}</span></span><StatusPill v={x.records[s.id]} />
          </div>
        ))}
      </div>
    </Modal>
  );
}
