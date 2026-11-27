"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { AuthExperience } from "@/components/auth/AuthExperience";
import { safeRedirectPath } from "@/lib/auth/errors";

type OpenAuthOptions = {
  /** Where to go after a successful sign-in. Defaults to the current page. */
  next?: string;
};

type AuthDialogContextValue = {
  openAuth: (options?: OpenAuthOptions) => void;
  closeAuth: () => void;
  isOpen: boolean;
};

const AuthDialogContext = createContext<AuthDialogContextValue | null>(null);

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

export function AuthDialogProvider({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [options, setOptions] = useState<OpenAuthOptions | null>(null);
  const dialogRef = useRef<HTMLDivElement>(null);
  const previouslyFocused = useRef<HTMLElement | null>(null);

  const openAuth = useCallback(
    (next?: OpenAuthOptions) => {
      const fallback =
        pathname?.startsWith("/login") ||
        pathname?.startsWith("/register") ||
        pathname?.startsWith("/signup")
          ? "/account"
          : pathname || "/";
      setOptions({ next: safeRedirectPath(next?.next ?? fallback, fallback) });
    },
    [pathname]
  );

  const closeAuth = useCallback(() => setOptions(null), []);

  const value = useMemo<AuthDialogContextValue>(
    () => ({ openAuth, closeAuth, isOpen: Boolean(options) }),
    [closeAuth, openAuth, options]
  );

  // Lock the page behind the dialog, trap Tab, close on Esc, and restore focus.
  useEffect(() => {
    if (!options) return;
    const node = dialogRef.current;
    if (!node) return;

    previouslyFocused.current = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const focusFrame = window.requestAnimationFrame(() => {
      if (!node.contains(document.activeElement)) {
        const first = node.querySelector<HTMLElement>(FOCUSABLE);
        (first ?? node).focus({ preventScroll: true });
      }
    });

    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        setOptions(null);
        return;
      }
      if (event.key !== "Tab" || !node) return;

      const focusable = Array.from(node.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (element) => element.offsetParent !== null
      );
      if (focusable.length === 0) {
        event.preventDefault();
        node.focus();
        return;
      }
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const active = document.activeElement;

      if (event.shiftKey && (active === first || !node.contains(active))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (active === last || !node.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    }

    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.cancelAnimationFrame(focusFrame);
      document.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused.current?.focus({ preventScroll: true });
    };
  }, [options]);

  return (
    <AuthDialogContext.Provider value={value}>
      {children}

      {options && (
        <div className="fixed inset-0 z-[120] flex items-stretch justify-center sm:items-center sm:p-6">
          <button
            type="button"
            aria-hidden="true"
            tabIndex={-1}
            onClick={closeAuth}
            className="animate-auth-backdrop absolute inset-0 cursor-default bg-auth-ink/55 backdrop-blur-[3px]"
          />
          <div
            ref={dialogRef}
            role="dialog"
            aria-modal="true"
            aria-label="Register or sign in to Quonnect"
            tabIndex={-1}
            className="animate-auth-modal relative z-10 h-full w-full overflow-hidden bg-white shadow-[0_30px_100px_-30px_rgba(2,6,23,0.6)] outline-none sm:h-auto sm:max-w-[1080px] sm:rounded-[28px]"
          >
            <AuthExperience
              mode="modal"
              initialNext={options.next}
              onClose={closeAuth}
              onAuthenticated={({ next }) => {
                setOptions(null);
                router.replace(next);
                router.refresh();
              }}
            />
          </div>
        </div>
      )}
    </AuthDialogContext.Provider>
  );
}

export function useAuthDialog(): AuthDialogContextValue {
  const context = useContext(AuthDialogContext);
  if (!context) {
    throw new Error("useAuthDialog must be used inside AuthDialogProvider");
  }
  return context;
}
