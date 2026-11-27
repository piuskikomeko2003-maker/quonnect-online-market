import Link from "next/link";
import { LockKeyhole } from "lucide-react";

export const metadata = { title: "Privacy policy — Quonnect Market" };

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-teal-700">
        <LockKeyhole className="h-3.5 w-3.5" /> Your information is protected
      </p>
      <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-navy">Privacy policy</h1>
      <p className="mt-2 text-sm text-muted">Last updated 27 November 2026 · Quonnect Market and Quonnect Vendor App.</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink">
        <section>
          <h2 className="font-display text-xl font-bold text-navy">What we collect</h2>
          <p className="mt-2 text-muted">
            Your email, name and phone number when you create a shared Quonnect account, plus the orders, addresses and
            messages you choose to create. Passwords are handled by Supabase Auth and are never stored by Quonnect.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-navy">Why we use it</h2>
          <p className="mt-2 text-muted">
            To sign you in on both surfaces, process and deliver orders, protect payments through escrow, and keep you
            updated about stalls you follow. With your consent, we may also share market offers and product drops.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-navy">Your choices</h2>
          <p className="mt-2 text-muted">
            You can change your location, opt out of marketing, remove saved addresses and request a copy or deletion of
            your data by emailing us. Vendor transaction records may be retained where law requires it.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-navy">Security</h2>
          <p className="mt-2 text-muted">
            Sessions are encrypted in transit, access is constrained by row-level security, and only the services needed
            to run the market can read your data.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-navy">Contact</h2>
          <p className="mt-2 text-muted">
            Reach our privacy team at{" "}
            <a href="mailto:privacy@quonnect.ug" className="font-semibold text-teal-700 underline">
              privacy@quonnect.ug
            </a>
            .
          </p>
        </section>
      </div>

      <Link href="/register" className="mt-10 inline-flex rounded-lg bg-auth-teal px-4 py-2.5 text-xs font-bold text-white hover:bg-auth-teal-dark">
        Back to sign in
      </Link>
    </div>
  );
}
