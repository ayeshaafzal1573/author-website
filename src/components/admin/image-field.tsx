"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { Spinner } from "@/components/ui/submit-button";
import { useFieldError } from "@/components/ui/action-form";
import { cn } from "@/lib/utils";

const ACCEPT = "image/jpeg,image/png,image/webp,image/gif,image/x-icon";
const MAX = 5 * 1024 * 1024;

export async function uploadImage(file: File): Promise<string> {
  if (file.size > MAX) throw new Error("Images must be 5 MB or smaller.");
  const body = new FormData();
  body.append("file", file);
  const res = await fetch("/api/admin/upload", { method: "POST", body });
  const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !data.url) throw new Error(data.error || "Upload failed.");
  return data.url;
}

export function ImageField({ name, label, defaultValue, hint, aspect = "aspect-[4/3]", className }: { name: string; label: string; defaultValue?: string | null; hint?: string; aspect?: string; className?: string }) {
  const [url, setUrl] = useState(defaultValue || "");
  const [busy, setBusy] = useState(false);
  const [showUrl, setShowUrl] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const { toast } = useToast();
  const error = useFieldError(name);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setBusy(true);
    try {
      setUrl(await uploadImage(file));
      toast("Image uploaded");
    } catch (e) {
      toast(e instanceof Error ? e.message : "Upload failed", "error");
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  return (
    <div className={className}>
      <span className="field-label">{label}</span>
      <input type="hidden" name={name} value={url} />
      <div
        className={cn("group relative overflow-hidden rounded-site border border-dashed border-line bg-canvas-alt/60", aspect)}
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          onFile(e.dataTransfer.files[0]);
        }}
      >
        {url ? (
          <Image src={url} alt="" fill sizes="400px" className="object-cover" unoptimized={url.endsWith(".ico")} />
        ) : (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-4 text-center text-xs text-muted">
            <span className="text-2xl text-muted/50">＋</span>
            Drop an image or click upload
          </div>
        )}
        {busy && (
          <div className="absolute inset-0 flex items-center justify-center bg-paper/70">
            <Spinner className="h-5 w-5" />
          </div>
        )}
      </div>
      <div className="mt-3 flex flex-wrap items-center gap-4 text-xs">
        <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="uppercase tracking-[0.14em] text-ink hover:text-accent disabled:opacity-50">
          {url ? "Replace" : "Upload"}
        </button>
        {url && (
          <button type="button" onClick={() => setUrl("")} className="uppercase tracking-[0.14em] text-danger hover:underline">
            Remove
          </button>
        )}
        <button type="button" onClick={() => setShowUrl((v) => !v)} className="text-muted hover:text-ink">
          {showUrl ? "Hide URL" : "Use URL"}
        </button>
      </div>
      {showUrl && <input value={url} onChange={(e) => setUrl(e.target.value.trim())} placeholder="https://… or /uploads/…" className="field mt-2 text-xs" aria-label={`${label} URL`} />}
      <input ref={inputRef} type="file" accept={ACCEPT} className="hidden" onChange={(e) => onFile(e.target.files?.[0])} />
      {error ? <p className="field-error">{error}</p> : hint ? <p className="mt-1.5 text-xs text-muted">{hint}</p> : null}
    </div>
  );
}
