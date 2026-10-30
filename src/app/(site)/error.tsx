"use client";

export default function SiteError({ reset }: { error: Error; reset: () => void }) {
  return (
    <div className="container-narrow py-32 text-center">
      <p className="eyebrow">Something went wrong</p>
      <h1 className="display-lg mt-6">This page could not be loaded</h1>
      <p className="mt-5 text-muted">Please try again in a moment.</p>
      <button type="button" onClick={reset} className="btn-primary mt-10">
        Try again
      </button>
    </div>
  );
}
