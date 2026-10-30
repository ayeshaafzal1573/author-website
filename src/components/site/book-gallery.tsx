"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";

/** Extra book photos (back cover, spreads…) with a simple full-screen viewer. */
export function BookGallery({ images, title }: { images: Array<{ url: string; alt: string | null }>; title: string }) {
  const [active, setActive] = useState<number | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (active === null) dialogRef.current?.close();
    else if (!dialogRef.current?.open) dialogRef.current?.showModal();
  }, [active]);

  if (!images.length) return null;
  const current = active !== null ? images[active] : null;
  return (
    <div className="mt-10">
      <p className="field-label">More images</p>
      <div className="flex flex-wrap gap-3">
        {images.map((img, i) => (
          <button key={img.url} type="button" onClick={() => setActive(i)} className="relative h-24 w-20 overflow-hidden border border-line transition-colors hover:border-ink" aria-label={`View image ${i + 1} of ${title}`}>
            <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
          </button>
        ))}
      </div>
      <dialog ref={dialogRef} onClose={() => setActive(null)} onClick={(e) => e.target === dialogRef.current && setActive(null)} className="m-auto max-h-[90vh] w-[min(92vw,900px)] bg-transparent p-0 backdrop:bg-ink/80">
        {current && (
          <div className="relative aspect-[4/3] w-full">
            <Image src={current.url} alt={current.alt || title} fill sizes="900px" className="object-contain" />
            <button type="button" onClick={() => setActive(null)} className="absolute right-2 top-2 bg-paper px-3 py-1 text-sm">
              Close
            </button>
          </div>
        )}
      </dialog>
    </div>
  );
}
