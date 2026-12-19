"use client";
import { motion } from "framer-motion";
import { Clock, CheckCircle2, XCircle, Ban, MailCheck, ArrowRight } from "lucide-react";
import Button from "@/components/ui/Button";

const CFG = {
  submitted: { icon: MailCheck, tone: "text-primary bg-primary/10", title: "Application submitted", text: "Your teacher account request is waiting for an administrator to review it. You will be able to log in once it is approved." },
  pending: { icon: Clock, tone: "text-warn bg-warn/15", title: "Pending approval", text: "An administrator has not reviewed your request yet. You cannot open the teacher dashboard until it is approved." },
  approved: { icon: CheckCircle2, tone: "text-ok bg-ok/10", title: "You are approved", text: "An administrator approved your account. Your assigned classes will appear on your dashboard." },
  rejected: { icon: XCircle, tone: "text-bad bg-bad/10", title: "Request rejected", text: "Your registration request was not approved. Contact the administration office if you think this is a mistake." },
  suspended: { icon: Ban, tone: "text-bad bg-bad/10", title: "Account suspended", text: "Your account is suspended, so you cannot sign in right now. Please contact the administrator." },
};
const STEPS = ["Request sent", "Admin review", "Access granted"];

export default function StatusScreen({ type, user, onBack, onContinue }) {
  const c = CFG[type], I = c.icon;
  const step = type === "approved" ? 3 : type === "rejected" || type === "suspended" ? 1 : type === "submitted" ? 1 : 2;
  return (
    <motion.div initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} className="text-center">
      <motion.span initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 260, damping: 16 }} className={`mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl ${c.tone}`}><I className="h-8 w-8" /></motion.span>
      <h1 className="text-2xl font-semibold text-ink">{c.title}</h1>
      {user && <p className="mt-1 text-sm text-soft">{user.name} · {user.email}</p>}
      <p className="mx-auto mt-3 max-w-sm text-sm text-soft">{c.text}</p>
      {["submitted", "pending", "approved"].includes(type) && (
        <div className="mx-auto mt-8 flex max-w-sm items-center">
          {STEPS.map((s, i) => (
            <div key={s} className="flex flex-1 items-center">
              <div className="flex flex-col items-center gap-1.5">
                <span className={`flex h-7 w-7 items-center justify-center rounded-full text-xs font-semibold ${i < step ? "bg-primary text-white" : "bg-sunken text-soft"} ${i === step - 1 && type !== "approved" ? "ring-4 ring-primary/20" : ""}`}>{i + 1}</span>
                <span className="text-[11px] text-soft">{s}</span>
              </div>
              {i < 2 && <span className={`mb-5 h-0.5 flex-1 ${i < step - 1 ? "bg-primary" : "bg-line"}`} />}
            </div>
          ))}
        </div>
      )}
      <div className="mt-8 flex justify-center gap-2">
        {type === "approved" ? <Button onClick={onContinue} icon={ArrowRight}>Open my dashboard</Button> : <Button variant="outline" onClick={onBack}>Back to sign in</Button>}
      </div>
    </motion.div>
  );
}
