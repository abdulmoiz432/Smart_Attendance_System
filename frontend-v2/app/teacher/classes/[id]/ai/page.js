"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import { Camera, Info, Loader2, Play, Save, ScanFace, Square, Upload } from "lucide-react";
import PageHeader from "@/components/dashboard/PageHeader";
import ImageUploader from "@/components/students/ImageUploader";
import LiveCamera from "@/components/ai/LiveCamera";
import RecognitionReview from "@/components/ai/RecognitionReview";
import AttendanceSessionSummary from "@/components/attendance/AttendanceSessionSummary";
import Button from "@/components/ui/Button";
import Modal from "@/components/ui/Modal";
import { Field, Input } from "@/components/ui/Input";
import { Avatar, Badge, Card, EmptyState } from "@/components/ui/primitives";
import { useToast } from "@/components/ui/Toast";
import { useDb } from "@/lib/store";
import { useSession } from "@/lib/services/auth";
import { classSessions, classStudents } from "@/lib/stats";
import { recognizeFrame, recognizeImages, saveSession } from "@/lib/services/attendance";
import { setDirty } from "@/lib/guard";
import { className, cn, iso } from "@/lib/utils";

export default function AiAttendance() {
  const { id } = useParams();
  const router = useRouter();
  const db = useDb();
  const toast = useToast();
  const { user } = useSession();
  const cam = useRef(null);
  const busy = useRef(false);
  const c = db.classes.find((x) => x.id === id);
  const students = c ? classStudents(db, id) : [];

  const [mode, setMode] = useState("upload");
  const [step, setStep] = useState("input"); // input | working | review
  const [images, setImages] = useState([]);
  const [result, setResult] = useState(null);
  const [records, setRecords] = useState({});
  const [camOn, setCamOn] = useState(false);
  const [running, setRunning] = useState(false);
  const [seen, setSeen] = useState({});
  const [live, setLive] = useState({ unknown: 0, others: {} });
  const [error, setError] = useState("");
  const [date, setDate] = useState(iso());
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(null);

  const dirty = step === "review" && !saved;
  useEffect(() => {
    setDirty(dirty);
    const h = (e) => { if (dirty) { e.preventDefault(); e.returnValue = ""; } };
    window.addEventListener("beforeunload", h);
    return () => { window.removeEventListener("beforeunload", h); setDirty(false); };
  }, [dirty]);

  // Live mode: send one camera frame to the server every 1.5 seconds while recognition is running
  useEffect(() => {
    if (!running) return;
    const t = setInterval(async () => {
      if (busy.current) return;
      const shot = cam.current && cam.current.capture(960);
      if (!shot) return;
      busy.current = true;
      try {
        const r = await recognizeFrame({ classId: id, image: shot.image });
        setSeen((prev) => {
          const n = { ...prev };
          r.seen.forEach((x) => { if (!n[x.studentId] || n[x.studentId].confidence < x.confidence) n[x.studentId] = { confidence: x.confidence, uncertain: x.uncertain }; });
          return n;
        });
        setLive((p) => ({ unknown: Math.max(p.unknown, r.unknown), others: { ...p.others, ...Object.fromEntries(r.otherSection.map((o) => [o.roll, o])) } }));
        setError("");
      } catch (e) { setError(e.message); setRunning(false); }
      busy.current = false;
    }, 1500);
    return () => clearInterval(t);
  }, [running, id]);

  if (!user) return null;
  if (!c || c.teacherId !== user.id) return <EmptyState title="Class not found" action={<Link href="/teacher"><Button>Back to dashboard</Button></Link>} />;

  const toReview = (suggestions, extra = {}) => {
    setResult({ suggestions, ...extra });
    setRecords(Object.fromEntries(students.map((s) => [s.id, suggestions.find((x) => x.studentId === s.id)?.status === "P" ? "P" : "A"])));
    setStep("review");
  };

  async function runUpload() {
    setError(""); setStep("working");
    try {
      const r = await recognizeImages({ classId: id, images });
      toReview(r.results, { unrecognized: r.unrecognizedFaces, duplicates: r.duplicates, otherSection: r.otherSection });
    } catch (e) { setError(e.message || "The recognition service is unavailable. Try again, or mark attendance manually."); setStep("input"); }
  }
  function stopLive() {
    setRunning(false);
    const s = Object.entries(seen).map(([studentId, v]) => ({ studentId, status: "P", confidence: v.confidence, uncertain: v.uncertain }));
    cam.current?.close();
    toReview(s, { unrecognized: live.unknown, duplicates: [], otherSection: Object.values(live.others) });
  }
  async function save() {
    setSaving(true);
    const n = classSessions(db, id).length;
    const res = await saveSession({ classId: id, date, title: `Lecture ${n + 1}`, records, method: mode === "upload" ? "ai-upload" : "ai-live" });
    setSaving(false);
    if (!res.ok) return;
    setDirty(false); setSaved(res.session); toast("Attendance saved", "success");
  }
  const reset = () => { setStep("input"); setResult(null); setSeen({}); setLive({ unknown: 0, others: {} }); setError(""); };
  const present = Object.values(records).filter((v) => v === "P").length;
  const enrolledWithPhotos = students.filter((s) => (s.photoCount || 0) > 0).length;

  return (
    <>
      <PageHeader back={{ href: `/teacher/classes/${id}`, label: className(c) }} title="AI attendance" subtitle="The AI suggests attendance. You review and correct it before saving." />
      <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-line bg-surface p-3.5 text-sm text-soft"><Info className="mt-0.5 h-4 w-4 shrink-0" /><span>Matches are suggestions, not facts. {enrolledWithPhotos} of {students.length} students in this class have photos enrolled, and only those can be recognized. Students without photos are marked absent until you change them.</span></div>

      <AnimatePresence mode="wait">
        {step === "input" && (
          <motion.div key="input" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="mb-4 inline-grid grid-cols-2 rounded-xl bg-sunken p-1">
              {[["upload", Upload, "Upload classroom photos"], ["live", Camera, "Live camera"]].map(([k, I, l]) => <button key={k} onClick={() => { if (!running) setMode(k); }} className={cn("flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition", mode === k ? "bg-surface text-ink shadow-sm" : "text-soft hover:text-ink")}><I className="h-4 w-4" />{l}</button>)}
            </div>
            {error && <div className="mb-4 rounded-lg bg-bad/10 px-3 py-2.5 text-sm text-bad">{error}</div>}
            {mode === "upload" ? (
              <Card className="p-5">
                <h3 className="font-semibold text-ink">Classroom photos</h3>
                <p className="mb-4 text-sm text-soft">Add 1 to 6 photos so every row of the room is covered. Clear, well-lit photos where faces are large work best.</p>
                <ImageUploader images={images} onChange={setImages} max={6} maxSize={1600} />
                <div className="mt-4 flex justify-end"><Button icon={ScanFace} disabled={images.length === 0} onClick={runUpload}>Recognize students ({images.length} photo{images.length === 1 ? "" : "s"})</Button></div>
              </Card>
            ) : (
              <div className="grid gap-5 lg:grid-cols-3">
                <Card className="p-5 lg:col-span-2">
                  <LiveCamera ref={cam} onStateChange={(v) => { setCamOn(v); if (!v) setRunning(false); }}>
                    {running && <div className="absolute left-3 top-3 flex items-center gap-2 rounded-full bg-black/60 px-3 py-1 text-xs text-white"><span className="h-2 w-2 animate-pulse rounded-full bg-bad" />Recognizing</div>}
                  </LiveCamera>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {!running ? <Button icon={Play} disabled={!camOn} onClick={() => { setSeen({}); setLive({ unknown: 0, others: {} }); setRunning(true); }}>Start recognition</Button> : <Button variant="danger" icon={Square} onClick={stopLive}>Stop and review</Button>}
                  </div>
                  {!camOn && <p className="mt-2 text-xs text-soft">Open the camera first. It stays off until you do.</p>}
                  {error && <p className="mt-2 text-sm text-bad">{error}</p>}
                </Card>
                <Card className="p-5">
                  <h3 className="mb-1 font-semibold text-ink">Detected so far</h3>
                  <p className="mb-3 text-sm text-soft">{Object.keys(seen).length} of {students.length} students{live.unknown > 0 && `, ${live.unknown} unrecognized face${live.unknown > 1 ? "s" : ""}`}</p>
                  <div className="max-h-80 space-y-2 overflow-y-auto">
                    {Object.entries(seen).map(([sid, v]) => { const s = students.find((x) => x.id === sid); return s && (
                      <motion.div key={sid} initial={{ opacity: 0, x: 10 }} animate={{ opacity: 1, x: 0 }} className="flex items-center gap-2.5"><Avatar name={s.name} src={s.photos?.[0]} size={28} /><span className="flex-1 truncate text-sm text-ink">{s.name}</span><Badge tone={v.uncertain ? "warn" : "ok"}>{Math.round(v.confidence * 100)}%</Badge></motion.div>
                    ); })}
                    {Object.keys(seen).length === 0 && <p className="py-6 text-center text-sm text-soft">{running ? "Looking for faces..." : "Nothing yet"}</p>}
                  </div>
                </Card>
              </div>
            )}
          </motion.div>
        )}

        {step === "working" && (
          <motion.div key="working" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            <Card className="flex flex-col items-center gap-3 px-6 py-16 text-center"><Loader2 className="h-9 w-9 animate-spin text-primary" /><p className="font-medium text-ink">Analyzing {images.length} photo{images.length === 1 ? "" : "s"}...</p><p className="text-sm text-soft">Finding faces and matching them with {students.length} enrolled students. Large photos can take a few seconds.</p></Card>
          </motion.div>
        )}

        {step === "review" && result && (
          <motion.div key="review" initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <Card className="p-5">
              <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                <div><h3 className="text-lg font-semibold text-ink">Review results</h3><p className="text-sm text-soft"><b className="text-ok">{present} present</b> and <b className="text-bad">{students.length - present} absent</b> suggested</p></div>
                <Field label="Attendance date"><Input type="date" value={date} max={iso()} onChange={(e) => setDate(e.target.value)} /></Field>
              </div>
              <RecognitionReview students={students} suggestions={result.suggestions} records={records} onChange={(sid, v) => setRecords({ ...records, [sid]: v || "A" })} unrecognized={result.unrecognized} duplicates={result.duplicates} otherSection={result.otherSection} />
              <div className="mt-4 flex justify-between"><Button variant="ghost" onClick={reset}>Start over</Button><Button icon={Save} loading={saving} onClick={save}>Save attendance</Button></div>
            </Card>
          </motion.div>
        )}
      </AnimatePresence>

      <Modal open={!!saved} onClose={() => router.push(`/teacher/classes/${id}`)} title="Done" size="sm" footer={<><Button variant="ghost" onClick={() => router.push(`/teacher/classes/${id}/report`)}>View report</Button><Button onClick={() => router.push(`/teacher/classes/${id}`)}>Back to class</Button></>}>
        {saved && <AttendanceSessionSummary session={saved} />}
      </Modal>
    </>
  );
}
