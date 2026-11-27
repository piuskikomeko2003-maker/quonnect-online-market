"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { UserSession } from "@/types/market";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronDown,
  Eye,
  EyeOff,
  Info,
  Loader2,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  ShoppingBag,
  Store,
  X,
} from "lucide-react";
import { useMarket } from "@/components/providers/MarketplaceProvider";
import { AppleIcon, FacebookIcon, GoogleIcon } from "@/components/auth/BrandIcons";
import { AuthSlides } from "@/components/auth/AuthSlides";
import { PasswordStrength } from "@/components/auth/PasswordStrength";
import { friendlyAuthError, isValidEmail, safeRedirectPath } from "@/lib/auth/errors";
import { cn } from "@/lib/utils";

type Step = "email" | "password" | "create" | "choose" | "confirm";
type Provider = "google" | "facebook" | "apple";

export type AuthExperienceProps = {
  mode?: "modal" | "page";
  initialNext?: string | null;
  initialEmail?: string;
  onClose?: () => void;
  onAuthenticated?: (result: { role: UserSession["role"]; next: string }) => void;
};

const LOCATIONS = [
  "Uganda",
  "Kenya",
  "Tanzania",
  "Rwanda",
  "Burundi",
  "South Sudan",
  "DR Congo",
  "Ethiopia",
];

const inputBase =
  "h-[50px] w-full rounded-lg border border-auth-line bg-white px-3.5 text-[14px] text-auth-ink outline-none transition placeholder:text-slate-400 focus:border-auth-teal focus:ring-4 focus:ring-auth-teal/15 disabled:cursor-not-allowed disabled:bg-slate-50";
const inputWithIcon = cn(inputBase, "pl-10 pr-10");
const socialButton =
  "relative flex h-11 w-full items-center rounded-lg border border-auth-line bg-white px-3 text-[13px] font-semibold text-auth-ink transition hover:border-slate-300 hover:bg-slate-50 focus:outline-none focus-visible:ring-4 focus-visible:ring-auth-teal/20 disabled:cursor-not-allowed disabled:opacity-60";

function defaultPath(role: UserSession["role"]): string {
  if (role === "admin") return "/admin";
  if (role === "vendor") return "/vendor";
  return "/account";
}

function formatPhoneLocal(value: string): string {
  return value.replace(/[^\d]/g, "").slice(0, 9);
}

