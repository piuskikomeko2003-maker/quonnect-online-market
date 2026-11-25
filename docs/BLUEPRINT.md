# Quonnect Market — Product & Technical Blueprint

**Version:** 1.0 · **Scope:** Multi-vendor marketplace for Quonnect Market Day (Uganda)
**Status:** Product architecture + working front-end prototype
**Companion prototype:** this repository (Next.js 16 · React 19 · Tailwind v4)

---

## 0. Executive summary

Quonnect Market is a multi-vendor marketplace where independent Ugandan vendors run digital stalls and shoppers buy from several sellers in one protected checkout. The product combines the discovery and trust language of eBay with a Market Day rhythm: a live event, vendor storytelling, escrow-protected payments, and fulfilment that respects how Uganda actually buys — boda-boda, pickup at a physical stall, or nationwide courier.

The commercial promise is simple:

> **Buy from any stall. Pay once. The money waits in escrow until it arrives.**

The platform earns a flat **8% commission** on item subtotals (configurable by super admin), passes delivery fees through to vendors in full, and charges no listing fee. Vendors are paid automatically when buyers confirm delivery (or 48 hours after a tracked delivery with no dispute).

Three buying formats coexist per listing:

| Format | Buyer action | Seller control | Payment timing |
|---|---|---|---|
| **Buy It Now** | Pay the listed price | Always available | Captured immediately into escrow |
| **Make an Offer** | Send a private price; seller accepts, counters or declines | Per listing | Captured only when buyer checks out the accepted price |
| **Auction** | Place a bid above the minimum increment before close | Per listing, optional | Winner pays at close, into escrow |

### Product principles

1. **Trust is the conversion feature.** Escrow status is visible on every product, cart, order and seller page — not buried in a policy page.
2. **One basket, many sellers.** Never make the buyer create a separate account or checkout per stall. Grouping is a presentation and settlement concern, not a buyer burden.
3. **The vendor is a person, not a SKU.** Stalls have names, faces, stories, followers, trust scores and direct messaging.
4. **Fulfilment is first-class.** Pickup + QR/PIN, boda dispatch and nationwide shipping are modelled as separate delivery methods with their own fees, SLAs and tracking.
5. **Every state change is explainable.** Each order transition emits a buyer notification, a seller task and an escrow ledger effect.
6. **Mobile-first, data-light.** Thumb-friendly targets, compressed images, optimistic UI, and graceful behaviour on intermittent connections.

---

## 1. Core platform features & marketplace mechanics

### 1.1 Homepage & discovery

**Goal:** get a first-time buyer from "what is this?" to a relevant product in under 15 seconds.

| Module | Behaviour | Conversion intent |
|---|---|---|
| **Hero** | Brand promise, live Market Day countdown, prominent search, "Shop the market" + "Open your stall" | Establish category and trust; dual audience |
| **Search with autocomplete** | Debounced suggestions across products, stalls, categories and cities; keyboard and screen-reader navigable; recent searches; typo tolerance in production | Remove blank-page anxiety; shorten path to SKU |
| **Category navigation** | 8 categories with counts and icons, horizontally scrollable on mobile | Browse behaviour for users who do not know what to type |
| **Live Market Day deals** | Curated, time-boxed deals with countdown, "Deal of the day", vendor-funded promo code | Scarcity + loss aversion |
| **Trending stalls** | Top stalls by followers/rating, with follow button and product count | Social proof; relationship building |
| **Personalised feed** | "Because you follow X" + trending fallback; updated from views, watchlist and follows | Relevance; increases return visits |
| **Auctions closing soon** | Live countdown, current bid, bid count | Urgency, competitive arousal |
| **Trust strip** | Escrow, boda/nationwide, MoMo/card, 14-day returns | Risk reversal above the fold |
| **Seller CTA band** | Commission, payout promise, "Open your stall" | Supply acquisition |

**Personalisation model (production):** last 90 days of views, watchlist, follows, purchases and search terms → item-to-item collaborative filtering blended with recency and local availability. Cold start = trending + city + Market Day editorial. Keep a transparent "Why am I seeing this?" control.

**Search architecture:** Postgres full-text is sufficient at MVP (tsvector + trigram). At scale, move to Meilisearch/Typesense for typo tolerance, synonyms ("matooke" ↔ "banana"), faceting and instant search. Every product document includes vendor name, city, category, price, condition, delivery modes, rating and stock.

### 1.2 Dual buying formats

**Buy It Now**
- Price is fixed; quantity stepper respects stock.
- `Buy It Now` adds the configured variant to cart and jumps to checkout for that stall (or the unified checkout if the buyer chooses).
- Stock is reserved for 15 minutes when checkout starts.

**Make an Offer**
- Entry point: product page secondary CTA, plus badge "Make an offer".
- Buyer picks an amount and optional note. System validates 1,000 ≤ offer ≤ list price.
- Seller has 24 hours to **Accept**, **Counter** (with a new amount) or **Decline**.
- Accepted offer becomes a price-locked cart line (`offerId`, `unitPrice = agreed price`) valid for 24 hours, then expires.
- Countered offer can be accepted by the buyer in one tap.
- Every accepted offer is still escrow-protected; commission is calculated on the agreed price.

**Auction**
- Seller sets starting bid, minimum increment, close time.
- Bids must be ≥ current + increment; buyer's maximum is held as an authorisation (not captured).
- At close: highest bidder wins, payment captures into escrow; underbidder authorisations release.
- Anti-sniping: bids in the last 2 minutes extend the clock by 2 minutes (configurable).
- Notifications: outbid, auction ending soon, won, lost, seller sold.

