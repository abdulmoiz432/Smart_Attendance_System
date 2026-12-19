"use client";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

const V = {
  primary: "bg-primary text-white hover:brightness-110 shadow-sm",
  soft: "bg-primary/10 text-primary hover:bg-primary/15",
  ghost: "text-soft hover:bg-sunken hover:text-ink",
  outline: "border border-line bg-surface text-ink hover:bg-sunken",
  danger: "bg-bad text-white hover:brightness-110",
  ok: "bg-ok text-white hover:brightness-110",
};
const S = { sm: "h-8 px-3 text-xs", md: "h-10 px-4 text-sm", lg: "h-11 px-5 text-sm" };

export default function Button({ variant = "primary", size = "md", loading, icon: Icon, className, children, ...p }) {
  return (
    <button
      {...p}
      disabled={p.disabled || loading}
      className={cn("inline-flex shrink-0 items-center justify-center gap-2 rounded-lg font-medium transition active:scale-[.98] disabled:pointer-events-none disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/50", V[variant], S[size], className)}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : Icon && <Icon className="h-4 w-4" />}
      {children}
    </button>
  );
}
