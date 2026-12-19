"use client";
import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { confirmLeave } from "@/lib/guard";

export default function PageHeader({ title, subtitle, actions, back }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {back && <Link href={back.href} onClick={(e) => !confirmLeave() && e.preventDefault()} className="mb-2 inline-flex items-center gap-1 text-sm text-soft hover:text-ink"><ChevronLeft className="h-4 w-4" />{back.label}</Link>}
        <h1 className="text-2xl font-semibold tracking-tight text-ink">{title}</h1>
        {subtitle && <p className="mt-1 text-sm text-soft">{subtitle}</p>}
      </div>
      {actions && <div className="no-print flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}
