"use client";
import { motion } from "framer-motion";
import { Card } from "@/components/ui/primitives";

const T = { primary: "bg-primary/10 text-primary", accent: "bg-accent/10 text-accent", ok: "bg-ok/10 text-ok", warn: "bg-warn/15 text-warn", bad: "bg-bad/10 text-bad" };

export default function StatCard({ icon: Icon, label, value, hint, tone = "primary", delay = 0 }) {
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay, duration: 0.35, ease: "easeOut" }} whileHover={{ y: -2 }}>
      <Card className="p-4">
        <div className="flex items-center justify-between">
          <p className="text-sm text-soft">{label}</p>
          <span className={`rounded-lg p-2 ${T[tone]}`}><Icon className="h-4 w-4" /></span>
        </div>
        <p className="mt-3 text-2xl font-semibold tabular tracking-tight text-ink">{value}</p>
        {hint && <p className="mt-1 text-xs text-soft">{hint}</p>}
      </Card>
    </motion.div>
  );
}
