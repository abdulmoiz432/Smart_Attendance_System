"use client";
import { useState } from "react";
import { Ban, RotateCcw, Search, UserCheck } from "lucide-react";
import PageHeader from "@/components/dashboard/PageHeader";
import TeacherApprovalCard from "@/components/dashboard/TeacherApprovalCard";
import Button from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Avatar, Badge, Card, EmptyState } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/Toast";
import { useDb } from "@/lib/store";
import { reactivateTeacher, suspendTeacher } from "@/lib/services/admin";
import { className, cn } from "@/lib/utils";

const TABS = [["pending", "Requests"], ["approved", "Approved"], ["suspended", "Suspended"], ["rejected", "Rejected"]];
const TONE = { pending: "warn", approved: "ok", suspended: "bad", rejected: "neutral" };

export default function Teachers() {
  const db = useDb();
  const toast = useToast();
  const [tab, setTab] = useState("pending");
  const [q, setQ] = useState("");
  const all = db.users.filter((u) => u.role === "teacher");
  const list = all.filter((t) => t.status === tab && (!q || (t.name + t.email + t.department).toLowerCase().includes(q.toLowerCase())));

  return (
    <>
      <PageHeader title="Teachers" subtitle="Approve registration requests and manage teacher accounts" />
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-1 rounded-xl bg-sunken p-1">
          {TABS.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={cn("rounded-lg px-3.5 py-1.5 text-sm font-medium transition", tab === k ? "bg-surface text-ink shadow-sm" : "text-soft hover:text-ink")}>{l} <span className="ml-1 text-xs text-soft">{all.filter((t) => t.status === k).length}</span></button>)}
        </div>
        <div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-soft" /><Input className="w-64 pl-9" placeholder="Search teachers" value={q} onChange={(e) => setQ(e.target.value)} /></div>
      </div>
      {list.length === 0 ? <EmptyState icon={UserCheck} title="Nothing here" text="No teachers match this view." /> : tab === "pending" ? (
        <div className="grid gap-3 lg:grid-cols-2">{list.map((t) => <TeacherApprovalCard key={t.id} t={t} />)}</div>
      ) : (
        <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {list.map((t) => {
            const mine = db.classes.filter((c) => c.teacherId === t.id && !c.archived);
            return (
              <Card key={t.id} className="p-4">
                <div className="flex items-start gap-3"><Avatar name={t.name} src={t.avatar} size={44} /><div className="min-w-0 flex-1"><p className="truncate font-medium text-ink">{t.name}</p><p className="truncate text-xs text-soft">{t.designation}, {t.department}</p><p className="truncate text-xs text-soft">{t.email}</p></div><Badge tone={TONE[t.status]} className="capitalize">{t.status}</Badge></div>
                <div className="mt-3 flex flex-wrap gap-1.5">{mine.length ? mine.map((c) => <Badge key={c.id} tone="primary">{className(c)}</Badge>) : <span className="text-xs text-soft">No classes assigned</span>}</div>
                <div className="mt-3">
                  {t.status === "approved" && <Button variant="outline" size="sm" icon={Ban} onClick={async () => { const r = await suspendTeacher(t.id); if (r.ok) toast("Teacher suspended", "info", t.name); }}>Suspend</Button>}
                  {["suspended", "rejected"].includes(t.status) && <Button variant="outline" size="sm" icon={RotateCcw} onClick={async () => { const r = await reactivateTeacher(t.id); if (r.ok) toast("Teacher approved", "success", t.name); }}>{t.status === "rejected" ? "Approve instead" : "Reactivate"}</Button>}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </>
  );
}
