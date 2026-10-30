import Image from "next/image";
import { MediaActions } from "@/components/admin/audience-actions";
import { MediaUploader } from "@/components/admin/media-uploader";
import { AdminHeader } from "@/components/admin/ui";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { requireAdminPage } from "@/lib/auth/admin";
import { prisma } from "@/lib/db";
import { formatDate, pageCount, parsePage } from "@/lib/utils";

export const metadata = { title: "Media library" };
const PER_PAGE = 36;

export default async function MediaPage({ searchParams }: { searchParams: Promise<{ page?: string }> }) {
  await requireAdminPage("content");
  const page = parsePage((await searchParams).page);
  const [total, assets] = await Promise.all([prisma.mediaAsset.count(), prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, take: PER_PAGE, skip: (page - 1) * PER_PAGE })]);

  return (
    <>
      <AdminHeader title="Media library" description={`${total} file${total === 1 ? "" : "s"} · JPG, PNG, WebP, GIF or ICO up to 5 MB`} actions={<MediaUploader />} />
      {assets.length === 0 ? (
        <EmptyState title="No uploads yet" description="Images you upload anywhere in the admin also appear here." />
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6">
          {assets.map((a) => (
            <figure key={a.id} className="rounded-site border border-line bg-paper">
              <div className="relative aspect-square bg-canvas-alt">
                <Image src={a.url} alt={a.alt || a.filename} fill sizes="200px" className="object-cover" unoptimized={a.mimeType === "image/x-icon"} />
              </div>
              <figcaption className="space-y-2 p-2.5">
                <p className="truncate text-xs" title={a.filename}>
                  {a.filename}
                </p>
                <p className="text-[0.65rem] text-muted">
                  {(a.size / 1024).toFixed(0)} KB · {formatDate(a.createdAt, { dateStyle: "medium" })}
                </p>
                <MediaActions id={a.id} url={a.url} />
              </figcaption>
            </figure>
          ))}
        </div>
      )}
      <div className="mt-6">
        <Pagination page={page} totalPages={pageCount(total, PER_PAGE)} basePath="/admin/media" />
      </div>
    </>
  );
}
