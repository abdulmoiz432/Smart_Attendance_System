"use client";
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";
import { CameraOff, Video } from "lucide-react";
import Button from "@/components/ui/Button";

const ERR = {
  NotAllowedError: "Camera permission was denied. Allow it in your browser settings and try again.",
  NotFoundError: "No camera was found on this device.",
  NotReadableError: "The camera is already in use by another app.",
};

// Off by default. The parent is told when it opens or closes so it can stop recognition.
const LiveCamera = forwardRef(function LiveCamera({ onStateChange, children }, ref) {
  const video = useRef(null);
  const stream = useRef(null);
  const [on, setOn] = useState(false);
  const [error, setError] = useState("");

  const stop = () => { stream.current?.getTracks().forEach((t) => t.stop()); stream.current = null; setOn(false); onStateChange?.(false); };
  useEffect(() => () => stream.current?.getTracks().forEach((t) => t.stop()), []);
  useEffect(() => { if (on && video.current) video.current.srcObject = stream.current; }, [on]);
  useImperativeHandle(ref, () => ({
    close: stop,
    capture(width = 960) {
      const v = video.current;
      if (!v || !v.videoWidth) return null;
      const c = document.createElement("canvas");
      c.width = width; c.height = Math.round((width * v.videoHeight) / v.videoWidth);
      c.getContext("2d").drawImage(v, 0, 0, c.width, c.height);
      return { image: c.toDataURL("image/jpeg", 0.8) };
    },
  }));

  async function open() {
    setError("");
    try {
      stream.current = await navigator.mediaDevices.getUserMedia({ video: { width: 1280, height: 720 } });
      setOn(true); onStateChange?.(true);
    } catch (e) { setError(ERR[e.name] || "The camera could not be opened."); }
  }

  return (
    <div>
      <div className="relative aspect-video overflow-hidden rounded-xl bg-sunken">
        {on ? <video ref={video} autoPlay playsInline muted className="h-full w-full object-cover" /> : (
          <div className="flex h-full flex-col items-center justify-center gap-2 p-4 text-center text-soft"><CameraOff className="h-9 w-9" /><p className="text-sm">{error || "Camera is off. Nothing is recorded until you open it."}</p></div>
        )}
        {on && children}
      </div>
      <div className="mt-3 flex gap-2">
        {on ? <Button variant="outline" icon={CameraOff} onClick={stop}>Close camera</Button> : <Button variant="outline" icon={Video} onClick={open}>Open camera</Button>}
      </div>
    </div>
  );
});
export default LiveCamera;
