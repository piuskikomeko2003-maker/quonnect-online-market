# Unified auth experience

One Quonnect identity for shoppers and vendors, presented as a single **Register / Sign in**
experience. It renders as a centered modal from the site header and as a full page on
`/login` and `/register`. The Supabase project, tables, RLS policies and Vendor App
credentials are unchanged.

## Preview

| Desktop — more options | Existing account | New account |
| --- | --- | --- |
| ![Desktop layout with More options open](auth/desktop-more-options.png) | ![Existing user password step](auth/existing-user-password.png) | ![Create password step](auth/new-user-password.png) |

| Modal over the market | Mobile full-screen |
| --- | --- |
| ![Modal over dimmed backdrop](auth/modal.png) | ![Mobile layout](auth/mobile.png) |

## Flow

1. **Email** — inline validation; Continue is grey until the address is valid, then orange.
2. **Account detection** — `signInWithOtp({ shouldCreateUser: false })` tells us whether the
   address exists. Existing users also receive the one-time sign-in link we offer as an
   alternative to their password.
3. **Existing account** — password step with `Forgot password?`, a magic-link option, and a
   "create a password instead" fallback for domains that cannot receive magic links.
4. **New account** — password + confirmation with a strength meter, then **Shop / Sell**.
   Sell routes to `/sell/onboarding`; Shop returns to the originating page or `/account`.
5. **Confirmation fallback** — if email confirmation is ever re-enabled, the flow shows a
   friendly "check your inbox" step instead of failing silently.
6. **Return path** — the modal captures the current page; full-page routes read `?next=`.
   Only same-site paths are accepted (`safeRedirectPath`).
7. **Guest actions** — a guest cart, wishlist and followed stalls are merged into the account
   when the session appears, so "Add to cart" / "Wishlist" completed while signed out persist
   after sign-in.

## Where things live

| File | Purpose |
| --- | --- |
| `src/components/auth/AuthExperience.tsx` | The unified layout, all form steps, validation and errors |
| `src/components/auth/AuthDialog.tsx` | Modal provider, backdrop, Esc, focus trap, scroll lock, redirect |
| `src/components/auth/AuthPage.tsx` | Full-page wrapper for `/login` and `/register` |
| `src/components/auth/AuthSlides.tsx` | Ugandan photo panel + 3 rotating slides (4s) |
| `src/components/auth/PasswordStrength.tsx` | Four-bar strength meter |
| `src/components/auth/BrandIcons.tsx` | Google / Facebook / Apple marks |
| `src/lib/auth/errors.ts` | Email validation, friendly error mapping, safe redirects, strength score |
| `src/app/login/page.tsx`, `src/app/register/page.tsx` | Full-page routes |
| `src/app/signup/page.tsx` | Redirect alias to `/register` |
| `src/app/terms/page.tsx`, `src/app/privacy/page.tsx` | Real consent links |

The shared provider gained `detectAccount`, `sendMagicLink`, `signInWithProvider`,
`sendPhoneOtp` and `verifyPhoneOtp`. `signUp` now reports `alreadyRegistered` so the UI can
send shoppers to the password step.

## Supabase / project configuration

The code is ready for all of these; the current shared project has only **Email** enabled.

- **Google / Facebook / Apple:** buttons are wired to `signInWithOAuth`. Enable the providers
  in Supabase → Authentication → Providers (and add the redirect URL
  `…/auth/confirm`) to turn them on. Until then, the UI shows a friendly inline message.
- **Phone OTP:** wired to `signInWithOtp({ phone })` and `verifyOtp`. Enable an SMS provider to
  use it. Until then, the inline error explains that phone sign-in is unavailable.
- **Passkey:** skipped. The current Supabase project does not expose passkey enrolment, and
  adding it would require an auth-backend change, which is out of scope.
- **Email confirmation:** the project is currently `mailer_autoconfirm: true`, so new accounts
  go straight to the Shop / Sell step. The confirm-email step is retained as a fallback.

## Accessibility & motion

- Dialog has `role="dialog"`, `aria-modal`, focus trap, Esc close and focus restore.
- Inputs have labels, `aria-invalid`, described-by error text, and a visible teal focus ring.
- Every step is a real `<form>`; Enter submits.
- `More options`, `Why choose a location?` and slide controls expose `aria-expanded` /
  `aria-selected`.
- Motion is CSS-only: backdrop fade, modal scale-in, step slide, spinner. Reduced-motion
  preferences disable the decorative animations.

## Colour note

The primary action intentionally uses the exact requested orange `#F97316` (hover
`#EA580C`) with white bold text. White on `#F97316` is 2.8:1, below the 4.5:1 AA threshold for
normal text. If strict AA is required, switch the CTA token to the existing `#C2410C`
(`--color-cta-dark`) or use near-black text. All other text, links and focus rings meet AA.

## Verified

- `npx tsc --noEmit`
- `npm run lint`
- `npm run build`
- Headless Chrome checks: desktop, modal, mobile, Esc/focus, existing-user sign-in,
  new-user create step, and return-to-origin after modal sign-in.
