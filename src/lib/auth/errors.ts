/**
 * Shared helpers for the Quonnect auth experience.
 *
 * These are UI-level helpers only — Supabase Auth remains the single source
 * of truth for identities, sessions and vendor-app compatibility.
 */

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function isValidEmail(value: string): boolean {
  return EMAIL_PATTERN.test(value.trim());
}

/** Only allow same-site redirects, so ?next= can never become an open redirect. */
export function safeRedirectPath(value: string | null | undefined, fallback = "/account"): string {
  if (!value) return fallback;
  const trimmed = value.trim();
  if (!trimmed.startsWith("/") || trimmed.startsWith("//")) return fallback;
  if (trimmed.includes("\\") || /[\u0000-\u001f]/.test(trimmed)) return fallback;
  return trimmed;
}

type AuthLikeError = {
  message?: string;
  code?: string;
  status?: number;
};

/**
 * Turn Supabase Auth errors into friendly, inline copy. Never throws and never
 * exposes raw provider wording to the shopper.
 */
export function friendlyAuthError(cause: unknown): string {
  if (!cause) return "Something went wrong. Please try again.";

  const error = cause as AuthLikeError;
  const message = (error.message ?? String(cause)).toLowerCase();
  const code = (error.code ?? "").toLowerCase();

  if (message.includes("invalid login credentials")) {
    return "That password doesn't match this email. Try again, or reset your password.";
  }
  if (
    code.includes("email_address_invalid") ||
    (message.includes("email address") && message.includes("is invalid"))
  ) {
    return "That email address can't receive sign-in links. Try another address, or use your password.";
  }
  if (message.includes("email not confirmed")) {
    return "Please confirm your email first. We can resend the confirmation link.";
  }
  if (
    code.includes("rate_limit") ||
    code.includes("over_email_send_rate_limit") ||
    message.includes("rate limit") ||
    message.includes("too many requests")
  ) {
    return "Too many attempts. Please wait a minute, then try again.";
  }
  if (message.includes("user already registered") || message.includes("already registered")) {
    return "An account already exists for this email. Sign in with your password instead.";
  }
  if (message.includes("provider is not enabled") || code.includes("provider_disabled")) {
    return "That sign-in option isn't switched on yet. Please use your email for now.";
  }
  if (message.includes("phone provider") || message.includes("sms") || message.includes("phone signups")) {
    return "Phone sign-in isn't available yet. Please use your email for now.";
  }
  if (message.includes("signups not allowed")) {
    return "New accounts are paused right now. Please try again shortly.";
  }
  if (message.includes("token has expired") || message.includes("invalid token")) {
    return "That code has expired. Request a new one and try again.";
  }
  if (message.includes("failed to fetch") || message.includes("network")) {
    return "We couldn't reach the server. Check your connection and try again.";
  }

  return error.message || "Something went wrong. Please try again.";
}

/** A small, dependency-free password strength score (0–4). */
export function scorePassword(password: string): number {
  if (!password) return 0;
  let score = 0;
  if (password.length >= 8) score += 1;
  if (password.length >= 12) score += 1;
  if (/[a-z]/.test(password) && /[A-Z]/.test(password)) score += 1;
  if (/\d/.test(password)) score += 1;
  if (/[^A-Za-z0-9]/.test(password)) score += 1;
  return Math.min(4, score);
}