**Rules matrix**

| Rule | Buy It Now | Offer | Auction |
|---|---|---|---|
| Stock reservation | 15 min at checkout | 24 h on acceptance | Winner only |
| Promo codes | Yes | Yes (on agreed price) | No |
| Commission base | Discounted subtotal | Agreed price | Hammer price |
| Cancellation | Before dispatch | Before dispatch | Winner 24 h to pay |

### 1.3 Digital vendor stalls

Each vendor gets a public storefront at `quonnect.ug/stall/{slug}` (or a custom domain later).

**Stall header**
- Cover banner + logo (custom colours), stall name, verified badge, tagline, location, rating, review count, follower count, member-since, trust score.
- Actions: **Follow stall**, **Message seller**, **Share stall**.
- Trust panel: trust score/100, item count, response rate, "all orders escrow protected".

**Stall body**
- Internal search and category chips.
- Vendor-funded promo banner (e.g. `NAKATO10`).
- Product grid with quick add, watchlist, "offers on", "auction" and pickup badges.
- Tabs: **Items**, **About**, **Reviews**, **Delivery**.
- About: story, badges (Top Rated, Handmade, Women-led), policies.
- Reviews: rating distribution, verified purchase markers, trust score explanation.
- Delivery: pickup, boda, courier availability and SLAs for that stall.

**Trust score (0–100)** — weighted composite, recalculated weekly:
`0.35 × on-time delivery + 0.25 × dispute-free rate + 0.15 × response rate + 0.15 × review rating + 0.10 × tenure/completion volume`, with penalties for cancellations and upheld claims. Score is explanatory, not a black box: buyers see the contributing factors.

**Stall customisation:** banner, logo, accent colour, tagline, bio, featured category order, pinned products, promo banner. Keep within brand guardrails so the marketplace still feels coherent.

### 1.4 Discovery edge cases

- Zero results → broaden suggestions, reset filters, show nearby categories.
- Out-of-stock → "Notify me" + similar items from the same stall.
- Inactive/suspended vendor → remove listings from search, keep order history readable.
- Price change between cart and checkout → block checkout, show a diff, require re-confirmation.
- Delivery method unavailable for one item in a group → recompute group method and show an explanation.

---

## 2. User accounts & onboarding

### 2.1 Roles & permissions

| Role | Capabilities |
|---|---|
| **Guest** | Browse, search, view stalls/products, add to cart locally; prompted to sign in at checkout |
| **Buyer** | Orders, addresses, watchlist, follows, offers, claims, notifications, messages, reviews |
| **Vendor** | Everything a buyer can do + seller hub: listings, stock, orders, offers, promos, analytics, messages, payout settings |
| **Super admin** | Vendor approval queue, disputes, commission settings, payout oversight, platform analytics, audit log |

Use role-based access control (RBAC) with server-side checks on every mutation. Never trust client role state.

### 2.2 Buyer account

- Phone-first registration with OTP (email optional for receipts).
- Saved addresses (label, recipient, phone, line 1, city, region, default flag).
- Watchlist with price-drop and "auction ending" alerts.
- Followed stalls with new-drop notifications.
- Order history with per-stall status, escrow state and receipts.
- Buyer protection claims with evidence upload.
- Notification preferences (SMS, email, in-app) per category.
- Review prompts after delivery; verified-purchase badge.

### 2.3 Vendor onboarding (KYC)

A five-step wizard with server-side validation and resumable progress:

1. **Business** — legal/trading name, owner name, phone, city, primary category, optional TIN.
2. **Identity** — NIN, National ID front/back, selfie/liveness. Verify against the national registry (Smile ID / NIRA integration in production). Store only the verification result + hashed reference; encrypt documents at rest; define a retention period.
3. **Stall branding** — slug (uniqueness checked), tagline, bio, cover banner, logo, accent, pickup location.
4. **Payout** — MTN MoMo, Airtel Money or bank. Verify account ownership matches the NIN name (name match + OTP or penny drop). Payouts are only enabled after approval.
5. **Review & submit** — summary, terms, commission acknowledgement, escrow policy.

**Approval flow:** `submitted → under_review → approved | rejected (reason) → resubmission allowed`. Target SLA: 1 business day. Approval creates the vendor profile, enables listings, and sends an SMS with the stall link. Rejections must include actionable reasons.

### 2.4 Vendor seller hub

| Area | Features |
|---|---|
| **Overview** | Released payouts, escrow pending, live listings, views; sales chart; "needs attention" tasks (pack orders, offers, low stock, unread messages) |
| **Listings** | Create/edit, emoji or photo gallery, price, stock, variants (size/colour), condition, category, delivery fees, offers toggle, publish/unpublish |
| **Orders** | Per-vendor sub-orders, buyer contact, items to pack, pickup code, tracking, status actions (pack → dispatch → delivered) |
| **Offers** | Accept / counter / decline, expiry countdown, negotiated price |
| **Promotions** | Vendor-funded codes: percent, max discount, minimum spend, active toggle |
| **Messages** | Buyer threads, response-rate tracking, quick replies |
| **Analytics** | Conversion funnel, revenue by category, top products, repeat buyers, payout projection |
| **Payouts** | Balance, released/pending, settlement history, payout account |

**Operational guardrails:** stock cannot go negative; price edits do not affect existing orders; deleting a listing archives it rather than breaking order history; order status transitions are validated server-side and audited.

### 2.5 Super admin panel

