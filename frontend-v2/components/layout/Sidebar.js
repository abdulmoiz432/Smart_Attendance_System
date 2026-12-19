"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "framer-motion";
import { LayoutDashboard, School, UserCheck, ClipboardCheck, BarChart3, ScanFace, X } from "lucide-react";
import { useDb } from "@/lib/store";
import { className, cn } from "@/lib/utils";
import { confirmLeave } from "@/lib/guard";

const ADMIN = [
  { href: "/admin", label: "Dashboard", icon: LayoutDashboard, exact: true },
  { href: "/admin/classes", label: "Classes", icon: School },
  { href: "/admin/teachers", label: "Teachers", icon: UserCheck, badge: true },
  { href: "/admin/attendance", label: "Attendance", icon: ClipboardCheck },
  { href: "/admin/analytics", label: "Analytics", icon: BarChart3 },
];

function NavLink({ href, icon: Icon, label, active, badge, onClick }) {
  return (
    <Link href={href} onClick={(e) => { if (!confirmLeave()) return e.preventDefault(); onClick?.(); }} className={cn("relative flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition", active ? "text-primary" : "text-soft hover:bg-sunken hover:text-ink")}>
      {active && <motion.span layoutId="nav-pill" className="absolute inset-0 rounded-lg bg-primary/10" transition={{ type: "spring", stiffness: 400, damping: 32 }} />}
      <Icon className="relative h-[18px] w-[18px]" />
      <span className="relative flex-1 truncate">{label}</span>
      {badge > 0 && <span className="relative rounded-full bg-warn/20 px-2 text-xs font-semibold text-warn">{badge}</span>}
    </Link>
  );
}

export default function Sidebar({ user, open, onClose }) {
  const path = usePathname();
  const db = useDb();
  const pending = db.users.filter((u) => u.status === "pending").length;
  const mine = user.role === "teacher" ? db.classes.filter((c) => c.teacherId === user.id && !c.archived) : [];

  return (
    <>
      {open && <div className="fixed inset-0 z-40 bg-black/50 lg:hidden" onClick={onClose} />}
      <aside className={cn("no-print fixed inset-y-0 left-0 z-50 flex w-64 flex-col border-r border-line bg-surface transition-transform duration-300 lg:translate-x-0", open ? "translate-x-0" : "-translate-x-full")}>
        <div className="flex h-16 items-center justify-between px-5">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-accent text-white shadow-md"><ScanFace className="h-5 w-5" /></span>
            <div><p className="font-semibold leading-tight text-ink">AttendIQ</p><p className="text-[11px] leading-tight text-soft">Smart attendance</p></div>
          </div>
          <button onClick={onClose} aria-label="Close menu" className="rounded-md p-1.5 text-soft hover:bg-sunken lg:hidden"><X className="h-4 w-4" /></button>
        </div>
        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
          {user.role === "admin" ? ADMIN.map((i) => (
            <NavLink key={i.href} {...i} badge={i.badge ? pending : 0} active={i.exact ? path === i.href : path.startsWith(i.href)} onClick={onClose} />
          )) : (
            <>
              <NavLink href="/teacher" label="Dashboard" icon={LayoutDashboard} active={path === "/teacher"} onClick={onClose} />
              <p className="px-3 pb-1 pt-4 text-[11px] font-semibold uppercase tracking-wider text-soft">My classes</p>
              {mine.map((c) => <NavLink key={c.id} href={`/teacher/classes/${c.id}`} label={className(c)} icon={School} active={path.startsWith(`/teacher/classes/${c.id}`)} onClick={onClose} />)}
              {mine.length === 0 && <p className="px-3 text-xs text-soft">No classes assigned yet</p>}
            </>
          )}
        </nav>
        <p className="border-t border-line px-5 py-3 text-[11px] text-soft">Connected to the AttendIQ server</p>
      </aside>
    </>
  );
}