export function AuthExperience({
  mode = "page",
  initialNext,
  initialEmail = "",
  onClose,
  onAuthenticated,
}: AuthExperienceProps) {
  const router = useRouter();
  const {
    detectAccount,
    signIn,
    signUp,
    sendMagicLink,
    signInWithProvider,
    sendPhoneOtp,
    verifyPhoneOtp,
  } = useMarket();

  const titleId = useId();
  const stepRef = useRef<HTMLDivElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(initialEmail);
  const [emailTouched, setEmailTouched] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [providerBusy, setProviderBusy] = useState<Provider | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [linkSent, setLinkSent] = useState(false);
  const [moreOpen, setMoreOpen] = useState(false);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [phone, setPhone] = useState("");
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [phoneBusy, setPhoneBusy] = useState(false);
  const [location, setLocation] = useState("Uganda");
  const [whyOpen, setWhyOpen] = useState(false);

  const emailValid = isValidEmail(email);
  const emailError = emailTouched && email.length > 0 && !emailValid;
  const nextTarget = safeRedirectPath(initialNext, "/account");
  const consentLinks = (
    <>
      <Link href="/terms" className="font-semibold text-auth-ink underline decoration-auth-line underline-offset-2 hover:text-auth-teal">
        Terms
      </Link>{" "}
      and{" "}
      <Link href="/privacy" className="font-semibold text-auth-ink underline decoration-auth-line underline-offset-2 hover:text-auth-teal">
        Privacy Policy
      </Link>
    </>
  );

  // Move focus into the new step for keyboard and screen-reader users.
  useEffect(() => {
    const target = stepRef.current?.querySelector<HTMLElement>("[data-autofocus]");
    target?.focus({ preventScroll: true });
  }, [step, phoneOpen, otpSent]);

  const complete = useCallback(
    (role: UserSession["role"], explicit?: string) => {
      const destination = explicit ?? (initialNext ? nextTarget : defaultPath(role));
      const safe = safeRedirectPath(destination, defaultPath(role));
      if (onAuthenticated) {
        onAuthenticated({ role, next: safe });
        return;
      }
      router.replace(safe);
      router.refresh();
    },
    [initialNext, nextTarget, onAuthenticated, router]
  );

  function resetToEmail() {
    setStep("email");
    setPassword("");
    setConfirmPassword("");
    setError("");
    setNotice("");
    setLinkSent(false);
    setOtpSent(false);
    setOtp("");
    window.setTimeout(() => emailRef.current?.focus(), 30);
  }

  async function handleEmailSubmit(event: React.FormEvent) {
    event.preventDefault();
    setEmailTouched(true);
    if (!emailValid || busy) return;
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const result = await detectAccount(email, nextTarget);
      if (result === "existing") {
        setStep("password");
        setLinkSent(true);
        setNotice("We also emailed you a one-time sign-in link, in case you'd rather skip the password.");
      } else {
        setStep("create");
      }
    } catch (cause) {
      const code = (cause as { code?: string } | null)?.code;
      if (code === "email_address_invalid") {
        // Some domains (for example local demo addresses) cannot receive
        // magic links. We still let the shopper use their password, and the
        // password step offers a "create an account" fallback.
        setStep("password");
        setNotice("Enter your password to continue. If you're new here, create a password instead.");
      } else {
        setError(friendlyAuthError(cause));
      }
    } finally {
      setBusy(false);
    }
  }

  async function handlePasswordSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (!password || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await signIn(email, password);
      complete(result.role);
    } catch (cause) {
      setError(friendlyAuthError(cause));
    } finally {
      setBusy(false);
    }
  }

  async function handleCreateSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    if (password.length < 8) {
      setError("Choose a password with at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Those passwords don't match yet.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const result = await signUp({ fullName: "", phone: "", email, password });
      if (result.alreadyRegistered) {
        setStep("password");
        setPassword("");
        setConfirmPassword("");
        setNotice("This email already has an account. Enter its password to sign in.");
        return;
      }
      if (result.needsConfirmation) {
        setStep("confirm");
        return;
      }
      setStep("choose");
    } catch (cause) {
      setError(friendlyAuthError(cause));
    } finally {
      setBusy(false);
    }
  }

  async function handleMagicLink() {
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      await sendMagicLink(email, nextTarget);
      setLinkSent(true);
      setNotice(`A fresh sign-in link is on its way to ${email}.`);
    } catch (cause) {
      setError(friendlyAuthError(cause));
    } finally {
      setBusy(false);
    }
  }

  async function social(provider: Provider) {
    if (busy || providerBusy) return;
    setProviderBusy(provider);
    setError("");
    try {
      await signInWithProvider(provider, nextTarget);
      // OAuth redirects the browser; keep the spinner until that happens.
    } catch (cause) {
      setError(friendlyAuthError(cause));
      setProviderBusy(null);
    }
  }

  async function sendPhone(e: React.FormEvent) {
    e.preventDefault();
    const local = formatPhoneLocal(phone);
    if (local.length !== 9 || !local.startsWith("7")) {
      setError("Enter a Ugandan mobile number, for example 772 123 456.");
      return;
    }
    setPhoneBusy(true);
    setError("");
    try {
      await sendPhoneOtp(`+256${local}`);
      setOtpSent(true);
      setNotice("If SMS sign-in is switched on, your code is on its way.");
    } catch (cause) {
      setError(friendlyAuthError(cause));
    } finally {
      setPhoneBusy(false);
    }
  }

  async function verifyPhone(e: React.FormEvent) {
    e.preventDefault();
    if (otp.trim().length < 4) {
      setError("Enter the code from the SMS.");
      return;
    }
    setPhoneBusy(true);
    setError("");
    try {
      await verifyPhoneOtp(`+256${formatPhoneLocal(phone)}`, otp);
      complete("buyer");
    } catch (cause) {
      setError(friendlyAuthError(cause));
    } finally {
      setPhoneBusy(false);
    }
  }

  function chooseIntent(intent: "shop" | "sell") {
    if (intent === "sell") {
      complete("buyer", "/sell/onboarding");
      return;
    }
    complete("buyer");
  }

  const stepHeading =
    step === "email"
      ? "Enter your email to continue"
      : step === "password"
        ? "Welcome back"
        : step === "create"
          ? "Create your password"
          : step === "choose"
            ? "How will you use Quonnect?"
            : "Check your inbox";

  return (
    <div className="grid h-full min-h-0 grid-cols-1 overflow-hidden bg-white lg:h-[760px] lg:max-h-[92vh] lg:grid-cols-[40%_60%] lg:rounded-[28px]">
      <AuthSlides className="m-3 hidden h-[calc(100%-24px)] lg:block" />

      <div className="relative flex min-h-0 flex-col overflow-hidden">
        <button
          type="button"
          onClick={() => {
            if (onClose) onClose();
            else router.push("/");
          }}
          aria-label={mode === "modal" ? "Close sign in" : "Back to Quonnect Market"}
          className="absolute right-4 top-4 z-20 flex h-9 w-9 items-center justify-center rounded-full border border-auth-line bg-white/90 text-auth-muted shadow-sm backdrop-blur transition hover:border-slate-300 hover:bg-slate-50 hover:text-auth-ink focus:outline-none focus-visible:ring-4 focus-visible:ring-auth-teal/20"
        >
          <X className="h-4 w-4" />
        </button>

        <div className="min-h-0 flex-1 overflow-y-auto">
          <div className="mx-auto flex min-h-full w-full max-w-[520px] flex-col px-5 pb-4 pt-6 sm:px-8 lg:justify-center lg:px-9 lg:pt-8">
            {/* Mobile brand header */}
            <Link href="/" className="mb-6 flex items-center gap-2 lg:hidden">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-auth-teal text-base font-extrabold text-white">
                Q
              </span>
              <span className="font-display text-[17px] font-extrabold tracking-tight text-auth-ink">
                Quonnect <span className="text-auth-teal">Market</span>
              </span>
            </Link>

            <div className="lg:my-auto">
              <h1
                id={titleId}
                className="pr-10 text-[27px] font-extrabold leading-[1.08] tracking-[-0.035em] text-auth-ink sm:text-[30px]"
              >
                Register / Sign in
              </h1>
              <p className="mt-2 flex items-center gap-1.5 text-[11.5px] font-medium text-auth-muted">
                <ShieldCheck className="h-[15px] w-[15px] text-emerald-600" aria-hidden="true" />
                Your information is protected
              </p>

              <div key={step} ref={stepRef} className="animate-auth-step mt-6">
                <p className="mb-3 text-[12px] font-semibold text-auth-muted">{stepHeading}</p>

                {error && (
                  <p
                    role="alert"
                    className="mb-3 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-red-700"
                  >
                    <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{error}</span>
                  </p>
                )}

                {notice && (
                  <p className="mb-3 flex items-start gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-[11.5px] leading-relaxed text-emerald-800">
                    <Mail className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                    <span>{notice}</span>
                  </p>
                )}

                {step === "email" && (
                  <form onSubmit={handleEmailSubmit} noValidate>
                    <label htmlFor="auth-email" className="mb-1.5 block text-[12px] font-bold text-auth-ink">
                      Email
                    </label>
                    <div className="relative">
                      <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-auth-muted" />
                      <input
                        ref={emailRef}
                        id="auth-email"
                        data-autofocus
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        autoCapitalize="none"
                        spellCheck={false}
                        value={email}
                        onChange={(event) => {
                          setEmail(event.target.value);
                          if (error) setError("");
                        }}
                        onBlur={() => setEmailTouched(true)}
                        placeholder="you@example.com"
                        aria-invalid={emailError}
                        aria-describedby={emailError ? "auth-email-error" : undefined}
                        className={cn(
                          inputWithIcon,
                          emailValid && "border-emerald-500/60 pr-10 focus:border-emerald-600 focus:ring-emerald-500/15",
                          emailError && "border-red-400 focus:border-red-500 focus:ring-red-500/15"
                        )}
                      />
                      {emailValid && (
                        <Check className="pointer-events-none absolute right-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-emerald-600" />
                      )}
                    </div>
                    {emailError && (
                      <p id="auth-email-error" className="mt-1.5 text-[11.5px] font-medium text-red-600">
                        Enter a valid email address, like you@example.com.
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={!emailValid || busy}
                      className={cn(
                        "mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-lg text-[14px] font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-auth-orange/30",
                        emailValid
                          ? "bg-auth-orange text-white shadow-[0_10px_24px_-12px_rgba(249,115,22,0.9)] hover:bg-auth-orange-hover active:scale-[0.995]"
                          : "cursor-not-allowed bg-slate-200 text-slate-400"
                      )}
                    >
                      {busy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Checking…
                        </>
                      ) : (
                        <>
                          Continue <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>

                    <p className="mt-3 text-center">
                      <Link
                        href={email ? `/forgot-password?email=${encodeURIComponent(email.trim())}` : "/forgot-password"}
                        className="text-[12px] font-semibold text-auth-teal underline decoration-auth-teal/40 underline-offset-[3px] hover:decoration-auth-teal"
                      >
                        Trouble signing in?
                      </Link>
                    </p>

                    <Divider>Or continue with</Divider>

                    <div className="space-y-2.5">
                      <button
                        type="button"
                        onClick={() => void social("google")}
                        disabled={Boolean(providerBusy) || busy}
                        className={socialButton}
                      >
                        {providerBusy === "google" ? (
                          <Loader2 className="absolute left-3 h-[18px] w-[18px] animate-spin text-auth-muted" />
                        ) : (
                          <GoogleIcon className="absolute left-3 h-[18px] w-[18px]" />
                        )}
                        <span className="mx-auto">{providerBusy === "google" ? "Connecting…" : "Google"}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => void social("facebook")}
                        disabled={Boolean(providerBusy) || busy}
                        className={socialButton}
                      >
                        {providerBusy === "facebook" ? (
                          <Loader2 className="absolute left-3 h-[18px] w-[18px] animate-spin text-auth-muted" />
                        ) : (
                          <FacebookIcon className="absolute left-3 h-[18px] w-[18px]" />
                        )}
                        <span className="mx-auto">{providerBusy === "facebook" ? "Connecting…" : "Facebook"}</span>
                      </button>
                    </div>

                    <button
                      type="button"
                      aria-expanded={moreOpen}
                      aria-controls="auth-more-options"
                      onClick={() => setMoreOpen((open) => !open)}
                      className="mt-3 flex w-full items-center justify-center gap-1.5 rounded-lg py-2 text-[12px] font-semibold text-auth-muted transition hover:text-auth-ink focus:outline-none focus-visible:ring-4 focus-visible:ring-auth-teal/15"
                    >
                      More options
                      <ChevronDown className={cn("h-3.5 w-3.5 transition-transform", moreOpen && "rotate-180")} />
                    </button>

                    {moreOpen && (
                      <div id="auth-more-options" className="animate-auth-step mt-1 space-y-2.5">
                        {!phoneOpen && !otpSent && (
                          <button
                            type="button"
                            onClick={() => {
                              setPhoneOpen(true);
                              setError("");
                            }}
                            className={socialButton}
                          >
                            <Phone className="absolute left-3 h-[18px] w-[18px] text-auth-ink" />
                            <span className="mx-auto">Phone number</span>
                            <span className="absolute right-3 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wide text-auth-muted">
                              SMS
                            </span>
                          </button>
                        )}

                        {(phoneOpen || otpSent) && (
                          <form onSubmit={otpSent ? verifyPhone : sendPhone} className="rounded-xl border border-auth-line bg-slate-50/70 p-3">
                            <div className="flex items-center justify-between">
                              <label htmlFor="auth-phone" className="text-[11.5px] font-bold text-auth-ink">
                                {otpSent ? "Enter the SMS code" : "Phone number"}
                              </label>
                              <button
                                type="button"
                                onClick={() => {
                                  setPhoneOpen(false);
                                  setOtpSent(false);
                                  setOtp("");
                                  setError("");
                                }}
                                className="text-[10.5px] font-semibold text-auth-muted underline underline-offset-2 hover:text-auth-ink"
                              >
                                Cancel
                              </button>
                            </div>
                            {!otpSent ? (
                              <>
                                <div className="mt-2 flex items-center overflow-hidden rounded-lg border border-auth-line bg-white focus-within:border-auth-teal focus-within:ring-4 focus-within:ring-auth-teal/15">
                                  <span className="flex h-[46px] items-center gap-1 border-r border-auth-line bg-slate-50 px-3 text-[12.5px] font-semibold text-auth-muted">
                                    🇺🇬 +256
                                  </span>
                                  <input
                                    id="auth-phone"
                                    data-autofocus
                                    type="tel"
                                    inputMode="numeric"
                                    autoComplete="tel-national"
                                    value={phone}
                                    onChange={(event) => setPhone(formatPhoneLocal(event.target.value))}
                                    placeholder="772 123 456"
                                    className="h-[46px] w-full border-0 bg-transparent px-3 text-[14px] text-auth-ink outline-none placeholder:text-slate-400"
                                  />
                                </div>
                                <button
                                  type="submit"
                                  disabled={phoneBusy}
                                  className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-auth-ink text-[12px] font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
                                >
                                  {phoneBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                                  {phoneBusy ? "Sending…" : "Send code"}
                                </button>
                              </>
                            ) : (
                              <>
                                <input
                                  data-autofocus
                                  type="text"
                                  inputMode="numeric"
                                  autoComplete="one-time-code"
                                  value={otp}
                                  onChange={(event) => setOtp(event.target.value.replace(/\D/g, "").slice(0, 6))}
                                  placeholder="6-digit code"
                                  className={cn(inputBase, "mt-2 text-center text-[18px] font-bold tracking-[0.35em]")}
                                />
                                <button
                                  type="submit"
                                  disabled={phoneBusy}
                                  className="mt-2 flex h-10 w-full items-center justify-center gap-2 rounded-lg bg-auth-ink text-[12px] font-bold text-white transition hover:bg-slate-800 disabled:opacity-60"
                                >
                                  {phoneBusy && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                                  {phoneBusy ? "Verifying…" : "Verify & sign in"}
                                </button>
                                <p className="mt-2 text-center text-[10px] text-auth-muted">
                                  Sent to +256 {phone}. Wrong number?{" "}
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setOtpSent(false);
                                      setOtp("");
                                    }}
                                    className="font-semibold text-auth-teal underline underline-offset-2"
                                  >
                                    Edit
                                  </button>
                                </p>
                              </>
                            )}
                          </form>
                        )}

                        <button
                          type="button"
                          onClick={() => void social("apple")}
                          disabled={Boolean(providerBusy) || busy}
                          className={socialButton}
                        >
                          {providerBusy === "apple" ? (
                            <Loader2 className="absolute left-3 h-[18px] w-[18px] animate-spin text-auth-muted" />
                          ) : (
                            <AppleIcon className="absolute left-3 h-[18px] w-[18px]" />
                          )}
                          <span className="mx-auto">{providerBusy === "apple" ? "Connecting…" : "Apple"}</span>
                        </button>
                      </div>
                    )}
                  </form>
                )}

                {step === "password" && (
                  <form onSubmit={handlePasswordSubmit}>
                    <button
                      type="button"
                      onClick={resetToEmail}
                      className="mb-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-auth-muted hover:text-auth-ink"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Use a different email
                    </button>

                    <div className="mb-3 flex items-center gap-2 rounded-lg border border-auth-line bg-slate-50 px-3 py-2.5">
                      <Mail className="h-3.5 w-3.5 text-auth-muted" />
                      <span className="min-w-0 flex-1 truncate text-[12.5px] font-semibold text-auth-ink">{email}</span>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                    </div>

                    <input
                      type="email"
                      name="username"
                      autoComplete="username"
                      value={email}
                      readOnly
                      hidden
                    />

                    <div className="mb-1.5 flex items-center justify-between">
                      <label htmlFor="auth-password" className="block text-[12px] font-bold text-auth-ink">
                        Password
                      </label>
                      <Link
                        href={`/forgot-password?email=${encodeURIComponent(email.trim())}`}
                        className="text-[11px] font-semibold text-auth-teal hover:underline"
                      >
                        Forgot password?
                      </Link>
                    </div>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-auth-muted" />
                      <input
                        id="auth-password"
                        data-autofocus
                        type={showPassword ? "text" : "password"}
                        autoComplete="current-password"
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);
                          if (error) setError("");
                        }}
                        placeholder="Enter your password"
                        className={inputWithIcon}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-auth-muted hover:bg-slate-100 hover:text-auth-ink"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>

                    <button
                      type="submit"
                      disabled={!password || busy}
                      className={cn(
                        "mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-lg text-[14px] font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-auth-orange/30",
                        password
                          ? "bg-auth-orange text-white shadow-[0_10px_24px_-12px_rgba(249,115,22,0.9)] hover:bg-auth-orange-hover"
                          : "cursor-not-allowed bg-slate-200 text-slate-400"
                      )}
                    >
                      {busy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Signing in…
                        </>
                      ) : (
                        <>
                          Sign in <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => void handleMagicLink()}
                      disabled={busy}
                      className="mt-3 w-full text-center text-[11.5px] font-semibold text-auth-teal underline decoration-auth-teal/40 underline-offset-[3px] hover:decoration-auth-teal disabled:opacity-60"
                    >
                      {linkSent ? "Resend my one-time sign-in link" : "Email me a sign-in link instead"}
                    </button>

                    <p className="mt-3 text-center text-[10.5px] text-auth-muted">
                      New to Quonnect?{" "}
                      <button
                        type="button"
                        onClick={() => {
                          setStep("create");
                          setPassword("");
                          setConfirmPassword("");
                          setNotice("");
                          setError("");
                        }}
                        className="font-semibold text-auth-teal underline decoration-auth-teal/40 underline-offset-2 hover:decoration-auth-teal"
                      >
                        Create a password instead
                      </button>
                    </p>
                  </form>
                )}

                {step === "create" && (
                  <form onSubmit={handleCreateSubmit}>
                    <button
                      type="button"
                      onClick={resetToEmail}
                      className="mb-3 inline-flex items-center gap-1 text-[11.5px] font-semibold text-auth-muted hover:text-auth-ink"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" /> Use a different email
                    </button>

                    <p className="mb-3 text-[11.5px] leading-relaxed text-auth-muted">
                      New here? Create a password for <strong className="font-semibold text-auth-ink">{email}</strong>.
                      The same account works in the Quonnect Vendor App.
                    </p>

                    <input
                      type="email"
                      name="username"
                      autoComplete="username"
                      value={email}
                      readOnly
                      hidden
                    />

                    <label htmlFor="auth-new-password" className="mb-1.5 block text-[12px] font-bold text-auth-ink">
                      Password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-auth-muted" />
                      <input
                        id="auth-new-password"
                        data-autofocus
                        type={showPassword ? "text" : "password"}
                        autoComplete="new-password"
                        value={password}
                        onChange={(event) => {
                          setPassword(event.target.value);
                          if (error) setError("");
                        }}
                        placeholder="At least 8 characters"
                        className={inputWithIcon}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((visible) => !visible)}
                        aria-label={showPassword ? "Hide password" : "Show password"}
                        className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-auth-muted hover:bg-slate-100 hover:text-auth-ink"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    <PasswordStrength password={password} />

                    <label htmlFor="auth-confirm-password" className="mb-1.5 mt-4 block text-[12px] font-bold text-auth-ink">
                      Confirm password
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-auth-muted" />
                      <input
                        id="auth-confirm-password"
                        type={showConfirm ? "text" : "password"}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(event) => {
                          setConfirmPassword(event.target.value);
                          if (error) setError("");
                        }}
                        placeholder="Re-enter your password"
                        aria-invalid={Boolean(confirmPassword) && confirmPassword !== password}
                        className={cn(
                          inputWithIcon,
                          confirmPassword && confirmPassword !== password && "border-red-400 focus:border-red-500 focus:ring-red-500/15",
                          confirmPassword && confirmPassword === password && "border-emerald-500/60"
                        )}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirm((visible) => !visible)}
                        aria-label={showConfirm ? "Hide password" : "Show password"}
                        className="absolute right-2.5 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-md text-auth-muted hover:bg-slate-100 hover:text-auth-ink"
                      >
                        {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                    {confirmPassword && confirmPassword !== password && (
                      <p className="mt-1.5 text-[11.5px] font-medium text-red-600">Passwords don&apos;t match yet.</p>
                    )}

                    <button
                      type="submit"
                      disabled={password.length < 8 || confirmPassword !== password || busy}
                      className={cn(
                        "mt-4 flex h-12 w-full items-center justify-center gap-2 rounded-lg text-[14px] font-bold transition focus:outline-none focus-visible:ring-4 focus-visible:ring-auth-orange/30",
                        password.length >= 8 && confirmPassword === password
                          ? "bg-auth-orange text-white shadow-[0_10px_24px_-12px_rgba(249,115,22,0.9)] hover:bg-auth-orange-hover"
                          : "cursor-not-allowed bg-slate-200 text-slate-400"
                      )}
                    >
                      {busy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" /> Creating account…
                        </>
                      ) : (
                        <>
                          Create account <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </button>
                    <p className="mt-3 text-center text-[10.5px] leading-relaxed text-auth-muted">
                      By creating an account you agree to our {consentLinks}.
                    </p>
                  </form>
                )}

                {step === "choose" && (
                  <div>
                    <p className="mb-4 text-[11.5px] leading-relaxed text-auth-muted">
                      You can do both later — your account and sign-in stay the same.
                    </p>
                    <div className="grid gap-2.5">
                      <button
                        type="button"
                        onClick={() => chooseIntent("shop")}
                        className="group flex items-center gap-3 rounded-xl border border-auth-line bg-white p-3.5 text-left transition hover:border-auth-teal hover:bg-auth-teal-soft/40 focus:outline-none focus-visible:ring-4 focus-visible:ring-auth-teal/20"
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-auth-teal-soft text-auth-teal-dark">
                          <ShoppingBag className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] font-bold text-auth-ink">Shop on Quonnect</span>
                          <span className="mt-0.5 block text-[11px] leading-snug text-auth-muted">
                            Browse local stalls, pay once, track every order.
                          </span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-auth-muted transition group-hover:translate-x-0.5 group-hover:text-auth-teal" />
                      </button>

                      <button
                        type="button"
                        onClick={() => chooseIntent("sell")}
                        className="group flex items-center gap-3 rounded-xl border border-auth-line bg-white p-3.5 text-left transition hover:border-auth-teal hover:bg-auth-teal-soft/40 focus:outline-none focus-visible:ring-4 focus-visible:ring-auth-teal/20"
                      >
                        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-auth-teal-soft text-auth-teal-dark">
                          <Store className="h-5 w-5" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block text-[13.5px] font-bold text-auth-ink">Sell on Quonnect</span>
                          <span className="mt-0.5 block text-[11px] leading-snug text-auth-muted">
                            Open a stall, list products and get paid through escrow.
                          </span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 text-auth-muted transition group-hover:translate-x-0.5 group-hover:text-auth-teal" />
                      </button>
                    </div>
                    <p className="mt-3 flex items-start gap-1.5 text-[10.5px] leading-relaxed text-auth-muted">
                      <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                      Choosing “Sell” takes you to vendor onboarding. You can shop with the same account while you wait.
                    </p>
                  </div>
                )}

                {step === "confirm" && (
                  <div className="text-center">
                    <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-auth-teal-soft text-auth-teal-dark">
                      <Mail className="h-6 w-6" />
                    </span>
                    <h3 className="mt-4 text-[17px] font-extrabold text-auth-ink">Confirm your email</h3>
                    <p className="mt-1.5 text-[11.5px] leading-relaxed text-auth-muted">
                      We sent a confirmation link to{" "}
                      <strong className="font-semibold text-auth-ink">{email}</strong>. Open it to finish signing in.
                      The same account will work in the Quonnect Vendor App.
                    </p>
                    <button
                      type="button"
                      onClick={resetToEmail}
                      className="mt-5 flex h-11 w-full items-center justify-center rounded-lg border border-auth-line bg-white text-[12.5px] font-bold text-auth-ink transition hover:bg-slate-50"
                    >
                      Back to sign in
                    </button>
                  </div>
                )}

              </div>
            </div>

            {/* Footer: location, consent, why */}
            <div className="mt-7 shrink-0 border-t border-auth-line pt-4 lg:mt-6">
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-3.5 w-3.5 text-auth-muted" />
                  <label htmlFor="auth-location" className="text-[10.5px] font-semibold text-auth-muted">
                    Location:
                  </label>
                  <div className="relative">
                    <select
                      id="auth-location"
                      value={location}
                      onChange={(event) => setLocation(event.target.value)}
                      className="appearance-none rounded-md border border-transparent bg-transparent py-1 pl-1 pr-5 text-[10.5px] font-bold text-auth-ink outline-none transition hover:border-auth-line focus:border-auth-teal focus:ring-2 focus:ring-auth-teal/15"
                    >
                      {LOCATIONS.map((country) => (
                        <option key={country} value={country}>
                          {country}
                        </option>
                      ))}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-1 top-1/2 h-3 w-3 -translate-y-1/2 text-auth-muted" />
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setWhyOpen((open) => !open)}
                  aria-expanded={whyOpen}
                  aria-controls="auth-why-location"
                  className="shrink-0 text-[10.5px] font-semibold text-auth-teal underline decoration-auth-teal/40 underline-offset-2 hover:decoration-auth-teal"
                >
                  Why choose a location?
                </button>
              </div>

              {whyOpen && (
                <p id="auth-why-location" className="animate-auth-step mt-2 rounded-lg bg-slate-50 px-2.5 py-2 text-[10.5px] leading-relaxed text-auth-muted">
                  We use your location to show stalls that deliver to you, estimate delivery in your local
                  currency, and keep vendor payouts compliant. You can change it any time.
                </p>
              )}

              <p className="mt-2.5 text-[10px] leading-relaxed text-auth-muted">
                By continuing, you confirm you are an adult and accept our {consentLinks}. Your information may
                be used for marketing, but you can opt out at any time.
              </p>

              <p className="mt-2 flex items-center justify-center gap-1 text-[10px] font-medium text-auth-muted">
                <ShieldCheck className="h-3 w-3" /> Secured by Supabase Auth · Same login as the Vendor App
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Divider({ children }: { children: React.ReactNode }) {
  return (
    <div className="my-5 flex items-center gap-3" aria-hidden={false}>
      <span className="h-px flex-1 bg-auth-line" />
      <span className="text-[10px] font-semibold uppercase tracking-[0.12em] text-auth-muted">{children}</span>
      <span className="h-px flex-1 bg-auth-line" />
    </div>
  );
}