- **Vendor approval queue** with NIN status, payout ownership checks, documents, approve/reject + note.
- **Dispute resolution centre** — claim timeline, evidence, escrow amount, refund buyer or release to seller; all actions audited.
- **Commission settings** — rate (0–20%), effective date, per-category overrides later; applies to new orders only.
- **Payout oversight** — per-vendor gross, commission, released, pending; batch run and reconciliation.
- **Platform analytics** — GMV, take rate, escrow liability, active stalls, conversion, category mix, top stalls.
- **Content & safety** — listing moderation, banned keywords, vendor suspension.
- **Audit log** — actor, action, entity, before/after, IP, timestamp.

---

## 3. Multi-vendor cart architecture

### 3.1 The core problem

A buyer wants a matooke bunch from **Nakato Fresh**, body butter from **Amina Beauty**, and coffee from **Ssemakula Coffee**. Each vendor has different delivery options, different promo codes, different commission splits and a different payout destination. A naive cart would either force three checkouts or merge everything into an unallocatable blob.

Quonnect uses **one buyer cart** with **vendor-scoped settlement groups**.

### 3.2 Cart data model

```ts
Cart {
  id, buyerId, currency: "UGX", version, updatedAt
}
CartItem {
  id, cartId, listingId, variantId, qty,
  unitPriceSnapshot,          // listing price at add-time
  offerId?,                   // price-locked accepted offer
  addedAt, metadata
}
```

The vendor is **derived from the listing** (`listing.vendorId`), never trusted from the client. The cart is currency-single (UGX), so no FX complexity in v1.

**Line identity key:** `listingId + variantId + offerId`. Adding the same variant twice increments quantity; an accepted offer is always a distinct line.

### 3.3 Grouping algorithm

```
for each cartItem:
    vendorId = listing.vendorId
    group[vendorId].items.push(item)

for each group:
    subtotal      = Σ (unitPrice × qty)
    promo         = resolvePromo(group.vendorId, buyerCode)
    discount      = min(subtotal × promo.percent, promo.maxDiscount) if subtotal ≥ minSpend
    deliveryFee   = feeFor(group.items, group.deliveryMethod)
    commission    = round((subtotal − discount) × commissionRate)
    vendorPayout  = (subtotal − discount − commission) + deliveryFee
    buyerTotal    = subtotal − discount + deliveryFee
```

**Delivery fee rule:** one fee per stall group, equal to the highest applicable fee among its items (not the sum). This reflects a single rider/parcel per stall and avoids penalising multi-item baskets. Nationwide shipping may later use weight/zone bands.

**Promo rule:** promo codes are vendor-scoped. A code for Amina Beauty cannot discount Nakato produce. Platform-wide campaigns (e.g. free delivery over UGX 100,000) are applied as a separate platform-funded adjustment and must be ledgered distinctly.

**Rounding:** all amounts are integer UGX. Discounts and commission round half-up; any rounding remainder is assigned to the largest line so that `Σ line + delivery − discount = buyerTotal` exactly.

### 3.4 Cart UX contract

- Items are grouped visually under the stall name, logo, verified badge and follow button.
- Each group has its own **delivery selector** (pickup / boda / shipping), **promo input** and **stall total**.
- The buyer can **deselect whole stalls** (checkbox) — useful when one item is an afterthought.
- Two checkout paths:
  1. **Checkout all selected stalls** → one payment, one parent order, N vendor sub-orders.
  2. **Checkout this stall** → a separate payment and order for that vendor only.
- The sidebar always shows: items subtotal, delivery, discounts, buyer protection (included), "platform fee paid by seller", and the grand total.
- Fee transparency: never charge the buyer a hidden platform fee in v1; the 8% is deducted from the seller.

### 3.5 Checkout orchestration (production)

1. **Revalidate cart** — listing active, price unchanged, stock available, delivery available, promo valid.
2. **Reserve inventory** — per listing for 15 minutes (Redis TTL + DB row lock).
3. **Create parent order** in `pending_payment` with N `vendor_orders` each priced independently.
4. **Create payment intent** — amount = sum of vendor order totals; metadata includes parent order id; idempotency key = `checkout:{cartId}:{cartVersion}`.
5. **On payment webhook** — verify signature, mark parent paid, move each vendor order to `paid`, write escrow ledger entries, emit notifications.
6. **On failure/expiry** — release reservations, mark order `payment_failed`, leave cart intact.

**Why one payment but separate sub-orders?** The buyer gets a single MoMo/card prompt (low friction), while each vendor has an independently fulfilable, refundable and payable unit (correct settlement and disputes). Refunding one stall does not require reversing the whole basket.

### 3.6 Failure modes

| Failure | Handling |
|---|---|
| Price changed mid-checkout | Block, show old vs new, require explicit confirmation, recompute totals |
| Stock lost while paying | Refund that vendor's lines only (or whole order if payment not captured), notify buyer |
| Promo expired | Drop discount, show updated total before capture; never silently charge more after capture |
| Vendor suspended after payment | Cancel that vendor order, refund its share, keep other stalls moving |
| Duplicate webhook | Idempotency table on `payment_intent_id + event_id` |
| Partial refund | Ledger entry per vendor order; commission reversed proportionally |

---

## 4. Order lifecycle & escrow payment flow

### 4.1 Domain model

A **parent Order** represents the buyer's checkout. It contains one **VendorOrder** per stall. Each VendorOrder has its own status, shipment/pickup, payout and escrow hold. This is the key to multi-vendor correctness.

```
Order 1 ── n VendorOrder 1 ── n OrderItem
                 │
                 ├── Shipment or PickupPass
                 ├── EscrowHold
                 └── Payout
```

