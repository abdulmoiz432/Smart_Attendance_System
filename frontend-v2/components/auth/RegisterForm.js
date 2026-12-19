"use client";
import { useRef, useState } from "react";
import { Eye, EyeOff, Camera, UserPlus } from "lucide-react";
import Button from "@/components/ui/Button";
import { Field, Input, Select } from "@/components/ui/Input";
import { Avatar } from "@/components/ui/primitives";
import { registerTeacher } from "@/lib/services/auth";
import { DEPARTMENTS, DESIGNATIONS } from "@/lib/seed";
import { readFile, resizeImage } from "@/lib/utils";

export default function RegisterForm({ onDone }) {
  const [f, setF] = useState({ name: "", email: "", password: "", confirm: "", department: DEPARTMENTS[0], designation: DESIGNATIONS[0], avatar: "" });
  const [show, setShow] = useState(false);
  const [err, setErr] = useState({});
  const [busy, setBusy] = useState(false);
  const file = useRef(null);
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value });

  async function pick(e) {
    const x = e.target.files[0];
    if (x) setF({ ...f, avatar: await resizeImage(await readFile(x), 200) });
  }
  async function submit(e) {
    e.preventDefault();
    const er = {};
    if (f.name.trim().length < 3) er.name = "Enter your full name";
    if (!/^\S+@\S+\.\S+$/.test(f.email)) er.email = "Enter a valid university email";
    if (f.password.length < 8) er.password = "Use at least 8 characters";
    if (f.confirm !== f.password) er.confirm = "Passwords do not match";
    setErr(er);
    if (Object.keys(er).length) return;
    setBusy(true);
    const res = await registerTeacher(f);
    setBusy(false);
    if (!res.ok) return setErr({ email: res.message });
    onDone(res.user);
  }

  return (
    <div>
      <h1 className="text-2xl font-semibold tracking-tight text-ink">Request teacher access</h1>
      <p className="mt-1 text-sm text-soft">An administrator will review your request before you can sign in.</p>
      <form onSubmit={submit} className="mt-5 space-y-3.5" noValidate>
        <div className="flex items-center gap-4">
          <button type="button" onClick={() => file.current.click()} className="group relative rounded-full" aria-label="Choose profile picture">
            <Avatar name={f.name || "New Teacher"} src={f.avatar} size={60} />
            <span className="absolute inset-0 flex items-center justify-center rounded-full bg-black/45 text-white opacity-0 transition group-hover:opacity-100"><Camera className="h-5 w-5" /></span>
          </button>
          <input ref={file} type="file" accept="image/*" hidden onChange={pick} />
          <p className="text-xs text-soft">Profile picture (optional)</p>
        </div>
        <Field label="Full name" error={err.name}><Input value={f.name} invalid={!!err.name} onChange={set("name")} placeholder="Dr. Jane Doe" /></Field>
        <Field label="University email" error={err.email}><Input type="email" value={f.email} invalid={!!err.email} onChange={set("email")} placeholder="name@uni.edu.pk" /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Department"><Select value={f.department} onChange={set("department")}>{DEPARTMENTS.map((d) => <option key={d}>{d}</option>)}</Select></Field>
          <Field label="Designation"><Select value={f.designation} onChange={set("designation")}>{DESIGNATIONS.map((d) => <option key={d}>{d}</option>)}</Select></Field>
        </div>
        <Field label="Password" error={err.password}>
          <div className="relative">
            <Input type={show ? "text" : "password"} className="pr-10" value={f.password} invalid={!!err.password} onChange={set("password")} placeholder="At least 8 characters" />
            <button type="button" onClick={() => setShow(!show)} aria-label="Toggle password" className="absolute right-2 top-2 rounded p-1 text-soft hover:text-ink">{show ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
          </div>
        </Field>
        <Field label="Confirm password" error={err.confirm}><Input type={show ? "text" : "password"} value={f.confirm} invalid={!!err.confirm} onChange={set("confirm")} /></Field>
        <Button type="submit" loading={busy} icon={UserPlus} className="w-full" size="lg">Submit request</Button>
      </form>
    </div>
  );
}
