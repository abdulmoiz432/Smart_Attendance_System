"use client";
import { motion } from "framer-motion";
import { Card, Skeleton } from "@/components/ui/primitives";
import { useThemeColors } from "@/lib/theme";

// children is a function that receives the current theme colours
export default function ChartCard({ title, subtitle, action, height = 260, children, className }) {
  const colors = useThemeColors();
  return (
    <motion.div initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }} className={className}>
      <Card className="h-full p-4 sm:p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div><h3 className="font-semibold text-ink">{title}</h3>{subtitle && <p className="text-xs text-soft">{subtitle}</p>}</div>
          {action}
        </div>
        <div style={{ height }}>{colors ? children(colors) : <Skeleton className="h-full w-full" />}</div>
      </Card>
    </motion.div>
  );
}

export const tooltipStyle = (c) => ({ contentStyle: { background: c.surface, border: `1px solid ${c.line}`, borderRadius: 10, fontSize: 12, color: c.ink }, labelStyle: { color: c.soft } });
