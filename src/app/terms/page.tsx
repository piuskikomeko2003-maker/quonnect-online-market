import Link from "next/link";
import { ShieldCheck } from "lucide-react";

export const metadata = { title: "Terms of use — Quonnect Market" };

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <p className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1.5 text-[10.5px] font-bold uppercase tracking-[0.16em] text-teal-700">
        <ShieldCheck className="h-3.5 w-3.5" /> Quonnect Market
      </p>
      <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-navy">Terms of use</h1>
      <p className="mt-2 text-sm text-muted">Last updated 27 November 2026 · Applies to quonnect.ug and the Quonnect Vendor App.</p>

      <div className="mt-8 space-y-6 text-sm leading-relaxed text-ink">
        <section>
          <h2 className="font-display text-xl font-bold text-navy">1. One account, two surfaces</h2>
          <p className="mt-2 text-muted">
            Your Quonnect account is shared between the online market and the Quonnect Vendor App. You are responsible
            for keeping your password private and for activity that happens under your account.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-navy">2. Buying and selling</h2>
          <p className="mt-2 text-muted">
            Vendors are independent businesses. Quonnect provides the marketplace, checkout and escrow coordination.
            Product descriptions, stock and delivery promises remain the vendor&apos;s responsibility.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-navy">3. Age and consent</h2>
          <p className="mt-2 text-muted">
            You must be an adult to create an account or place an order. By continuing through sign-in you confirm that
            you meet this requirement and accept these terms.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-navy">4. Marketing preferences</h2>
          <p className="mt-2 text-muted">
            We may use your contact details to share market updates. You can opt out at any time from your account
            settings or from the unsubscribe link in any message.
          </p>
        </section>
        <section>
          <h2 className="font-display text-xl font-bold text-navy">5. Contact</h2>
          <p className="mt-2 text-muted">
            Questions about these terms? Email{" "}
            <a href="mailto:hello@quonnect.ug" className="font-semibold text-teal-700 underline">
              hello@quonnect.ug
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
