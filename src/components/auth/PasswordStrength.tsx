"use client";

import { scorePassword } from "@/lib/auth/errors";
import { cn } from "@/lib/utils";

const LEVELS = [
  { label: "Too short", tone: "bg-auth-line" },
  { label: "Weak", tone: "bg-red-500" },
  { label: "Fair", tone: "bg-amber-500" },
  { label: "Good", tone: "bg-auth-teal" },
  { label: "Strong", tone: "bg-emerald-600" },
] as const;

export function PasswordStrength({ password }: { password: string }) {
  const score = scorePassword(password);
  const level = password.length >= 8 ? LEVELS[score] : LEVELS[0];

  return (
    <div className="mt-2" aria-live="polite">
      <div className="flex items-center gap-1.5">
        {[1, 2, 3, 4].map((bar) => (
          <span
            key={bar}
            className={cn(
              "h-1.5 flex-1 rounded-full transition-colors duration-200",
              score >= bar && password.length >= 8 ? level.tone : "bg-auth-line"
            )}
          />
        ))}
        <span
          className={cn(
            "ml-1.5 w-[52px] text-right text-[10.5px] font-semibold",
            password.length >= 8 ? "text-auth-ink" : "text-auth-muted"
          )}
        >
          {password ? level.label : ""}
        </span>
      </div>
      <p className="mt-1.5 text-[10.5px] text-auth-muted">
        Use at least 8 characters, with a number and a capital letter.
      </p>
    </div>
  );
}
