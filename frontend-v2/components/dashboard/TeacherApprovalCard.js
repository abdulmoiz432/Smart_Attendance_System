"use client";
import { Check, X } from "lucide-react";
import Button from "@/components/ui/Button";
import { Avatar } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/Toast";
import { approveTeacher, rejectTeacher } from "@/lib/services/admin";
import { timeAgo } from "@/lib/utils";

export default function TeacherApprovalCard({ t }) {
  const toast = useToast();
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-xl border border-line bg-surface p-3.5">
      <Avatar name={t.name} src={t.avatar} size={42} />
      <div className="min-w-0 flex-1">
        <p className="truncate font-medium text-ink">{t.name}</p>
        <p className="truncate text-xs text-soft">{t.designation}, {t.department}</p>
        <p className="truncate text-xs text-soft">{t.email} · requested {timeAgo(t.requestedAt)}</p>
      </div>
      <div className="flex gap-2">
        <Button size="sm" variant="ok" icon={Check} onClick={async () => { const r = await approveTeacher(t.id); if (r.ok) toast("Teacher approved", "success", t.name); }}>Approve</Button>
        <Button size="sm" variant="outline" icon={X} onClick={async () => { const r = await rejectTeacher(t.id); if (r.ok) toast("Request rejected", "info", t.name); }}>Reject</Button>
      </div>
    </div>
  );
}