### 4.2 Status machine

```
pending_payment
      │ payment captured
      ▼
    paid  ──────────────► cancelled (payment failed / buyer cancel before pack)
      │ escrow_held
      ▼
  processing  ──────────► disputed ──► refunded | resolved
      │ packed
      ▼
  dispatched
      │ delivered
      ▼
   delivered
      │ buyer confirms (or 48h auto-release)
      ▼
  completed  (escrow released, payout queued)
```

Per-vendor transitions are validated. The parent order status is derived:

- All vendor orders completed → **Completed**
- Any disputed → **Disputed** (parent shows a warning, unaffected stalls continue)
- All delivered → **Awaiting confirmation**
- Any dispatched → **In transit**
- Any processing → **Processing**
- Otherwise → **Paid / escrow held**

### 4.3 Payment & escrow mechanics

**Capture:** the buyer pays the full parent total. The payment processor settles to the platform account. The platform records an **escrow liability** per vendor order — the money is not the platform's revenue and is not yet the vendor's.

**Split calculation (per vendor order):**

```
grossItems      = Σ orderItem(unitPrice × qty)
promoDiscount   = vendor-funded discount (capped)
commission      = round((grossItems − promoDiscount) × commissionRate)
deliveryFee     = selected delivery fee (pass-through)
vendorPayout    = grossItems − promoDiscount − commission + deliveryFee
buyerTotal      = grossItems − promoDiscount + deliveryFee
platformRevenue = commission
```

Commission is charged **after** the vendor-funded discount and **never** on delivery. Payment-processor fees are absorbed by the platform (configurable later).

**Ledger (double-entry, append-only):**

| Event | Debit | Credit |
|---|---|---|
| Payment captured | PSP clearing | Buyer escrow liability (per vendor order) |
| Delivery confirmed | Buyer escrow liability | Vendor payable + Commission revenue |
| Refund | Buyer escrow liability | PSP clearing (reverses commission) |
| Payout run | Vendor payable | Vendor MoMo/bank clearing |
| Chargeback | Vendor payable / platform loss | PSP clearing |

Never mutate a ledger row. Corrections are new entries. Every entry links to `order_id`, `vendor_order_id`, `payment_id` and an idempotency key.

**Release triggers:**
1. Buyer taps **Confirm delivery** (primary).
2. Auto-release 48 hours after a tracked `delivered` status with no open claim.
3. Admin resolution in favour of the seller.

**Freeze triggers:** buyer opens a claim, chargeback received, fraud flag, vendor suspension during an active order.

### 4.4 Buyer protection

- 14-day window from delivery to open a claim.
- Reasons: not as described, never delivered, damaged, wrong item, seller unresponsive.
- Escrow for that vendor order freezes immediately; unaffected stalls continue.
- Evidence: photos, chat transcript, tracking events.
- SLA: first response within 24 hours; resolution target 3 business days.
- Outcomes: full refund, partial refund, replacement, release to seller.
- Repeat fraudulent claimants and vendors are rate-limited / suspended.

### 4.5 Notifications from the lifecycle

Each transition emits an event to the notification service. The buyer receives SMS + in-app (+ email for receipts); the vendor receives in-app + SMS for new orders and offers. See §5.4 for the full matrix.

---

## 5. Fulfilment & how customers receive orders

### 5.1 Delivery methods

| Method | Buyer experience | Seller workflow | Fee model | Tracking |
|---|---|---|---|---|
| **Market Day pickup** | Choose pickup, get QR + 4-digit PIN | Prepare items, hold at stall until 6pm, scan QR at handover | Free (or small holding fee later) | Pickup pass status |
| **Boda-boda dispatch** | Same-city, 60–90 min window, rider calls | Pack, request rider, hand over, share OTP | Per listing / distance band | Rider status + OTP |
| **Nationwide courier** | 1–4 days depending on destination | Print waybill, hand to courier, upload tracking | Per listing / weight / zone | AWB + courier webhooks |

**Pickup pass details:** a signed, one-time token rendered as QR plus a human-readable code (e.g. `QM-PICK-4412`). The seller scans it in the seller hub; the server verifies signature, vendor match, order state and single use. PIN is the fallback. A successful scan sets the vendor order to `delivered` and starts the confirmation window. Screenshots of the QR are useless after first use.

**Boda dispatch:** integrate with a rider network (e.g. SafeBoda/Uber Connect or a Quonnect rider pool). Assign rider, share pickup/drop-off, track statuses (`assigned → picked_up → en_route → delivered`), require proof of delivery (photo or buyer OTP). Buyer can call the rider from the order page through a masked number.

**Nationwide shipping:** courier API or manual waybill entry at MVP. Vendor enters weight/dimensions; system chooses a fee band. Tracking webhooks update the order; if no scan within SLA, a task is raised.

### 5.2 Per-stall fulfilment

Because each stall ships independently, the buyer sees **one tracking/pickup block per vendor**. A basket can be "partially delivered": Amina's pickup is collected while Ssemakula's coffee is still in transit. Escrow releases per vendor, not per basket.

### 5.3 Delivery fees in the cart

- Fee is calculated **per vendor group**, using the selected method and the highest applicable item fee.
- Pickup = 0. Boda and shipping fees are set per listing by the vendor within platform min/max guardrails.
- Delivery fees are passed through to the vendor in full (`vendorPayout` includes delivery).
- If one item in a group cannot use the chosen method, the method is disabled for that group with an explanation and the next available method is preselected.

