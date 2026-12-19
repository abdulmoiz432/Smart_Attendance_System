"use client";
import { useMemo, useState } from "react";
import { ChevronLeft, ChevronRight, Plus, Search, School } from "lucide-react";
import PageHeader from "@/components/dashboard/PageHeader";
import ClassCard from "@/components/classes/ClassCard";
import ClassFormModal from "@/components/classes/ClassFormModal";
import Button from "@/components/ui/Button";
import { Input, Select } from "@/components/ui/Input";
import { EmptyState } from "@/components/ui/primitives";
import { useDb } from "@/lib/store";
import { classStat } from "@/lib/stats";
import { className } from "@/lib/utils";
import { PROGRAMS } from "@/lib/seed";

const PER = 6;

export default function Classes() {
  const db = useDb();
  const [q, setQ] = useState("");
  const [f, setF] = useState({ program: "", semester: "", status: "active", sort: "name" });
  const [page, setPage] = useState(1);
  const [create, setCreate] = useState(false);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); setPage(1); };

  const list = useMemo(() => {
    const t = (id) => db.users.find((u) => u.id === id)?.name || "";
    let r = db.classes.filter((c) => (f.status === "all" || (f.status === "archived") === c.archived) && (!f.program || c.program === f.program) && (!f.semester || c.semester === Number(f.semester)) && (!q || (className(c) + t(c.teacherId)).toLowerCase().includes(q.toLowerCase())));
    const key = { name: (c) => className(c), attendance: (c) => -classStat(db, c.id).pct, students: (c) => -classStat(db, c.id).students, semester: (c) => c.semester }[f.sort];
    return r.sort((a, b) => (key(a) > key(b) ? 1 : -1));
  }, [db, q, f]);
  const pages = Math.max(1, Math.ceil(list.length / PER));
  const shown = list.slice((page - 1) * PER, page * PER);

  return (
    <>
      <PageHeader title="Classes" subtitle={`${list.length} classes`} actions={<Button icon={Plus} onClick={() => setCreate(true)}>Add class</Button>} />
      <div className="mb-5 flex flex-wrap gap-2.5">
        <div className="relative min-w-56 flex-1"><Search className="absolute left-3 top-3 h-4 w-4 text-soft" /><Input className="pl-9" placeholder="Search class or teacher" value={q} onChange={(e) => { setQ(e.target.value); setPage(1); }} /></div>
        <Select className="w-36" value={f.program} onChange={set("program")}><option value="">All programs</option>{PROGRAMS.map((p) => <option key={p}>{p}</option>)}</Select>
        <Select className="w-36" value={f.semester} onChange={set("semester")}><option value="">All semesters</option>{[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <option key={n} value={n}>Semester {n}</option>)}</Select>
        <Select className="w-32" value={f.status} onChange={set("status")}><option value="active">Active</option><option value="archived">Archived</option><option value="all">All</option></Select>
        <Select className="w-40" value={f.sort} onChange={set("sort")}><option value="name">Sort: name</option><option value="attendance">Sort: attendance</option><option value="students">Sort: students</option><option value="semester">Sort: semester</option></Select>
      </div>
      {shown.length === 0 ? <EmptyState icon={School} title="No classes found" text="Try clearing the filters or add a new class." action={<Button icon={Plus} onClick={() => setCreate(true)}>Add class</Button>} /> : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{shown.map((c, i) => <ClassCard key={c.id} c={c} href={`/admin/classes/${c.id}`} delay={i * 0.04} />)}</div>
      )}
      {pages > 1 && (
        <div className="mt-6 flex items-center justify-center gap-3">
          <Button variant="outline" size="sm" icon={ChevronLeft} disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</Button>
          <span className="text-sm text-soft">Page {page} of {pages}</span>
          <Button variant="outline" size="sm" disabled={page === pages} onClick={() => setPage(page + 1)}>Next<ChevronRight className="h-4 w-4" /></Button>
        </div>
      )}
      {create && <ClassFormModal open onClose={() => setCreate(false)} />}
    </>
  );
}
