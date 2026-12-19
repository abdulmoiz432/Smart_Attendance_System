"use client";
import { cn, initials } from "@/lib/utils";

const TONES = {
  neutral: "bg-sunken text-soft", primary: "bg-primary/10 text-primary", ok: "bg-ok/10 text-ok",
  bad: "bg-bad/10 text-bad", warn: "bg-warn/15 text-warn", accent: "bg-accent/10 text-accent",
};
export const Badge = ({ tone = "neutral", className, children }) => (
  <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium", TONES[tone], className)}>{children}</span>
);

export function Avatar({ name, src, size = 36, className }) {
  return src ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={src} alt={name} style={{ width: size, height: size }} className={cn("shrink-0 rounded-full object-cover", className)} />
  ) : (
    <span style={{ width: size, height: size, fontSize: size * 0.38 }} className={cn("inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-primary to-accent font-semibold text-white", className)}>{initials(name)}</span>
  );
}

export const pctTone = (p) => (p >= 85 ? "ok" : p >= 75 ? "warn" : "bad");

export function Progress({ value, className }) {
  const bar = { ok: "bg-ok", warn: "bg-warn", bad: "bg-bad" }[pctTone(value)];
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-sunken", className)}>
      <div className={cn("h-full rounded-full transition-all duration-700", bar)} style={{ width: `${value}%` }} />
    </div>
  );
}

export function Ring({ value, size = 88, stroke = 8, label }) {
  const r = (size - stroke) / 2, c = 2 * Math.PI * r;
  const col = { ok: "rgb(var(--ok))", warn: "rgb(var(--warn))", bad: "rgb(var(--bad))" }[pctTone(value)];
  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="rgb(var(--sunken))" strokeWidth={stroke} />
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={col} strokeWidth={stroke} strokeLinecap="round" strokeDasharray={c} strokeDashoffset={c - (c * value) / 100} style={{ transition: "stroke-dashoffset .8s" }} />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center"><span className="text-lg font-semibold tabular">{value}%</span>{label && <span className="text-[10px] text-soft">{label}</span>}</div>
    </div>
  );
}

export const Skeleton = ({ className }) => <div className={cn("animate-pulse rounded-lg bg-sunken", className)} />;

export function EmptyState({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-line px-6 py-12 text-center">
      {Icon && <div className="mb-3 rounded-full bg-sunken p-3 text-soft"><Icon className="h-6 w-6" /></div>}
      <p className="font-medium text-ink">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-soft">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export const Card = ({ className, children, ...p }) => <div {...p} className={cn("rounded-xl border border-line bg-surface shadow-card", className)}>{children}</div>;