### 5.4 Notification matrix

| Event | Buyer SMS | Buyer in-app | Buyer email | Vendor in-app/SMS |
|---|---|---|---|---|
| Order placed / payment captured | ✅ "UGX X held in escrow" | ✅ | Receipt | ✅ New order |
| Payment failed | ✅ retry link | ✅ | — | — |
| Vendor processing | ✅ optional | ✅ | — | Task reminder |
| Dispatched / rider assigned | ✅ tracking + rider | ✅ | — | — |
| Out for delivery | ✅ | ✅ | — | — |
| Delivered | ✅ "Confirm to release" | ✅ | — | ✅ Awaiting confirmation |
| Pickup ready | ✅ QR/PIN + location + hours | ✅ pass | ✅ pass | ✅ Prepare |
| Auto-release in 24h | ✅ reminder | ✅ | — | — |
| Escrow released | ✅ receipt | ✅ | Receipt | ✅ Payout scheduled |
| Claim opened / updated / resolved | ✅ | ✅ | ✅ | ✅ |
| Offer received / accepted / countered / declined | — | ✅ | — | ✅ |
| Outbid / auction ending / won | ✅ | ✅ | — | ✅ |
| Payout sent | ✅ | ✅ | — | ✅ |

**Delivery infrastructure:** Africa's Talking (SMS), Resend/Postmark (email), in-app realtime via WebSocket/SSE or polling. Every notification is queued with retries, deduplication and a per-user channel preference. Templates are versioned and localised (English + Luganda later).

### 5.5 Operational SLAs

| Stage | Target | Escalation |
|---|---|---|
| Vendor packs after payment | 24 h | Reminder at 12 h, admin task at 24 h |
| Pickup ready before Market Day close | 6 pm event day | Buyer notified, next-day pickup option |
| Boda dispatch | 90 min in Kampala | Rider reassignment |
| Nationwide first scan | 24 h | Courier escalation |
| Claim first response | 24 h | Admin queue |
| Payout after release | 1 business day | Finance run |

---

## 6. Calls to action & conversion UX

CTAs are ranked by **commitment level**. Every page has exactly one primary CTA, one secondary path and low-commitment escapes (watch, follow, share). This prevents choice paralysis while keeping a path for buyers who are not ready.

### 6.1 Homepage

| CTA | Placement | Psychological purpose |
|---|---|---|
| **Shop the market** | Hero, lime, largest button | Clear primary action; low friction; no category commitment |
| **Open your stall** | Hero, secondary outline | Dual audience; supply-side acquisition |
| **Search** | Hero search bar | Self-directed discovery; reduces navigation cost |
| **See all 18 deals** | Live Market Day card | Scarcity + completeness ("don't miss one") |
| **View all deals** | Section header | Browse intent |
| **Visit stall** | Trending stall cards | Relationship building; social proof |
| **+ Follow** | Stall card | Micro-commitment; enables future re-engagement |
| **Shop fixed price / Find offers / See live auctions** | Three-format cards | Educates choice architecture; anchors formats |
| **Open your stall** | Seller band | Reciprocity: platform shows value first |

### 6.2 Product page

| CTA | Placement | Purpose |
|---|---|---|
| **Buy It Now · UGX X** | Primary, full width, above fold | One-tap intent; shows exact price including quantity |
| **Add to cart** | Secondary, equal width | Lower commitment for multi-stall shoppers |
| **Make an offer** | Secondary/tertiary | Price control; reduces abandonment on price-sensitive items |
| **Place a bid · UGX X** | Auction primary | Competitive action with minimum increment shown |
| **Add to watchlist** | Image top-right + text button | Loss aversion; future alerts |
| **Follow** | Seller card | Relationship; "following" state gives consistency |
| **Visit stall** | Seller card | Discovery expansion |
| **Ask** | Seller card | Reduces uncertainty before purchase |
| **Share listing** | Utility row | Social proof and referral |
| **See seller reviews** | Under title | Trust before price comparison |
| **Confirm bid / Send offer** | Modal primary | Commitment with exact amount repeated |

**Micro-copy rules:** show the exact amount on every money CTA; never use "Submit". Reinforce escrow next to the primary action. Show stock scarcity only when true ("Only 3 left"). Show "Free Market Day pickup" when available.

### 6.3 Stall page

| CTA | Placement | Purpose |
|---|---|---|
| **Follow stall** | Hero, lime | Commitment + future drops |
| **Message seller** | Hero, outline | Human connection; pre-purchase reassurance |
| **Share stall** | Hero, outline | Advocacy |
| **Items / About / Reviews / Delivery** | Sticky tabs | Information architecture; trust building |
| **Search this stall** | Sticky bar | In-store search behaviour |
| **Category chips** | Above grid | Narrowing without leaving the stall |
| **Quick add** | Product card hover/tap | Reduces steps |
| **Visit stall** | From product pages | Deep-link into the storefront |
| **Open your stall** | Directory footer | Supply acquisition |

### 6.4 Cart

| CTA | Placement | Purpose |
|---|---|---|
| **Checkout N stalls** | Summary sidebar, dark primary | Single decision; total is explicit |
| **Checkout this stall** | Each vendor group footer | Escape hatch for urgency; preserves multi-vendor flexibility |
| **Apply** | Promo input per stall | Reward for hunting; vendor-funded |
| **Follow** | Group header | Relationship at the moment of highest intent |
| **Remove** | Line item | Control; avoids support tickets |
| **Select all stalls** | Top of list | Efficiency for large baskets |
| **Start shopping** (empty state) | Centre | Recover abandoned empty cart |
| **See Market Day deals** (empty state) | Secondary | Alternative path |

