"use client";

import { CheckCircle2, Info, X, AlertTriangle } from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { cn } from "@/lib/utils";

export function ToastViewport() {
  const { toasts, dismissToast } = useMarket();

  return (
    <div className="pointer-events-none fixed bottom-4 left-1/2 z-[120] flex w-[calc(100%-2rem)] max-w-sm -translate-x-1/2 flex-col gap-2 sm:bottom-6 sm:left-auto sm:right-6 sm:translate-x-0">
      {toasts.map((toast) => {
        const Icon =
          toast.kind === "error"
            ? AlertTriangle
            : toast.kind === "info"
            ? Info
            : CheckCircle2;
        return (
          <div
            key={toast.id}
            className="animate-slide-up pointer-events-auto flex items-start gap-3 rounded-2xl border border-line bg-[#FFFFFF] p-3.5 shadow-lift"
          >
            <span
              className={cn(
                "mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full",
                toast.kind === "error"
                  ? "bg-danger/10 text-danger"
                  : toast.kind === "info"
                  ? "bg-teal-100 text-teal-700"
                  : "bg-lime/30 text-teal-900"
              )}
            >
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-ink">{toast.title}</p>
              {toast.body && (
                <p className="mt-0.5 text-xs leading-relaxed text-muted">{toast.body}</p>
              )}
            </div>
            <button
              onClick={() => dismissToast(toast.id)}
              className="rounded-full p-1 text-muted transition hover:bg-sand-2"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
