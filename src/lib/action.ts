import "server-only";
import { z } from "zod";
import { AuthError } from "@/lib/auth/admin";

export type ActionResult<T = undefined> = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  redirectTo?: string;
  data?: T;
};

export function fail(message: string, fieldErrors?: ActionResult["fieldErrors"]): ActionResult {
  return { ok: false, message, fieldErrors };
}

export function ok<T = undefined>(message?: string, extra: Omit<ActionResult<T>, "ok" | "message"> = {}): ActionResult<T> {
  return { ok: true, message, ...extra };
}

/** Converts FormData into a plain object; repeated keys become arrays. */
export function formToObject(formData: FormData) {
  const out: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("$ACTION")) continue;
    if (key in out) {
      const current = out[key];
      out[key] = Array.isArray(current) ? [...current, value] : [current, value];
    } else {
      out[key] = value;
    }
  }
  return out;
}

export function parseForm<T extends z.ZodType>(schema: T, formData: FormData) {
  const result = schema.safeParse(formToObject(formData));
  if (result.success) return { data: result.data as z.infer<T>, error: null };
  const flat = z.flattenError(result.error);
  const first = Object.values(flat.fieldErrors).flat()[0] || flat.formErrors[0] || "Please check the form.";
  return {
    data: null,
    error: fail(String(first), flat.fieldErrors as Record<string, string[]>),
  };
}

/** Wraps an action body, turning thrown errors into friendly results. */
export async function guard<T>(fn: () => Promise<ActionResult<T>>): Promise<ActionResult<T>> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof AuthError) return { ok: false, message: error.message };
    if (isRedirectError(error)) throw error;
    if (isUniqueViolation(error)) return { ok: false, message: "That value is already in use. Please choose another." };
    console.error(error);
    return { ok: false, message: "Something went wrong. Please try again." };
  }
}

function isRedirectError(error: unknown) {
  return typeof error === "object" && error !== null && "digest" in error && String((error as { digest: unknown }).digest).startsWith("NEXT_");
}

export function isUniqueViolation(error: unknown) {
  return typeof error === "object" && error !== null && "code" in error && (error as { code: unknown }).code === "P2002";
}

// ── Reusable field schemas ──────────────────────────────────────────

export const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());

export const optionalText = (max: number) =>
  z.preprocess((v) => (typeof v === "string" ? v.trim() : v), z.string().max(max).optional().transform((v) => v || null));

export const requiredText = (max: number, label = "This field") =>
  z.preprocess(
    (v) => (typeof v === "string" ? v.trim() : ""),
    z.string().min(1, `${label} is required`).max(max, `${label} is too long`),
  );

export const emailField = z.preprocess(
  (v) => (typeof v === "string" ? v.trim().toLowerCase() : ""),
  z.email("Please enter a valid email address").max(254),
);

export const money = z.preprocess(
  (v) => (typeof v === "string" ? v.trim() : v),
  z.coerce.number({ error: "Enter a valid amount" }).min(0, "Amount cannot be negative").max(1_000_000),
);

export const optionalMoney = z.preprocess(
  (v) => (v === "" || v === undefined || v === null ? undefined : v),
  z.coerce.number().min(0).max(1_000_000).optional(),
);

export const intField = (min = 0, max = 1_000_000) =>
  z.preprocess((v) => (v === "" ? undefined : v), z.coerce.number().int().min(min).max(max));

export const optionalInt = z.preprocess(
  (v) => (v === "" || v === undefined ? undefined : v),
  z.coerce.number().int().min(0).max(100_000).optional(),
);

export const slugField = z.preprocess(
  (v) => (typeof v === "string" ? v.trim().toLowerCase() : ""),
  z.string().max(80).regex(/^[a-z0-9-]*$/, "Slug may only contain lowercase letters, numbers and hyphens"),
);

export const urlOrPath = z.preprocess(
  (v) => (typeof v === "string" ? v.trim() : ""),
  z
    .string()
    .max(500)
    .refine((v) => v === "" || v.startsWith("/") || /^https?:\/\//i.test(v), "Use a full https:// URL or a path starting with /"),
);

export const passwordField = z
  .string()
  .min(10, "Password must be at least 10 characters")
  .max(200, "Password is too long");