### 6.5 Vendor dashboard

| CTA | Placement | Purpose |
|---|---|---|
| **New listing** | Header, primary | Core value creation |
| **Publish listing** | Modal primary | Commitment with commission reminder |
| **Start packing / Mark dispatched / Mark delivered** | Order row | Operational momentum; next action always visible |
| **Accept offer** | Offer card, lime | Revenue realisation |
| **Counter** | Offer card, outline | Preserve margin without losing the sale |
| **Decline** | Offer card, quiet | Clear control |
| **Create code** | Promotions header | Growth lever |
| **Reply** | Message composer | Response-rate protection |
| **View my stall** | Header, outline | Pride/ownership; QA |
| **Open full queue / View all** | Section links | Depth without clutter |

### 6.6 Admin

| CTA | Purpose |
|---|---|
| **Approve stall / Reject** | Supply activation with accountability |
| **Refund buyer / Resolve for seller** | Dispute resolution with explicit consequences |
| **Save commission** | Economic control |
| **Open full queue** | Operational depth |

### 6.7 CTA design system

- One primary per viewport section; primary = deep teal or lime on dark; secondary = outline.
- Minimum 44×44 px touch target; 12–16 px vertical padding; full-width on mobile for money actions.
- Loading states ("Holding payment…") and disabled states with reasons.
- Confirmation animations and toasts after every irreversible action.
- Never place two money CTAs of equal visual weight side by side on mobile.

---

## 7. Technical architecture (production blueprint)

### 7.1 Stack

| Layer | Recommendation | Why |
|---|---|---|
| Frontend | Next.js 16 App Router, React 19, TypeScript, Tailwind v4 | SSR/SEO for products, fast client transitions, strong DX |
| API | Next.js route handlers / tRPC or REST service layer | Co-located with frontend at MVP; extract services later |
| Database | PostgreSQL 16 (Neon/Supabase/RDS) + Drizzle ORM | Relational integrity for orders/ledger; JSONB for flexible metadata |
| Cache/queues | Redis (Upstash) + BullMQ/Inngest/QStash | Stock reservations, idempotency, notifications, payout batches |
| Search | Postgres FTS → Meilisearch/Typesense | Instant search, typo tolerance, facets |
| Storage | S3/Cloudflare R2 + image CDN | Product photos, KYC docs (private bucket) |
| Auth | Auth.js or Clerk, phone OTP; RBAC claims | Vendor/admin separation; session security |
| Payments | MTN MoMo, Airtel Money, Flutterwave/DPO for cards | Local rails first |
| KYC | Smile ID / NIRA integration | NIN + liveness |
| SMS/email | Africa's Talking, Resend | Local delivery, templates |
| Observability | Sentry, OpenTelemetry, structured logs, uptime checks | Debug payment/fulfilment issues |
| Analytics | PostHog/GA4 + warehouse events | Funnel and cohort analysis |

### 7.2 Core schema (abridged)

```sql
-- Identity & vendors
users (id, phone, email, name, role, phone_verified_at, created_at)
vendor_profiles (id, user_id, slug, name, tagline, bio, city, banner_url, logo_url,
                 trust_score, rating_avg, review_count, follower_count,
                 status, approved_at, commission_override)
vendor_documents (id, vendor_id, type, file_key, status, verified_at, retention_until)
payout_accounts (id, vendor_id, method, provider, account_name, account_ref_masked, verified_at)

-- Catalogue
categories (id, parent_id, name, slug, icon)
listings (id, vendor_id, title, description, category_id, condition, price_minor,
          currency, status, accepts_offers, auction_enabled, created_at)
listing_variants (id, listing_id, sku, size, colour, price_minor, stock, weight_g)
listing_media (id, listing_id, url, sort_order, alt)
inventory_reservations (id, listing_id, variant_id, qty, cart_id, expires_at)

-- Buying
carts (id, buyer_id, version, updated_at)
cart_items (id, cart_id, listing_id, variant_id, qty, unit_price_minor, offer_id)
offers (id, listing_id, buyer_id, amount_minor, status, counter_amount_minor,
        expires_at, created_at)
auctions (id, listing_id, starts_at, ends_at, start_bid_minor, increment_minor, status)
bids (id, auction_id, buyer_id, amount_minor, status, created_at)

-- Orders & money
orders (id, buyer_id, status, total_minor, payment_method, address_snapshot,
        protection_until, created_at)
vendor_orders (id, order_id, vendor_id, subtotal_minor, discount_minor,
               delivery_fee_minor, commission_minor, payout_minor,
               delivery_method, status, escrow_state, released_at)
order_items (id, vendor_order_id, listing_id, variant_id, qty, unit_price_minor,
             title_snapshot, variant_snapshot, image_url)
payments (id, order_id, provider, provider_ref, amount_minor, status, captured_at)
escrow_holds (id, vendor_order_id, amount_minor, state, released_at)
ledger_entries (id, account, direction, amount_minor, order_id, vendor_order_id,
                event, idempotency_key, created_at)
payouts (id, vendor_id, amount_minor, method, status, provider_ref, paid_at)

-- Fulfilment
shipments (id, vendor_order_id, method, courier, tracking_code, status, delivered_at)
pickup_passes (id, vendor_order_id, token_hash, pin_hash, redeemed_at)

-- Engagement & governance
watchlists (buyer_id, listing_id)
follows (buyer_id, vendor_id)
reviews (id, order_item_id, buyer_id, vendor_id, rating, body, status)
promotions (id, vendor_id, code, percent, max_discount_minor, min_spend_minor, active)
claims (id, vendor_order_id, reason, detail, status, resolution, amount_minor)
notifications (id, user_id, channel, template, payload, status, sent_at)
messages (id, vendor_id, buyer_id, sender_id, body, read_at)
audit_logs (id, actor_id, action, entity, entity_id, before, after, ip, created_at)
commission_settings (id, rate_bps, effective_from, created_by)
```

