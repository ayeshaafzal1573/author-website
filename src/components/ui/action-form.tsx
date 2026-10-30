"use client";

import { createContext, useContext, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/components/ui/toast";

export type ClientActionResult = {
  ok: boolean;
  message?: string;
  fieldErrors?: Record<string, string[] | undefined>;
  redirectTo?: string;
};

type FormAction = (prev: ClientActionResult | null, formData: FormData) => Promise<ClientActionResult>;

const FormStateContext = createContext<{ errors?: ClientActionResult["fieldErrors"]; pending: boolean }>({ pending: false });

export function useFieldError(name: string) {
  return useContext(FormStateContext).errors?.[name]?.[0];
}

export function useFormPending() {
  return useContext(FormStateContext).pending;
}

/**
 * Wraps a server action: shows toasts, surfaces field errors, refreshes or redirects on success.
 * Submission is intercepted so React does not reset fields when validation fails.
 */
export function ActionForm({
  action,
  children,
  className,
  resetOnSuccess = false,
  refreshOnSuccess = true,
  onSuccess,
  id,
}: {
  action: FormAction;
  children: React.ReactNode;
  className?: string;
  resetOnSuccess?: boolean;
  refreshOnSuccess?: boolean;
  onSuccess?: (result: ClientActionResult) => void;
  id?: string;
}) {
  const [state, setState] = useState<ClientActionResult | null>(null);
  const [pending, startTransition] = useTransition();
  const { toast } = useToast();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);

  // Feedback runs right after the action resolves (not in an effect), so it still fires
  // when the server response re-renders or remounts this form.
  function handle(result: ClientActionResult) {
    if (result.message) toast(result.message, result.ok ? "success" : "error");
    if (!result.ok) return;
    if (resetOnSuccess) formRef.current?.reset();
    onSuccess?.(result);
    if (result.redirectTo && /^https?:\/\//.test(result.redirectTo)) window.location.assign(result.redirectTo);
    else if (result.redirectTo) router.push(result.redirectTo);
    else if (refreshOnSuccess) router.refresh();
  }

  return (
    <FormStateContext.Provider value={{ errors: state?.ok ? undefined : state?.fieldErrors, pending }}>
      <form
        id={id}
        ref={formRef}
        className={className}
        noValidate
        aria-busy={pending}
        onSubmit={(event) => {
          event.preventDefault();
          if (pending) return;
          const data = new FormData(event.currentTarget);
          startTransition(async () => {
            let result: ClientActionResult;
            try {
              result = await action(state, data);
            } catch {
              result = { ok: false, message: "Could not reach the server. Please check your connection and try again." };
            }
            startTransition(() => setState(result));
            handle(result);
          });
        }}
      >
        {children}
      </form>
    </FormStateContext.Provider>
  );
}
