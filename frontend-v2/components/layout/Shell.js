"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { WifiOff } from "lucide-react";
import Sidebar from "./Sidebar";
import Topbar from "./Topbar";
import Button from "@/components/ui/Button";
import { Skeleton } from "@/components/ui/primitives";
import { useLiveRefresh, useSession } from "@/lib/services/auth";
import { refresh } from "@/lib/store";

export default function Shell({ role, children }) {
  const router = useRouter();
  const { user, loading, offline } = useSession();
  const [menu, setMenu] = useState(false);
  const allowed = user && user.role === role;
  useLiveRefresh(!!allowed);
  useEffect(() => { if (!loading && !offline && !allowed) router.replace("/login"); }, [loading, offline, allowed, router]);

  if (offline) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 p-8 text-center">
        <WifiOff className="h-10 w-10 text-soft" />
        <h1 className="text-xl font-semibold text-ink">Cannot reach the server</h1>
        <p className="max-w-sm text-sm text-soft">Start the backend (uvicorn on port 8000), then try again.</p>
        <Button onClick={() => refresh().catch(() => {})}>Try again</Button>
      </div>
    );
  }
  if (loading || !allowed) {
    return (
      <div className="min-h-screen p-8"><Skeleton className="mb-6 h-10 w-64" /><div className="grid gap-4 sm:grid-cols-3"><Skeleton className="h-28" /><Skeleton className="h-28" /><Skeleton className="h-28" /></div></div>
    );
  }
  return (
    <div className="min-h-screen">
      <Sidebar user={user} open={menu} onClose={() => setMenu(false)} />
      <div className="lg:pl-64">
        <Topbar user={user} onMenu={() => setMenu(true)} />
        <main className="print-wide mx-auto max-w-[1400px] p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
