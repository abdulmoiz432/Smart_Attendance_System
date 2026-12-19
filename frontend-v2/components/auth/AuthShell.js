"use client";
import { motion } from "framer-motion";
import { ScanFace, ShieldCheck, Sparkles, Users } from "lucide-react";
import ThemeToggle from "@/components/layout/ThemeToggle";

const float = (d) => ({ animate: { y: [0, -8, 0] }, transition: { duration: 6, repeat: Infinity, ease: "easeInOut", delay: d } });

export default function AuthShell({ children }) {
  return (
    <div className="grid min-h-screen lg:grid-cols-[1.05fr_1fr]">
      <div className="mesh relative hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-white/15 ring-1 ring-white/25 backdrop-blur"><ScanFace className="h-6 w-6" /></span>
          <div><p className="text-lg font-semibold leading-tight">AttendIQ</p><p className="text-xs text-white/70">University attendance platform</p></div>
        </div>
        <div className="relative">
          <motion.h1 initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }} className="max-w-md text-4xl font-semibold leading-tight tracking-tight">Attendance that takes seconds, not lecture time.</motion.h1>
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.25, duration: 0.6 }} className="mt-4 max-w-md text-white/75">Mark attendance manually or let AI suggest it from a classroom photo. Review every result, then save with confidence.</motion.p>
          <div className="mt-10 grid max-w-md grid-cols-2 gap-3">
            <motion.div {...float(0)} className="rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur">
              <Users className="mb-2 h-5 w-5 text-white/80" /><p className="text-2xl font-semibold">94%</p><p className="text-xs text-white/70">BS-AI-5-A present today</p>
            </motion.div>
            <motion.div {...float(1.2)} className="mt-6 rounded-2xl bg-white/10 p-4 ring-1 ring-white/20 backdrop-blur">
              <Sparkles className="mb-2 h-5 w-5 text-white/80" /><p className="text-2xl font-semibold">32 / 34</p><p className="text-xs text-white/70">Faces matched, 2 to review</p>
            </motion.div>
          </div>
        </div>
        <p className="flex items-center gap-2 text-xs text-white/60"><ShieldCheck className="h-4 w-4" />Role-based access. Teachers are approved by an administrator.</p>
      </div>
      <div className="relative flex items-center justify-center p-6 sm:p-10">
        <div className="absolute right-4 top-4"><ThemeToggle /></div>
        <div className="w-full max-w-md">{children}</div>
      </div>
    </div>
  );
}
