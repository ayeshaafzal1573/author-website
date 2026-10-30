import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="eyebrow">404</p>
      <h1 className="display-xl mt-6">A missing page</h1>
      <p className="mt-6 max-w-md text-muted">The page you were looking for has moved, or perhaps it was never written.</p>
      <Link href="/" className="btn-primary mt-12">
        Return home
      </Link>
    </main>
  );
}
