"use client";
import { useState } from "react";
import { Eye, EyeOff, LogIn } from "lucide-react";
import Button from "@/components/ui/Button";
import { Field, Input } from "@/components/ui/Input";
import Modal from "@/components/ui/Modal";
import { useToast } from "@/components/ui/Toast";
import { login } from "@/lib/services/auth";
import { cn } from "@/lib/utils";

const DEMO = [["Administrator", "admin", "admin@uni.edu.pk", "admin123"], ["Teacher", "teacher", "ayesha.khan@uni.edu.pk", "teacher123"], ["Pending teacher", "teacher", "hina.farooq@uni.edu.pk", "teacher123"]];

export default function LoginForm({ onResult }) {
  const toast = useToast();
  const [role, setRole] = useState("teacher");
  const [f, setF] = useState({ email: "", password: "", remember: true });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const [forgot, setForgot] = useState(false);
  const [fEmail, setFEmail] = useState("");

  async function submit(e) {
    e.preventDefault();
    const er = {};
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = "Enter a valid email address";
    if (!f.password) er.password = "Enter your password";
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const res = await login({ ...f, role });
    setBusy(false);
    if (!res.ok && !["pending", "rejected", "suspended"].includes(res.reason)) return setErr({ form: res.message || "Could not sign in." });
    onResult(res);
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Welcome back</h1>
      <p className="mt-1 text-sm text-soft">Sign in to manage attendance.</p>
      <div className="mt-6 grid grid-cols-2 rounded-xl bg-sunken p-1">
        {[["teacher", "Teacher"], ["admin", "Administrator"]].map(([k, l]) => (
          <button key={k} type="button" onClick={() => setRole(k)} className={cn("rounded-lg py-2 text-sm font-medium transition", role === k ? "bg-surface text-ink shadow-sm" : "text-soft hover:text-ink")}>{l}</button>
        ))}
      </div>
      <form onSubmit={submit} className="mt-5 space-y-4" noValidate>
        {err.form && <div className="rounded-lg bg-bad/10 px-3 py-2.5 text-sm text-bad">{err.form}</div>}
        <Field label="University email" error={err.email}><Input type="email" autoComplete="email" placeholder="name@uni.edu.pk" value={f.email} invalid={!!err.email} onChange={(e) => setF({ ...f, email: e.target.value })} /></Field>
        <Field label="Password" error={err.password}>
          <div className="relative">
            <Input type={show ? "text" : "password"} autoComplete="current-password" placeholder="Your password" className="pr-10" value={f.password} invalid={!!err.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
            <button type="button" onClick={() => setShow(!show)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-2 top-2 rounded p-1 text-soft hover:text-ink">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
          </div>
        </Field>
        <div className="flex items-center justify-between text-sm">
          <label className="flex cursor-pointer items-center gap-2 text-soft"><input type="checkbox" checked={f.remember} onChange={(e) => setF({ ...f, remember: e.target.checked })} className="h-4 w-4 accent-[rgb(var(--primary))]" />Remember me</label>
          <button type="button" onClick={() => setForgot(true)} className="text-primary hover:underline">Forgot password?</button>
        </div>
        <Button type="submit" loading={busy} icon={LogIn} className="w-full" size="lg">Sign in</Button>
      </form>
      {role === "admin" && <p className="mt-3 text-xs text-soft">Administrator accounts are created by the university and cannot be registered here.</p>}
      <div className="mt-6 rounded-xl border border-dashed border-line p-3">
        <p className="mb-2 text-xs font-medium text-soft">Demo accounts (click to fill)</p>
        <div className="flex flex-wrap gap-2">
          {DEMO.map(([l, r, email, password]) => <button key={l} type="button" onClick={() => { setRole(r); setF({ ...f, email, password }); setErr({}); }} className="rounded-full bg-sunken px-3 py-1 text-xs text-ink hover:bg-primary/10 hover:text-primary">{l}</button>)}
        </div>
      </div>
      <Modal open={forgot} onClose={() => setForgot(false)} title="Reset your password" subtitle="We will email you a reset link." size="sm"
        footer={<><Button variant="ghost" onClick={() => setForgot(false)}>Cancel</Button><Button onClick={() => { setForgot(false); toast("Reset link sent", "success", `If ${fEmail || "that address"} has an account, an email is on its way.`); }}>Send link</Button></>}>
        <Field label="University email"><Input type="email" value={fEmail} onChange={(e) => setFEmail(e.target.value)} placeholder="name@uni.edu.pk" /></Field>
        <p className="mt-3 text-xs text-soft">Demo mode: no email is actually sent.</p>
      </Modal>
    </div>
  );
}
