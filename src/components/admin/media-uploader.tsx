"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { uploadImage } from "@/components/admin/image-field";
import { Spinner } from "@/components/ui/submit-button";
import { useToast } from "@/components/ui/toast";

export function MediaUploader() {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const { toast } = useToast();
  const router = useRouter();

  async function onFiles(files: FileList | null) {
    if (!files?.length) return;
    setBusy(true);
    let done = 0;
    for (const file of Array.from(files)) {
      try {
        await uploadImage(file);
        done++;
      } catch (e) {
        toast(`${file.name}: ${e instanceof Error ? e.message : "failed"}`, "error");
      }
    }
    setBusy(false);
    if (ref.current) ref.current.value = "";
    if (done) toast(`${done} file${done === 1 ? "" : "s"} uploaded`);
    router.refresh();
  }

  return (
    <>
      <button type="button" className="btn-primary" disabled={busy} onClick={() => ref.current?.click()}>
        {busy && <Spinner />} {busy ? "Uploading…" : "Upload images"}
      </button>
      <input ref={ref} type="file" multiple accept="image/jpeg,image/png,image/webp,image/gif,image/x-icon" className="hidden" onChange={(e) => onFiles(e.target.files)} />
    </>
  );
}