All money is stored as integer **minor units** (UGX has no cents, so integer shillings). Never use floats.

### 7.3 API surface (abridged)

```
GET    /api/search?q=&category=&format=&price=&city=&sort=
GET    /api/listings/:id
GET    /api/stalls/:slug
POST   /api/cart/items                 { listingId, variantId, qty, offerId? }
PATCH  /api/cart/items/:id             { qty }
DELETE /api/cart/items/:id
POST   /api/cart/promos                { vendorId, code }
POST   /api/checkout/quote             → per-vendor totals, validation warnings
POST   /api/checkout                   → orderId + paymentIntent
POST   /api/webhooks/payments          (signed, idempotent)
POST   /api/offers                     { listingId, amount, note }
POST   /api/offers/:id/accept|counter|decline
POST   /api/auctions/:id/bids
POST   /api/orders/:id/vendor-orders/:vid/confirm
POST   /api/orders/:id/vendor-orders/:vid/claims
POST   /api/vendor/listings
PATCH  /api/vendor/listings/:id
POST   /api/vendor/orders/:id/status   { processing|dispatched|delivered }
POST   /api/vendor/promotions
GET    /api/vendor/analytics?range=7d
POST   /api/admin/vendors/:id/approve|reject
POST   /api/admin/claims/:id/resolve
PATCH  /api/admin/commission
GET    /api/admin/metrics
```

**Conventions:** cursor pagination; idempotency keys on all money mutations; optimistic concurrency via version fields; RFC 7807 problem responses; OpenAPI/typed clients; server-side authorisation on every endpoint.

### 7.4 Security & compliance

- Auth: httpOnly, secure, same-site cookies; short-lived access + rotating refresh; phone OTP rate limits; device/session management.
- RBAC + row-level ownership checks. Vendors can only read their own vendor orders; buyers only their own orders.
- Payment webhooks: signature verification, replay protection, idempotency table.
- PCI: never store card numbers; use hosted fields/redirect; scope minimisation.
- PII: NIN and ID documents encrypted at rest (KMS), private bucket, short-lived signed URLs, retention policy, access audit.
- Input validation with Zod on every mutation; output encoding; CSP; rate limiting; bot protection on OTP and checkout.
- Fraud: velocity limits, mismatched payout names, repeated claims, chargeback monitoring, manual review queue.
- Uganda specifics: NIN verification, mobile money MSISDN validation, VAT treatment (confirm with a tax advisor), data protection registration.
- Backup/DR: point-in-time recovery, ledger export, daily reconciliation with PSP and payout provider.

### 7.5 Performance & SEO

- Product/stall pages server-rendered with structured data (`Product`, `Offer`, `AggregateRating`, `BreadcrumbList`).
- Image CDN with responsive `srcset`, AVIF/WebP, lazy loading below the fold.
- Cache public catalogue at the edge; never cache cart/checkout/order views.
- Sitemaps for stalls and listings; canonical URLs; clean slugs (`/stall/nakato-fresh`).
- Core Web Vitals budgets: LCP < 2.5 s on 3G-fast, CLS < 0.1, INP < 200 ms.
- Realtime updates for order status via SSE; polling fallback.

### 7.6 Accessibility

- WCAG 2.2 AA targets: contrast, focus-visible, semantic landmarks, labelled inputs, error identification, reduced-motion support.
- All icon-only buttons have accessible names.
- Modals trap focus and restore it on close.
- Color is never the only signal (status uses text + icon + color).
- Prices and quantities exposed in accessible text, not only visually.

---

## 8. Analytics & success metrics

**North-star:** weekly escrow-protected GMV from repeat buyers.

| Funnel | Metric | Target (first 90 days) |
|---|---|---|
| Acquisition | Weekly active buyers | +20% MoM |
| Discovery | Search → product view | ≥ 35% |
| Product | Product → add to cart | ≥ 9% |
| Cart | Cart → checkout start | ≥ 55% |
| Checkout | Checkout → paid | ≥ 70% |
| Marketplace | Multi-stall basket share | ≥ 25% |
| Fulfilment | On-time delivery | ≥ 92% |
| Trust | Dispute rate | < 2.5% of orders |
| Trust | Escrow auto-release rate | ≥ 80% |
| Vendor | New vendor activation (first listing in 7 days) | ≥ 60% |
| Vendor | 30-day vendor retention | ≥ 75% |
| Economics | Take rate | 8% (configurable) |
| Support | Claim first response | < 24 h |

**Event taxonomy:** `search_submitted`, `product_viewed`, `offer_sent`, `bid_placed`, `cart_item_added`, `promo_applied`, `checkout_started`, `payment_captured`, `vendor_order_status_changed`, `pickup_redeemed`, `delivery_confirmed`, `claim_opened`, `payout_released`. Include vendor, category, price band, delivery method and basket size for cohort analysis.

---

## 9. Delivery roadmap

### Phase 0 — Prototype (this repository)
- Full clickable front end with seed data and localStorage persistence.
- Discovery, product, stall, cart, checkout, orders, account, vendor hub, admin, onboarding, login.
- Working offer/bid/escrow simulations and demo status controls.
- No real auth, payments, KYC, inventory locks or server persistence.

