"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Bell, CheckCheck, UserPlus, ClipboardCheck, AlertTriangle, School, Pencil, Info } from "lucide-react";
import { useDb } from "@/lib/store";
import { markNotificationsRead } from "@/lib/services/auth";
import { timeAgo } from "@/lib/utils";

const ICON = { request: UserPlus, attendance: ClipboardCheck, alert: AlertTriangle, assign: School, correction: Pencil, system: Info };

export default function NotificationPanel({ userId }) {
  const db = useDb();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  const list = db.notifications.filter((n) => n.to === userId).slice(0, 12);
  const unread = list.filter((n) => !n.read).length;

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen(!open)} aria-label="Notifications" className="relative rounded-lg p-2 text-soft transition hover:bg-sunken hover:text-ink">
        <Bell className="h-[18px] w-[18px]" />
        {unread > 0 && <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-bad px-1 text-[10px] font-semibold text-white">{unread}</span>}
      </button>
      <AnimatePresence>
        {open && (
          <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.97 }} transition={{ duration: 0.15 }} className="absolute right-0 top-11 z-40 w-[min(92vw,22rem)] origin-top-right overflow-hidden rounded-xl border border-line bg-surface shadow-2xl">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <p className="text-sm font-semibold text-ink">Notifications</p>
              <button onClick={() => markNotificationsRead(userId)} className="inline-flex items-center gap-1 text-xs text-primary hover:underline"><CheckCheck className="h-3.5 w-3.5" />Mark all read</button>
            </div>
            <div className="max-h-96 overflow-y-auto">
              {list.length === 0 && <p className="px-4 py-8 text-center text-sm text-soft">You are all caught up</p>}
              {list.map((n) => {
                const I = ICON[n.type] || Info;
                return (
                  <div key={n.id} className={`flex gap-3 border-b border-line px-4 py-3 last:border-0 ${n.read ? "" : "bg-primary/5"}`}>
                    <span className="mt-0.5 rounded-lg bg-sunken p-1.5 text-soft"><I className="h-3.5 w-3.5" /></span>
                    <div><p className="text-sm text-ink">{n.text}</p><p className="mt-0.5 text-xs text-soft">{timeAgo(n.at)}</p></div>
                  </div>
                );
              })}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
