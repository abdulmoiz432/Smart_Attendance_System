"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";
import RegisterForm from "@/components/auth/RegisterForm";
import StatusScreen from "@/components/auth/StatusScreen";
import { markApprovalSeen, useSession } from "@/lib/services/auth";
import { cn } from "@/lib/utils";

export default function LoginPage() {
  const router = useRouter();
  const { user, loading } = useSession();
  const [tab, setTab] = useState("login");
  const [status, setStatus] = useState(null);

  const go = (u) => router.replace(u.role === "admin" ? "/admin" : "/teacher");
  useEffect(() => { if (!loading && user && !status) go(user); }, [loading, user, status]); // eslint-disable-line

  async function onLogin(res) {
    if (res.ok && res.firstApproval) return setStatus({ type: "approved", user: res.user, commit: res.commit });
    if (res.ok) { await res.commit(); return go(res.user); }
    setStatus({ type: res.reason, user: res.user });
  }

  return (
    <AuthShell>
      <AnimatePresence mode="wait">
        <motion.div key={status ? status.type : tab} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.2 }}>
          {status ? (
            <StatusScreen type={status.type} user={status.user} onBack={() => { setStatus(null); setTab("login"); }} onContinue={async () => { await status.commit(); await markApprovalSeen(); go(status.user); }} />
          ) : (
            <>
              {tab === "login" ? <LoginForm onResult={onLogin} /> : <RegisterForm onDone={(u) => setStatus({ type: "submitted", user: u })} />}
              <p className="mt-6 text-center text-sm text-soft">
                {tab === "login" ? "New teacher?" : "Already approved?"}{" "}
                <button onClick={() => setTab(tab === "login" ? "register" : "login")} className={cn("font-medium text-primary hover:underline")}>{tab === "login" ? "Request access" : "Sign in"}</button>
              </p>
            </>
          )}
        </motion.div>
      </AnimatePresence>
    </AuthShell>
  );
}
