import { prisma } from "@/lib/db";
import { getCurrentAdmin } from "@/lib/auth/admin";
import { MAX_UPLOAD_BYTES, sniffImage, storeFile } from "@/lib/storage";

export async function POST(request: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) return Response.json({ error: "Please sign in again." }, { status: 401 });

  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (origin && host && new URL(origin).host !== host) return Response.json({ error: "Invalid origin." }, { status: 403 });

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return Response.json({ error: "Invalid upload." }, { status: 400 });
  }
  const file = form.get("file");
  if (!(file instanceof File)) return Response.json({ error: "No file received." }, { status: 400 });
  if (file.size > MAX_UPLOAD_BYTES) return Response.json({ error: "Images must be 5 MB or smaller." }, { status: 413 });

  const buffer = Buffer.from(await file.arrayBuffer());
  const type = sniffImage(buffer);
  if (!type) return Response.json({ error: "Only JPG, PNG, WebP, GIF or ICO images are allowed." }, { status: 415 });

  try {
    const stored = await storeFile(buffer, type.ext, type.mime);
    await prisma.mediaAsset.create({
      data: { url: stored.url, storageKey: stored.key, filename: file.name.slice(0, 200) || `upload.${type.ext}`, mimeType: type.mime, size: buffer.length, uploadedById: admin.id },
    });
    return Response.json({ url: stored.url });
  } catch (error) {
    console.error("Upload failed", error);
    return Response.json({ error: "Upload failed. Check storage configuration." }, { status: 500 });
  }
}
