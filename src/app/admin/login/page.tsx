import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { AdminLoginForm } from "@/components/admin/login-form";
import { getCurrentAdmin } from "@/lib/auth/admin";
import { adminThemeStyle } from "@/lib/admin-theme";
import { getSettings } from "@/lib/settings";

export const metadata: Metadata = { title: "Admin sign in", robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  if (await getCurrentAdmin()) redirect("/admin");
  const settings = await getSettings();
  return (
    <main style={adminThemeStyle} data-admin className="flex min-h-screen items-center justify-center bg-canvas px-5">
      <div className="w-full max-w-sm">
        <p className="text-center font-serif text-3xl">{settings.siteName}</p>
        <p className="mb-10 mt-2 text-center text-[0.7rem] uppercase tracking-[0.24em] text-muted">Admin</p>
        <div className="rounded-site border border-line bg-paper p-8">
          <AdminLoginForm />
        </div>
      </div>
    </main>
  );
}
