"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
} from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, CircleAlert, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type Tone = "ok" | "error";

interface ToastItem {
  id: number;
  message: string;
  tone: Tone;
}

interface AdminToastApi {
  success: (message: string) => void;
  error: (message: string) => void;
  fromApi: (
    body: { success: boolean; error?: { message?: string } },
    successMessage: string,
  ) => boolean;
}

const AdminToastContext = createContext<AdminToastApi | null>(null);

let nextId = 1;

export function AdminToastProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const dismiss = useCallback((id: number) => {
    setToasts((current) => current.filter((item) => item.id !== id));
  }, []);

  const push = useCallback(
    (tone: Tone, message: string) => {
      const id = nextId;
      nextId += 1;
      setToasts((current) => [...current.slice(-3), { id, tone, message }]);
      window.setTimeout(() => dismiss(id), 4200);
    },
    [dismiss],
  );

  const api = useMemo<AdminToastApi>(
    () => ({
      success: (message) => push("ok", message),
      error: (message) => push("error", message),
      fromApi: (body, successMessage) => {
        if (body.success) {
          push("ok", successMessage);
          return true;
        }
        push("error", body.error?.message ?? "Something went wrong. Please try again.");
        return false;
      },
    }),
    [push],
  );

  return (
    <AdminToastContext.Provider value={api}>
      {children}
      <div
        className="pointer-events-none fixed right-4 top-4 z-[200] flex w-[min(24rem,calc(100vw-2rem))] flex-col gap-2 sm:right-6 sm:top-6"
        aria-live="polite"
        aria-relevant="additions"
      >
        <AnimatePresence initial={false}>
          {toasts.map((toast) => (
            <motion.div
              key={toast.id}
              role={toast.tone === "error" ? "alert" : "status"}
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              transition={{ duration: 0.18, ease: [0.22, 1, 0.36, 1] }}
              className={cn(
                "pointer-events-auto flex items-start gap-3 rounded-2xl border px-4 py-3 shadow-[0_18px_50px_-24px_black] backdrop-blur-xl",
                toast.tone === "error"
                  ? "border-brand-pink/40 bg-ink-950/95 text-fg"
                  : "border-white/15 bg-ink-900/95 text-fg",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full",
                  toast.tone === "error" ? "bg-brand-pink/15 text-brand-pink" : "bg-brand-pink text-ink-950",
                )}
              >
                {toast.tone === "error" ? (
                  <CircleAlert className="h-3.5 w-3.5" />
                ) : (
                  <Check className="h-3.5 w-3.5" />
                )}
              </span>
              <p className="flex-1 text-sm leading-5">{toast.message}</p>
              <button
                type="button"
                aria-label="Dismiss"
                className="text-white/40 hover:text-white"
                onClick={() => dismiss(toast.id)}
              >
                <X className="h-4 w-4" />
              </button>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </AdminToastContext.Provider>
  );
}

export function useAdminToast(): AdminToastApi {
  const value = useContext(AdminToastContext);
  if (!value) {
    throw new Error("useAdminToast must be used within AdminToastProvider");
  }
  return value;
}
