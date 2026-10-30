export async function register() {
  if (process.env.NEXT_RUNTIME !== "nodejs") return;
  const { warmDatabase } = await import("@/lib/prisma-client");
  // Fire and forget: never delay server start-up.
  void warmDatabase();
}