### Phase 1 — MVP (8–10 weeks)
- Postgres schema + auth + phone OTP.
- Real listings, cart, orders and escrow ledger.
- MTN/Airtel collections + sandbox webhooks.
- Vendor onboarding + admin approval.
- Pickup passes (QR/PIN) + boda manual dispatch.
- SMS notifications at key events.
- Basic analytics and audit log.

### Phase 2 — Market Day scale (6–8 weeks)
- Nationwide courier integration + tracking.
- Offers/auctions with expiry jobs and anti-sniping.
- Vendor analytics, promotions, payouts batches.
- Claims workflow + admin resolution.
- Search upgrade (Meilisearch), recommendations, SEO.
- Fraud rules, reconciliation, observability dashboards.

### Phase 3 — Growth
- Vendor subscriptions/featured placements.
- Loyalty and referrals.
- Same-day logistics partnerships.
- Multi-language (Luganda), USSD/low-data channels.
- Category expansion and regional marketplaces.

---

## 10. Risks & mitigations

| Risk | Impact | Mitigation |
|---|---|---|
| Payment provider downtime | No sales | Multiple rails, retry queue, clear fallback messaging |
| Fake vendors / KYC fraud | Buyer harm, regulatory risk | NIN + liveness + payout name match, manual review, listing moderation |
| Fulfilment delays | Disputes, churn | Per-stall SLAs, reminders, auto-refund after breach, courier scorecards |
| Escrow accounting errors | Financial loss | Double-entry ledger, idempotency, daily reconciliation, immutable audit |
| Promo abuse | Margin loss | Vendor-scoped codes, caps, min spend, per-buyer usage limits |
| Cart price/stock races | Wrong charges | Revalidation + reservations + explicit reconfirmation |
| Multi-vendor partial failure | Confusing UX | Per-vendor sub-orders and statuses, partial refunds, clear messaging |
| Mobile data costs | Drop-off | Image compression, skeleton states, offline-tolerant cart |
| Trust cold start | Low conversion | Seed curated vendors, editorial Market Day, verified badges, reviews |

---

## 11. Prototype → production mapping

| Capability | In this repo | Production requirement |
|---|---|---|
| Discovery / search / filters | Fully client-side over seed data | Server search index, pagination, personalisation |
| Product / stall pages | Fully built, SEO-ready routes | API data, image uploads, review moderation |
| Cart | Fully working, grouped by vendor, per-stall delivery + promos | Server cart, inventory reservations, price revalidation |
| Offers / auctions | Working local state + vendor responses | Expiry jobs, authorisations, anti-sniping, notifications |
| Checkout | Working quote + order creation + escrow simulation | PSP integration, webhook verification, ledger, idempotency |
| Order lifecycle | Per-vendor statuses, tracking, pickup QR/PIN, claims, release | Courier/rider webhooks, auto-release job, evidence storage |
| Accounts | Local session, watchlist, follows, addresses, offers, claims | Auth, OTP, RBAC, server persistence |
| Vendor onboarding | 5-step wizard with simulated NIN verification | Smile ID/NIRA, document storage, approval SLA |
| Seller hub | Listings, stock, orders, offers, promos, messages, analytics | Real persistence, permissions, payout ledger |
| Admin | Approvals, disputes, commission, payouts | Audit log, scheduled payouts, reconciliation |
| Notifications | In-app toasts + seeded alert centre | SMS/email/in-app queue with templates and preferences |

**Demo notes:** state persists in `localStorage` under `quonnect-market-v3`; use the browser console to clear it. Buyer/vendor/admin demo accounts are available on `/login`. The seller hub and admin panel are open in prototype mode for review.

---

## 12. Acceptance criteria (abridged)

**Cart**
- [ ] Items from 3 stalls appear in 3 groups with correct vendor identity.
- [ ] Each group has independent delivery selection and promo application.
- [ ] Deselecting a group removes it from the checkout total but not from the cart.
- [ ] "Checkout all" creates one payment and 3 vendor sub-orders.
- [ ] "Checkout this stall" creates one payment for only that vendor.

**Escrow**
- [ ] Capture creates an escrow hold per vendor order, not platform revenue.
- [ ] Confirming one vendor releases only that vendor's payout and commission.
- [ ] A claim freezes only the affected vendor order.
- [ ] Refund reverses commission proportionally.
- [ ] Duplicate payment webhooks produce no duplicate ledger entries.

**Fulfilment**
- [ ] Pickup pass is single-use and vendor-scoped; screenshot reuse fails.
- [ ] Boda and courier transitions each emit the right notification.
- [ ] Late dispatch raises a vendor task and notifies the buyer.
- [ ] Auto-release runs 48h after tracked delivery with no claim.

**Onboarding**
- [ ] Vendor cannot publish until NIN and payout name match.
- [ ] Rejected application can be corrected and resubmitted.
- [ ] Approval sends the stall link and unlocks listing creation.

**Accessibility & performance**
- [ ] All interactive controls keyboard reachable with visible focus.
- [ ] Product pages pass structured-data validation.
- [ ] LCP < 2.5s on a mid-range Android device over 3G-fast.

---

*This blueprint is intentionally implementation-agnostic where it matters (payment provider, courier, KYC vendor) and specific where correctness matters (money, escrow, per-vendor order state, ledger). The prototype in this repository demonstrates every buyer-facing flow and the seller/admin control surfaces described above.*
