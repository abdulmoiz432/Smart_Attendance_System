"use client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Menu, LogOut, UserCog } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
import NotificationPanel from "./NotificationPanel";
import ProfileModal from "./ProfileModal";
import { Avatar } from "@/components/ui/primitives";
import { logout } from "@/lib/services/auth";
import { confirmLeave } from "@/lib/guard";

export default function Topbar({ user, onMenu }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [profile, setProfile] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const h = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", h);
    return () => document.removeEventListener("mousedown", h);
  }, []);
  const out = () => { if (!confirmLeave()) return; logout(); router.replace("/login"); };

  return (
    <header className="glass-bar no-print sticky top-0 z-30 flex h-16 items-center gap-2 border-b border-line px-4 sm:px-6">
      <button onClick={onMenu} aria-label="Open menu" className="rounded-lg p-2 text-soft hover:bg-sunken lg:hidden"><Menu className="h-5 w-5" /></button>
      <div className="flex-1" />
      <ThemeToggle />
      <NotificationPanel userId={user.id} />
      <div className="relative ml-1" ref={ref}>
        <button onClick={() => setOpen(!open)} className="flex items-center gap-2.5 rounded-lg p-1 pr-2 transition hover:bg-sunken">
          <Avatar name={user.name} src={user.avatar} size={32} />
          <span className="hidden text-left sm:block"><span className="block text-sm font-medium leading-tight text-ink">{user.name}</span><span className="block text-xs capitalize text-soft">{user.role}</span></span>
        </button>
        <AnimatePresence>
          {open && (
            <motion.div initial={{ opacity: 0, y: -8, scale: 0.97 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8, scale: 0.97 }} transition={{ duration: 0.15 }} className="absolute right-0 top-12 z-40 w-56 origin-top-right rounded-xl border border-line bg-surface p-1.5 shadow-2xl">
              <button onClick={() => { setOpen(false); setProfile(true); }} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-ink hover:bg-sunken"><UserCog className="h-4 w-4 text-soft" />Profile settings</button>
              <button onClick={out} className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-sm text-bad hover:bg-bad/10"><LogOut className="h-4 w-4" />Log out</button>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      {profile && <ProfileModal user={user} open onClose={() => setProfile(false)} />}
    </header>
  );
}
