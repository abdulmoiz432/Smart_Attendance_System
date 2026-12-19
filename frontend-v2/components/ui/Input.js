"use client";
import { forwardRef } from "react";
import { cn } from "@/lib/utils";

const base = "w-full rounded-lg border border-line bg-surface px-3 text-sm text-ink placeholder:text-soft/70 transition focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60";

export function Field({ label, error, hint, children, className }) {
  return (
    <label className={cn("block", className)}>
      {label && <span className="mb-1.5 block text-xs font-medium text-soft">{label}</span>}
      {children}
      {error ? <span className="mt-1 block text-xs text-bad">{error}</span> : hint && <span className="mt-1 block text-xs text-soft">{hint}</span>}
    </label>
  );
}
export const Input = forwardRef(function Input({ className, invalid, ...p }, ref) {
  return <input ref={ref} {...p} className={cn(base, "h-10", invalid && "border-bad", className)} />;
});
export const Select = forwardRef(function Select({ className, children, ...p }, ref) {
  return <select ref={ref} {...p} className={cn(base, "h-10 pr-8", className)}>{children}</select>;
});
