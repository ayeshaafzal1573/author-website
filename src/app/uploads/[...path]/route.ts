import { readStoredFile } from "@/lib/storage";

const TYPES: Record<string, string> = { jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", ico: "image/x-icon" };

/**
 * Serves uploads: from disk (STORAGE_DRIVER=local) or from a private S3 bucket (STORAGE_DRIVER=s3 without S3_PUBLIC_URL).
 * Files are written at runtime, so they can't live in /public.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const segments = (await params).path;
  if (segments.some((s) => s === ".." || s === "." || s.includes("\\"))) return new Response("Not found", { status: 404 });
  const key = segments.join("/");
  const type = TYPES[key.split(".").pop()?.toLowerCase() ?? ""];
  if (!type) return new Response("Not found", { status: 404 });

  const body = await readStoredFile(key);
  if (!body) return new Response("Not found", { status: 404 });
  return new Response(body as BodyInit, {
    headers: {
      "Content-Type": type,
      "Content-Length": String(body.byteLength),
      "Cache-Control": "public, max-age=31536000, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
