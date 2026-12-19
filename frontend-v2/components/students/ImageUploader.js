"use client";
import { useRef } from "react";
import { ImagePlus, Trash2 } from "lucide-react";
import Button from "@/components/ui/Button";
import { readFile, resizeImage } from "@/lib/utils";

export default function ImageUploader({ images, onChange, max = 8, resize = true, maxSize = 320 }) {
  const input = useRef(null);
  async function add(e) {
    const files = Array.from(e.target.files).slice(0, max - images.length);
    const urls = await Promise.all(files.map(async (f) => { const d = await readFile(f); return resize ? resizeImage(d, maxSize) : d; }));
    onChange([...images, ...urls]);
    e.target.value = "";
  }
  return (
    <div>
      <input ref={input} type="file" accept="image/*" multiple hidden onChange={add} />
      <button type="button" onClick={() => input.current.click()} disabled={images.length >= max} className="flex w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-line px-4 py-7 text-soft transition hover:border-primary hover:bg-primary/5 hover:text-primary disabled:opacity-50">
        <ImagePlus className="h-6 w-6" /><span className="text-sm font-medium">Choose images from your computer</span><span className="text-xs">{images.length} / {max} selected</span>
      </button>
      {images.length > 0 && (
        <div className="mt-3 grid grid-cols-4 gap-2">
          {images.map((src, i) => (
            <div key={i} className="group relative aspect-square overflow-hidden rounded-lg">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={src} alt={`Photo ${i + 1}`} className="h-full w-full object-cover" />
              <button type="button" onClick={() => onChange(images.filter((_, k) => k !== i))} aria-label="Remove photo" className="absolute inset-0 flex items-center justify-center bg-black/50 text-white opacity-0 transition group-hover:opacity-100"><Trash2 className="h-4 w-4" /></button>
            </div>
          ))}
        </div>
      )}
      {images.length > 0 && <Button variant="ghost" size="sm" className="mt-2" onClick={() => onChange([])}>Remove all</Button>}
    </div>
  );
}
