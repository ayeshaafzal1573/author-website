export default function AdminLoading() {
  return (
    <div className="animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="h-8 w-56 bg-line" />
      <div className="mt-3 h-4 w-80 bg-line/60" />
      <div className="mt-10 space-y-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-12 bg-line/40" />
        ))}
      </div>
    </div>
  );
}
