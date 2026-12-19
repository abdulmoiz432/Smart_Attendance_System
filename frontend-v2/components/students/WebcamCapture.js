"use client";
import { useEffect, useRef, useState } from "react";
import { Camera, CameraOff, Check, RotateCcw, Video } from "lucide-react";
import Button from "@/components/ui/Button";
import { resizeImage } from "@/lib/utils";

const ERR = {
  NotAllowedError: "Camera permission was denied. Allow it in your browser settings and try again.",
  NotFoundError: "No camera was found on this device.",
  NotReadableError: "The camera is already in use by another app.",
};

// The camera only turns on when the user presses "Open camera" and always stops on close or leaving the page.
export default function WebcamCapture({ onCapture, max = 8, count = 0 }) {
  const video = useRef(null);
  const stream = useRef(null);
  const [on, setOn] = useState(false);
  const [error, setError] = useState("");
  const [shot, setShot] = useState(null);

  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setOn(false); };
  useEffect(() => stop, []);
  useEffect(() => { if (on && video.current && stream.current) video.current.srcObject = stream.current; }, [on]);

  async function open() {
    setError(""); setShot(null);
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { width: 960, height: 720, facingMode: "user" } });
      setOn(true);
    } catch (e) { setError(ERR[e.name] || "The camera could not be opened."); }
  }
  function capture() {
    const v = video.current;
    const c = document.createElement("canvas");
    c.width = v.videoWidth; c.height = v.videoHeight;
    c.getContext("2d").drawImage(v, 0, 0);
    setShot(c.toDataURL("image/jpeg", 0.9));
  }
  async function confirm() { onCapture(await resizeImage(shot)); setShot(null); }

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden rounded-xl bg-sunken">
        {on && !shot && <video ref={video} autoPlay playsInline muted className="h-full w-full -scale-x-100 object-cover" />}
        {shot && /* eslint-disable-next-line @next/next/no-img-element */ <img src={shot} alt="Captured" className="h-full w-full -scale-x-100 object-cover" />}
        {!on && !shot && (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-soft"><CameraOff className="h-8 w-8" /><p className="text-sm">{error || "Camera is off"}</p></div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        {!on && <Button variant="outline" icon={Video} onClick={open}>Open camera</Button>}
        {on && !shot && <><Button icon={Camera} onClick={capture} disabled={count >= max}>Capture</Button><Button variant="ghost" icon={CameraOff} onClick={stop}>Close camera</Button></>}
        {shot && <><Button variant="ok" icon={Check} onClick={confirm}>Use this photo</Button><Button variant="outline" icon={RotateCcw} onClick={() => setShot(null)}>Retake</Button></>}
      </div>
    </div>
  );
}
