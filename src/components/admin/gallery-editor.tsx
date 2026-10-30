"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { uploadImage } from "@/components/admin/image-field";
import { Spinner } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";

export function GalleryEditor({ name, initial }: { name: string; initial: Array<{ url: string; alt: string }> }) {
  const [images, setImages] = useState(initial);
  const [busy, setBusy] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    try {
      for (const file of Array.from(files).slice(0, 12 - images.length)) {
        const url = await uploadImage(file);
        setImages((all) => [...all, { url, alt: "" }]);
      }
    } catch (e) {
      toast(e instanceof Error ? e.message : "Upload failed", "error");
    } finally {
      setBusy(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  return (
    <div>
      <span className="field-label">Gallery images</span>
      <input type="hidden" name={name} value={JSON.stringify(images)} />
      <div className="grid grid-cols-3 gap-3">
        {images.map((img, i) => (
          <div key={img.url + i} className="group relative aspect-[3/4] overflow-hidden border border-line bg-canvas-alt">
            <Image src={img.url} alt={img.alt} fill sizes="120px" className="object-cover" />
            <div className="absolute inset-x-0 bottom-0 flex justify-between bg-paper/90 px-1.5 py-1 text-xs opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              <button type="button" disabled={i === 0} onClick={() => setImages((a) => { const n = [...a]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n; })} aria-label="Move left" className="disabled:opacity-30">
                ←
              </button>
              <button type="button" onClick={() => setImages((a) => a.filter((_, idx) => idx !== i))} className="text-danger" aria-label="Remove image">
                Remove
              </button>
              <button type="button" disabled={i === images.length - 1} onClick={() => setImages((a) => { const n = [...a]; [n[i + 1], n[i]] = [n[i], n[i + 1]]; return n; })} aria-label="Move right" className="disabled:opacity-30">
                →
              </button>
            </div>
          </div>
        ))}
        {images.length < 12 && (
          <button type="button" onClick={() => fileRef.current?.click()} disabled={busy} className="flex aspect-[3/4] flex-col items-center justify-center gap-1 rounded-site border border-dashed border-line text-xs text-muted hover:border-ink hover:text-ink">
            {busy ? <Spinner /> : <span className="text-xl">＋</span>}
            Add
          </button>
        )}
      </div>
      <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp" multiple className="hidden" onChange={(e) => onFiles(e.target.files)} />
      <p className="mt-1.5 text-xs text-muted">Extra photos shown on the book page (back cover, interior spreads…).</p>
    </div>
  );
}
