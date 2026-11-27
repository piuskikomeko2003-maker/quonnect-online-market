> **⚠ Phase 1 update (27 Nov 2026):** This document describes the original localStorage prototype and is kept for historical context. The live implementation now uses Supabase Auth + Postgres + RLS + Realtime. For the current data model, screens and operations read [`PHASE1_AUDIT.md`](PHASE1_AUDIT.md), [`PHASE1_REPORT.md`](PHASE1_REPORT.md), [`CRUD_CHECKLIST.md`](CRUD_CHECKLIST.md) and [`PHASE2_HANDOFF.md`](PHASE2_HANDOFF.md). `src/data/seed.ts` has been removed and replaced by `supabase/seed.sql` + the data layer in `src/lib/data/`.

# Quonnect Market — System & Data Documentation

> **What this is:** a working front-end prototype of a multi-vendor, escrow-protected marketplace for Uganda. It has **no server, no API routes, no database driver, and no real payments**. The "database" is a single `localStorage` JSON document; the "pipeline" is React state + seed constants.
>
> **Companion documents:** [`BLUEPRINT.md`](./BLUEPRINT.md) (product + production architecture), [`../README.md`](../README.md) (routes, demo guide, design tokens).
>
> **Verified against source:** `src/types/market.ts`, `src/data/seed.ts`, `src/components/providers/MarketplaceProvider.tsx`, `src/lib/cart.ts`, and all route/page components. TypeScript compiles clean (`npx tsc --noEmit`).

---

## 1. System at a glance

| Layer | What exists today | What does **not** exist |
|---|---|---|
| UI | Next.js 16 App Router pages + React 19 client components | Server-rendered catalogue data |
| State | One React context (`MarketplaceProvider`) | Redux/Zustand/React Query |
| Persistence | `localStorage["quonnect-market-v3"]` (one JSON blob) | Postgres, Prisma/Drizzle, migrations |
| API | None | `/api/*` route handlers, webhooks, auth |
| Payments | Simulated status text + escrow flags | MTN/Airtel/card collection, ledger |
| Auth | Demo role switch (`login`) | OTP, sessions, RBAC enforcement |
| Search | Client-side `.filter()` over 28 products | FTS/Meilisearch, pagination |
| Files | `/public` static assets + remote image URLs | Uploads, S3/R2 |

**Stack:** Next.js `16.4.6`, React `19.3.0`, TypeScript 5 (`strict`), Tailwind CSS v4 via `@tailwindcss/postcss`, `lucide-react`, `clsx` + `tailwind-merge` (`cn`). `next.config.ts` is empty; there are no environment variables or external services.

### Route → component map

| Route | Entry file | Main component | Reads from store | Writes to store |
|---|---|---|---|---|
| `/` | `src/app/page.tsx` | inline homepage | products, vendors, following, watchlist, countdown | cart, watch, follow |
| `/search` | `src/app/search/page.tsx` | `market/SearchPage.tsx` | allProducts, allVendors | cart |
| `/stalls` | `src/app/stalls/page.tsx` | inline | allVendors, allProducts | follow (cards) |
| `/stall/[slug]` | `src/app/stall/[slug]/page.tsx` | `stall/VendorStallPage.tsx` | vendor by slug, products, reviews, promos | follow, message |
| `/product/[id]` | `src/app/product/[id]/page.tsx` | `product/ProductPage.tsx` | product, vendor, reviews, bids | cart, watch, follow, offer, bid, message |
| `/cart` | `src/app/cart/page.tsx` | `cart/CartPage.tsx` | cartGroups, promos | qty, remove, promo selection, checkout intent |
| `/checkout` | `src/app/checkout/page.tsx` | `checkout/CheckoutPage.tsx` | cartGroups, addresses, promos, user | address, **order** |
| `/orders` | `src/app/orders/page.tsx` | `orders/OrdersPage.tsx` | orders, claims | — |
| `/orders/[id]` | `src/app/orders/[id]/page.tsx` | `orders/OrderDetailPage.tsx` | order, claims | status advance (demo), confirm delivery, open claim |
| `/account` | `src/app/account/page.tsx` | `account/AccountPage.tsx` | user, orders, offers, watchlist, following, addresses, claims, notifications, messages | address CRUD, accept counter, buy offer, message, mark read |
| `/sell` | `src/app/sell/page.tsx` | inline marketing | — | — |
| `/sell/onboarding` | `src/app/sell/onboarding/page.tsx` | `onboarding/VendorOnboarding.tsx` | — | **vendor application** |
| `/vendor` | `src/app/vendor/page.tsx` | `vendor/VendorHub.tsx` | products, orders, offers, promos, messages | listings, stock, offers, promos, messages, fulfilment |
| `/admin` | `src/app/admin/page.tsx` | `admin/AdminPanel.tsx` | orders, applications, claims, commission | approve/reject, resolve claim, commission |
| `/login` | `src/app/login/page.tsx` | inline | user | **session (role)** |

All pages after `layout.tsx` are inside `MarketplaceProvider`, so `useMarket()` is available everywhere.

---

## 2. Runtime architecture

```mermaid
flowchart TD
  subgraph Bundle["Build-time module constants"]
    S[seed.ts<br/>VENDORS · PRODUCTS · PROMOS<br/>REVIEWS · ORDERS · CLAIMS · APPLICATIONS]
    T[types/market.ts]
    C[lib/cart.ts<br/>grouping + money math]
  end

  subgraph Browser["Browser runtime"]
    LS[(localStorage<br/>quonnect-market-v3)]
    P[MarketplaceProvider<br/>single MarketState + actions]
    D[Derived selectors<br/>allProducts · cartGroups · currentBid]
    UI[Pages & components<br/>useMarket]
  end

  S --> P
  LS -->|loadState on mount| P
  P -->|useEffect serialise whole state| LS
  P --> D
  D --> UI
  UI -->|actions| P
  C --> P
  C --> UI
```

### Layer responsibilities

| File | Responsibility |
|---|---|
| `src/types/market.ts` | Domain contracts: `Vendor`, `Product`, `CartLine`, `Order`/`VendorOrderGroup`, `Offer`, `Bid`, `Claim`, `PromoCode`, `Address`, `Message`, `Notification`, `VendorApplication`, `UserSession`. |
| `src/data/seed.ts` | Immutable demo catalogue + starting state. Also exports `COMMISSION_RATE = 0.08`, `CATEGORIES`, `CATEGORY_OPTIONS`. |
| `src/lib/cart.ts` | Pure functions: `formatUGX`, `groupCartByVendor`, `deliveryFeeFor`, `methodAvailable`, `discountFor`, `groupTotals`, `cartCount`. |
| `src/lib/utils.ts` | `cn`, `timeAgo`, `formatDate`, `initials`, `uid`. |
| `src/components/providers/MarketplaceProvider.tsx` | The entire application store: state shape, hydration, persistence, every CRUD action, toasts, notification side-effects. |
| `src/components/ui/primitives.tsx` | `Button`, `Badge`, `Stars`, `Field`, `Modal`, `EmptyState`, `inputClass`. |
| `src/components/market/ProductArt.tsx` | Image if `product.image` exists, otherwise a typographic monogram (emoji-free). |
| `src/components/market/CategoryGlyph.tsx` | Lucide icon per category id. |

---

## 3. The data pipeline (read path, write path, persistence)

### 3.1 Three tiers of data

1. **Tier 0 — Bundled constants** (`seed.ts`): compiled into both server and client bundles. Never mutated. Contains 8 vendors, 28 products, 9 categories (including `all`), 5 promos, 14 reviews, 4 offers, 3 applications, 2 claims, 3 addresses, 3 seeded orders, 5 messages, 3 notifications.
2. **Tier 1 — Mutable session state** (`MarketState` in the provider): arrays/objects copied on every write. This is the real runtime database.
3. **Tier 2 — Persistence** (`localStorage`): the whole Tier 1 document serialised after every change, keyed `quonnect-market-v3`.
4. **Transient UI state**: cart/checkout drafts (`fulfillment`, `promoEdits`, `deselected`, `addressId`), toasts, `checkoutVendorIds`, modal open/closed, search filters. These are **not** persisted.

### 3.2 `MarketState` shape (the persisted document)

```ts
{
  cart: CartLine[];                 // key = productId::size::color::offerId
  watchlist: string[];              // product ids
  following: string[];              // vendor ids
  offers: Offer[];
  bids: Bid[];
  orders: Order[];                  // parent orders, each with embedded vendor groups
  notifications: Notification[];
  addresses: Address[];
  user: UserSession;                // name, phone, role, optional vendorId
  applications: VendorApplication[];// vendor KYC/approval queue
  claims: Claim[];
  commissionRate: number;           // 0–0.2, default 0.08
  promos: PromoCode[];
  reviews: Review[];
  customProducts: Product[];        // listings created in the vendor hub
  messages: Message[];
  stockOverrides: Record<string, number>; // productId -> live stock
}
```

### 3.3 Boot / hydration sequence

```
1. Module load
   initialState = seeds + defaults (buyer "Sarah Namutebi")
2. First render (server + client)
   useState(initialState); hydrated = false
   Pages render skeleton/spinner when !hydrated
3. useEffect (client only)
   setTimeout(0) -> loadState()
4. loadState()
   localStorage.getItem("quonnect-market-v3")
     absent  -> initialState
     valid   -> { ...initialState, ...parsed,
                  user/applications/promos/reviews fall back if missing }
     corrupt -> initialState (try/catch)
5. setHydrated(true)
6. Persistence effect
   if (hydrated) localStorage.setItem(KEY, JSON.stringify(state))
   runs on every state change
```

**Why the `hydrated` flag:** SSR cannot see `localStorage`, so rendering persisted carts on the server would cause hydration mismatches. Every data-driven page gates on `hydrated` and shows a pulse skeleton first.

### 3.4 Read path (derived data)

Components never read `PRODUCTS` directly (except `generateStaticParams`). They consume:

| Derived value | Formula | Consumers |
|---|---|---|
| `allProducts` | `[...PRODUCTS, ...customProducts]`, each overlaid with `stockOverrides[id]` | every catalogue screen |
| `getProduct(id)` | lookup in `allProducts` | cart, checkout, orders, offers |
| `getVendor(id)` | `VENDORS[id]` | cards, order detail |
| `getVendorBySlug(slug)` | linear search over `VENDORS` | `/stall/[slug]` |
| `cartGroups` | `groupCartByVendor(cart, getProduct)` → `Map<vendorId, CartLine[]>` | cart, checkout, header count |
| `totalCartQty` | sum of `line.qty` | header badge, mobile tab bar |
| `currentBid(product)` | `max(product.auction.currentBid, highest state bid)` | product page, cards |
| `bidCount(product)` | seeded bids + state bids | product page |
| Admin/GP metrics | reduced from `orders` on render | `/admin` |
| Vendor metrics | filtered `orders`/`offers`/`messages` | `/vendor` |

### 3.5 Write path (immutable updates)

Every action is a `useCallback` that calls `setState(prev => ({ ...prev, slice: newSlice }))` — no in-place mutation. That single state update then triggers the persistence effect. Typical side effects bundled into one update:

- **Toast**: ephemeral UI feedback, removed after 4.2 s.
- **Notification**: appended to `notifications` for order/offer/auction/vendor events.
- **Timeline event**: appended to the affected `Order.timeline`.

```
UI event → action() → setState(prev => next) → React re-render
        → persistence useEffect → localStorage write
        → toast scheduled → auto-dismiss
```

### 3.6 Reset / versioning

- Reset demo: `localStorage.removeItem("quonnect-market-v3")` and reload.
- The key is versioned (`v3`) but the loader performs only a **shallow merge**; there is no migration or validation of nested shapes. If the schema changes, clear the key.
- State is a single tab snapshot: there is **no `storage` event listener**, so two open tabs overwrite each other.

---

## 4. Domain model & relationships

```mermaid
erDiagram
  VENDOR ||--o{ PRODUCT : lists
  VENDOR ||--o{ PROMO_CODE : funds
  VENDOR ||--o{ OFFER : receives
  VENDOR ||--o{ MESSAGE : thread
  VENDOR ||--o{ VENDOR_APPLICATION : "applies as"
  PRODUCT ||--o{ OFFER : "offer on"
  PRODUCT ||--o{ BID : "bid on"
  PRODUCT ||--o{ CART_LINE : "added as"
  ORDER ||--|{ VENDOR_ORDER_GROUP : "splits into"
  VENDOR_ORDER_GROUP ||--|{ ORDER_ITEM : contains
  ORDER ||--o{ CLAIM : "can raise"
  VENDOR ||--o{ CLAIM : "is subject of"
  USER ||--o{ ADDRESS : saves
  USER ||--o{ WATCHLIST_ENTRY : watches
  USER ||--o{ FOLLOW : follows
```

Because the store is a JSON document, `Order → VendorOrderGroup → OrderItem` is **embedded** (not foreign keys). `Vendor` and `Product` are separate top-level collections; `Product.vendorId` is the join. `Offer`/`Bid`/`Claim` reference products/orders by id. `User` is a single implicit session, not a collection.

### Entity cheat-sheet

| Entity | Key type | Identity / notes |
|---|---|---|
| `Vendor` | `v1…v8` | Slug is the public URL key; `avatarBg`, `banner`, `initials` drive storefront styling. |
| `Product` | `p1…p28` + `p-…` custom | `priceNum` is integer UGX. `image?` optional; fallback is monogram. `auction?`, `acceptsOffers?`, `dealPercent?`, `featured?` drive buying formats. |
| `CartLine` | composite `key` | `productId::size::color::offerId`; same key increments qty, accepted-offer lines stay distinct. |
| `Order` | `QM-####` | Parent checkout. Contains `groups[]`, `timeline[]`, `total`, `protectionUntil` (+14 days). |
| `VendorOrderGroup` | `vendorId` within order | One per stall. Carries `subtotal`, `deliveryFee`, `discount`, `commission`, `payout`, `status`, `escrowHeld`, `pickupCode`/`trackingCode`. |
| `Offer` | `of-…` | `pending → accepted \| countered \| declined`. Counter stores `counterAmount`. |
| `Bid` | `bid-…` | Append-only; highest computed at read time. |
| `Claim` | `cl-…` | `open → reviewing → resolved \| refunded`. |
| `VendorApplication` | `app-…` | `pending → approved \| rejected` with optional note. |
| `PromoCode` | `pr…` / `pr-…` | Vendor-scoped; `percent`, `maxDiscount`, `minSpend`. |
| `Message` | `m…` | `vendorId` thread, `from: buyer \| vendor`, `read`. |
| `Notification` | `n…` | `kind: order \| offer \| auction \| vendor \| system`. |
| `Address` | `ad…` | One `isDefault` at a time. |

---

## 5. CRUD reference

All actions live in `MarketplaceProvider.tsx` unless marked otherwise. "Persisted" means the field is part of `MarketState`.

### 5.1 Cart (`cart`)

| Operation | Action | Behaviour |
|---|---|---|
| Create | `addToCart(product, {qty,size,color,unitPrice,offerId})` | Builds composite key; increments existing line or appends. Toast. Persisted. |
| Read | `cart`, `cartGroups`, `totalCartQty` | Grouped by `product.vendorId` via `groupCartByVendor`. |
| Update | `setQty(key, qty)` | `qty <= 0` deletes the line. |
| Delete | `removeLine(key)`, `clearCart()` | Removes one line / all lines. |
| Read (pricing) | `groupTotals(...)` in `lib/cart.ts` | Subtotals, delivery, discount, commission, payout. |

### 5.2 Watchlist & follows

| Operation | Action | Notes |
|---|---|---|
| Toggle watch | `toggleWatch(productId)` | Add/remove in `watchlist`. |
| Toggle follow | `toggleFollow(vendorId)` | Add/remove in `following`. |
| Read | `watchlist`, `following` | Account page, cards, header. |

### 5.3 Offers

| Operation | Action | Notes |
|---|---|---|
| Create | `submitOffer(product, amount, message?)` | Validated only by UI (1,000 ≤ amount ≤ list price). Creates `pending` + notification + toast. |
| Read | `offers` filtered by vendor/buyer | Vendor hub and account. |
| Update | `respondToOffer(id, "accept"\|"counter"\|"decline", counterAmount?)` | Seller-side. |
| Update | `acceptCounter(id)` | Buyer accepts a counter; sets `accepted`. |
| Buy | Account page `buyOffer()` | Calls `addToCart(product, { unitPrice: agreed, offerId })` → price-locked line. |
| Delete | — | Offers are never deleted. |

### 5.4 Auctions / bids

| Operation | Action | Notes |
|---|---|---|
| Read | `currentBid(product)`, `bidCount(product)` | Seed auction values blended with live bids. |
| Create | `placeBid(product, amount)` | Requires `amount ≥ current + minIncrement`; otherwise error toast. Appends `Bid` + notification. |
| Update/Delete | — | No outbid logic, no auction close, no winner→order conversion. |

### 5.5 Orders (`orders`)

| Operation | Action | Notes |
|---|---|---|
| Create | `placeOrder(input)` | **The checkout pipeline** (see §6). Generates `QM-####`, one group per vendor, escrow flags, pickup/tracking codes, timeline, notification. Removes purchased lines from cart. |
| Read | `orders` (list), `orders.find(id)` | Buyer list/detail, vendor hub filtering, admin aggregation. |
| Update status | `advanceGroup(orderId, vendorId, next)` | Validated by `nextStatusMap`: `paid → processing → dispatched → delivered`. Illegal transitions are ignored. |
| Release escrow | `confirmDelivery(orderId, vendorId)` | Sets that group `completed`, `escrowHeld=false`, `releasedAt`, adds `escrow_released` + `completed` timeline events and a notification. |
| Delete | — | No deletion; a refunded claim sets the group to `cancelled`. |

### 5.6 Claims

| Operation | Action | Notes |
|---|---|---|
| Create | `openClaim(orderId, vendorId, reason, detail)` | Creates `open` claim, sets that group to `disputed`, appends timeline. Other groups unaffected. |
| Read | `claims` | Buyer account/admin disputes. |
| Update | `resolveClaim(claimId, "resolved"\|"refunded")` | `refunded` → group `cancelled`, escrow off, timeline event. `resolved` only flips the claim status (see gaps §11). |
| Delete | — | — |

### 5.7 Addresses

| Operation | Action |
|---|---|
| Create | `addAddress(address)` → returns id |
| Read | `addresses` |
| Update | `setDefaultAddress(id)` (exclusive flag) |
| Delete | `removeAddress(id)` |

### 5.8 Vendors, applications, sessions

| Operation | Action | Notes |
|---|---|---|
| Read vendor | `getVendor(id)`, `getVendorBySlug(slug)`, `allVendors` | Vendors are seed-only; no create/update/delete. |
| Create application | `submitApplication(data)` | 5-step wizard; stores `pending` + notification. |
| Update application | `updateApplication(id, "approved"\|"rejected", note?)` | Admin queue only. Approval does **not** create a `Vendor` (prototype gap). |
| Login | `login(role, name, phone, vendorId?)` | Demo only; vendor role pins `vendorId = "v1"` from `/login`. |
| Logout | `logout()` | Sets role `guest`, clears name/phone. |

### 5.9 Listings, stock, promotions

| Operation | Action | Notes |
|---|---|---|
| Create listing | `addProduct(data)` | Appends to `customProducts`, `vendorId = user.vendorId ?? "v1"`, sales/rating zeroed. |
| Read | `allProducts`, filters | Seed + custom, stock overlaid. |
| Update stock | `updateStock(productId, stock)` | Writes `stockOverrides[id] = max(0, stock)`; **does not** touch seed constants. |
| Delete listing | `removeProduct(productId)` | Removes from `customProducts` only; seed listings reappear after reload. |
| Create promo | `addPromo(promo)` | Appends vendor-scoped code. |
| Update promo | — | Not implemented (remove and recreate). |
| Delete promo | `removePromo(id)` | — |
| Commission | `setCommissionRate(rate)` | Clamped 0–0.2, persisted; used by `placeOrder`. |

### 5.10 Messaging & notifications

| Operation | Action |
|---|---|
| Send buyer message | `sendMessage(vendorId, text)` |
| Send vendor reply | `replyAsVendor(vendorId, text)` |
| Read | `messages` filtered by `vendorId` |
| Mark notifications read | `markNotificationsRead()` (all) |
| Create notification | Implicit inside order/offer/bid/application/product actions |

---

## 6. End-to-end commerce flow

### 6.1 Discovery

- Homepage composes curated sections from `allProducts`/`allVendors` (featured, trending, deals, auctions, followed-vendor feed) and a `nextSaturday()` countdown.
- `/search` reads URL params (`q`, `category`, `format`, `deal=market-day`) then applies **12 client-side filters** and a sort (`relevance`, price, rating, ending soon, newest). No network call.
- `/stalls` filters vendors by name/tagline/city/category, sorted by followers.
- `/stall/[slug]` independently filters that vendor's products and shows About/Reviews/Delivery tabs, promo banner and trust card.

### 6.2 Product → cart / offer / bid

```
Buy It Now   addToCart(product, {qty,size,color})
             setCheckoutVendorIds([vendorId]) → router.push("/checkout")
Add to cart  addToCart(...) only
Make offer   submitOffer(product, amount, note) → Offer pending
Bid          placeBid(product, amount) → validates increment → Bid appended
```

Product art uses `product.image` if present, otherwise `ProductArt` renders a monogram; no emoji dependency.

### 6.3 Cart → checkout handoff

`CartPage` holds transient per-stall controls:

- `deselected: vendorId[]` — excluded from totals/checkout but kept in cart.
- `delivery: Record<vendorId, "pickup"|"boda"|"shipping">` — default is pickup if every item supports it, else boda if every item supports it, else shipping.
- `appliedPromos: Record<vendorId, PromoCode>` — validated against vendor + `minSpend`; caps at `maxDiscount`.

`goToCheckout(ids)` builds:

```
/checkout?vendors=v1,v4&fulfill.v1=pickup&promo.v1=NAKATO10&fulfill.v4=shipping
```

and also calls `setCheckoutVendorIds(ids)` (needed because the target page resolves params/state in order).

### 6.4 Checkout → `placeOrder` (the core pipeline)

`CheckoutPage`:

1. Resolves vendor ids from `?vendors=`, else `checkoutVendorIds`, else all cart groups.
2. For each group, resolves delivery method from `?fulfill.<vendor>` or a fallback, and promo from `?promo.<vendor>`.
3. Recomputes rows locally (`subtotal`, `deliveryFee`, `discount`, `total`) for display.
4. Collects contact, address (existing or `addAddress`), payment method (MTN/Airtel/Card/Bank + MoMo number), offer acceptance.
5. `placeOrder({ vendorIds, fulfillment, promos, address, paymentMethod, buyerName, buyerPhone })`.

Inside `placeOrder`:

```
for each selected vendor:
  lines    = cart lines whose product.vendorId === vendor
  method   = requested method if every product supports it, else "pickup"
  promo    = promos.find(vendorId === vendor && code === input code)
  totals   = groupTotals(lines, products, method, promo, commissionRate)
  codes    = pickup ? "QM-PICK-####" : "TRK-#####"
  group    = { items snapshot, subtotal, deliveryFee, discount,
               commission, payout, method, status:"paid",
               escrowHeld:true, pickupCode/trackingCode }

order = {
  id: "QM-####",
  total: Σ(subtotal − discount + deliveryFee),
  protectionUntil: now + 14 days,
  timeline: [pending_payment, escrow_held, paid],
  groups
}

state.cart    = cart minus lines belonging to selected vendors
state.orders  = [order, ...orders]
notification  = "Order QM-#### confirmed"
```

The buyer is then routed to `/orders/<id>?new=1`.

### 6.5 Money math (`src/lib/cart.ts`)

All money is **integer UGX**; `formatUGX` rounds only at display.

```
subtotal      = Σ (line.unitPrice × line.qty)
deliveryFee   = pickup ? 0 : max(item boda|shipping fee in group)
discount      = subtotal < promo.minSpend ? 0
                : min(round(subtotal × promo.percent / 100), promo.maxDiscount)
buyerTotal    = max(0, subtotal − discount) + deliveryFee
commission    = round((subtotal − discount) × commissionRate)
vendorPayout  = max(0, subtotal − discount − commission) + deliveryFee
```

One delivery fee per stall (highest applicable), not a sum. Promos cannot cross vendors. Delivery is passed through to the vendor in full. Commission is charged on the **discounted item subtotal**, never on delivery.

### 6.6 Order lifecycle

```mermaid
stateDiagram-v2
  [*] --> paid: placeOrder (simulated capture)
  paid --> processing: advanceGroup
  processing --> dispatched: advanceGroup
  dispatched --> delivered: advanceGroup
  delivered --> completed: confirmDelivery (escrow released)
  paid --> disputed: openClaim
  processing --> disputed: openClaim
  dispatched --> disputed: openClaim
  delivered --> disputed: openClaim
  disputed --> cancelled: resolveClaim("refunded")
  disputed --> disputed: resolveClaim("resolved")*
  paid --> cancelled: (claim refund path only)
```

`*` See gaps — seller-favourable resolution currently leaves the group disputed and escrow held.

Per-vendor groups mean a basket can be partially delivered and partially released. `confirmDelivery` affects exactly one vendor group. The parent order has no explicit status field; screens derive it from `groups[]`.

### 6.7 Vendor onboarding → admin approval

```
/sell/onboarding (5 steps)
  0 Business   name, owner, phone, city, category
  1 Identity   NIN + simulated "verify" + ID upload checkbox
  2 Branding   tagline, bio, banner preset (forest/clay/rose/night)
  3 Payout     MTN/Airtel/bank + account
  4 Review     terms
→ submitApplication({ businessName, owner, phone, city, category,
                      ninStatus:"verified", payoutMethod })
→ applications[] pending + notification
→ /admin "Vendor approvals" → updateApplication(id, approved|rejected, note)
```

Branding captured in the wizard (banner/bio/tagline) is **not** written to a vendor record — the prototype's approval queue only changes application status.

### 6.8 Vendor hub

`user.vendorId` (default `"v1"` if opened directly) scopes everything:

- **Products**: `allProducts.filter(vendorId)`; create → `addProduct`; stock stepper → `updateStock`; delete → `removeProduct` (custom only).
- **Orders**: flattened `orders × groups` where `group.vendorId === vendorId`; next action derived from status (`paid→processing`, `processing→dispatched`, `dispatched→delivered`).
- **Offers**: filtered; accept/counter/decline.
- **Promotions**: filtered; create/remove.
- **Messages**: thread by `vendorId`; `replyAsVendor`.
- **Analytics**: computed from products/orders (views approximated as `sold × 14 + 400`).

### 6.9 Admin panel

All metrics are derived at render time:

```
GMV            = Σ order.total
commission     = Σ non-cancelled group.commission
escrow held    = Σ groups where escrowHeld && status !== cancelled → group.payout
payout rows    = per vendor: gross, fee, released, pending
category GMV   = Σ item.unitPrice × qty grouped by product.category
```

Actions: approve/reject application, resolve claim (refund/seller), set commission (0–20%). No audit log, no payout execution.

---

## 7. The "database"

### 7.1 Today: one JSON document in `localStorage`

- Key: `quonnect-market-v3`
- Written whole after every state change (`JSON.stringify(state)`).
- Read once at mount, shallow-merged over `initialState`.
- No indexes, transactions, concurrency control, or cross-tab sync.

Abridged example:

```json
{
  "cart": [
    { "key": "p1::::", "productId": "p1", "qty": 2, "unitPrice": 15000, "addedAt": 1730000000000 }
  ],
  "watchlist": ["p6", "p9"],
  "following": ["v1"],
  "offers": [{ "id": "of4", "productId": "p1", "vendorId": "v1", "amount": 12000,
               "listPrice": 15000, "status": "pending", "createdAt": 1730000000000 }],
  "bids": [],
  "orders": [{
    "id": "QM-1042", "buyerName": "Sarah Namutebi", "paymentMethod": "MTN Mobile Money",
    "total": 1658000, "protectionUntil": 1730000000000,
    "groups": [{
      "vendorId": "v7", "vendorName": "TechMart UG", "subtotal": 1650000,
      "deliveryFee": 8000, "discount": 0, "commission": 132000, "payout": 1526000,
      "deliveryMethod": "shipping", "status": "delivered",
      "escrowHeld": true, "trackingCode": "TRK-88214",
      "items": [{ "productId": "p18", "name": "iPhone 12 — 128GB", "qty": 1, "unitPrice": 1650000 }]
    }],
    "timeline": [{ "status": "paid", "at": 1730000000000, "note": "Payment confirmed" }]
  }],
  "notifications": [], "addresses": [], "applications": [], "claims": [],
  "user": { "name": "Sarah Namutebi", "phone": "+256 772 908 441", "role": "buyer" },
  "commissionRate": 0.08, "promos": [], "reviews": [], "customProducts": [],
  "messages": [], "stockOverrides": { "p1": 18 }
}
```

**What is effectively immutable:** `VENDORS` and `PRODUCTS` (seed), `CATEGORIES`, and old orders' snapshotted `items` (name/price/image are copied at checkout, so later listing edits do not rewrite history — a deliberately correct pattern).

**What is not durable:** toasts, checkout selection, cart filters, modal/UI state, and anything not in `MarketState`.

### 7.2 Production target schema

`BLUEPRINT.md` §7.2 defines the intended Postgres schema. The mapping is:

| Prototype field | Production table(s) |
|---|---|
| `Vendor` | `vendor_profiles` (+ `users`, `vendor_documents`, `payout_accounts`) |
| `Product` | `listings` + `listing_variants` + `listing_media` |
| `CartLine` | `carts` + `cart_items` (+ `inventory_reservations`) |
| `Offer` | `offers` |
| `Bid` / `Product.auction` | `auctions` + `bids` |
| `Order` | `orders` |
| `Order.groups[]` | `vendor_orders` (status, escrow_state, money columns) |
| `Order.groups[].items[]` | `order_items` (title/price/image snapshots) |
| `paymentMethod` string | `payments` (provider, provider_ref, captured_at) |
| `escrowHeld` / `releasedAt` | `escrow_holds`, `ledger_entries`, `payouts` |
| `pickupCode` / `trackingCode` | `pickup_passes` (hashed token/PIN), `shipments` (AWB) |
| `Claim` | `claims` |
| `VendorApplication` | onboarding tables/status on `vendor_profiles` + document records |
| `PromoCode` | `promotions` |
| `Review` | `reviews` |
| `Message` | `messages` |
| `Notification` | `notifications` (channel, template, payload, status) |
| `commissionRate` | `commission_settings` (bps, effective_from, created_by) |
| `UserSession` | `users` + Auth.js/Clerk session, RBAC claims |
| — | `audit_logs`, `watchlists`, `follows`, idempotency table |

**Invariants to preserve when porting:**

1. Money is an integer minor unit (UGX has no cents).
2. A parent order has N independent vendor sub-orders; refund/release is per vendor.
3. Commission base = discounted item subtotal, excluding delivery.
4. Ledger is append-only; corrections are new entries; every money mutation has an idempotency key.
5. Order item name/price/image are snapshots, not live joins.
6. Escrow is a liability, not revenue, until delivery confirmation (or 48 h auto-release).

### 7.3 API surface that would replace the provider

From the blueprint: `POST /api/cart/items`, `POST /api/checkout/quote`, `POST /api/checkout`, `POST /api/webhooks/payments`, `POST /api/offers/:id/accept|counter|decline`, `POST /api/auctions/:id/bids`, `POST /api/orders/:id/vendor-orders/:vid/confirm`, claims, vendor listings/status/promos, admin approve/claim/commission/metrics. Every endpoint needs server-side ownership checks and idempotency.

---

## 8. Customisation

### 8.1 Brand & theme tokens

`src/app/globals.css` is the single styling source (Tailwind v4, no `tailwind.config`):

- `:root` CSS variables (business palette + legacy aliases).
- `@theme` block maps them to Tailwind utilities: `--color-brand`, `--color-brand-dark`, `--color-brand-soft`, `--color-navy`, `--color-promo`, `--color-surface`, `--color-line`, `--color-muted`, `--color-amber`, `--color-danger`, `--color-lime`.
- Fonts: `--font-serif` (Plus Jakarta Sans) for `h1–h4`/`.font-display`; `--font-sans` (Inter) for body. Loaded from Google Fonts in `layout.tsx`.
- Utilities: `.card-surface`, `.texture-dots`, `.grain`, `.no-scrollbar`, animations (`float-in`, `slide-up`, `marquee`, `pulse-dot`), `input[type=range]` accent.

**To rebrand:** change the values in **both** `:root` and `@theme` (the theme block is what generates `bg-brand`, `text-promo`, etc.). Change the Google Fonts link in `layout.tsx` and the two font variables.

| Token | Default | Used for |
|---|---|---|
| `--color-brand` | `#0d9488` teal | primary buttons, selected states |
| `--color-brand-dark` | `#0f766e` | hover/depth |
| `--color-brand-soft` | `#e5f5f3` | selected surfaces |
| `--color-navy` | `#20243a` | headings, top bar, footer |
| `--color-promo` | `#d93636` | discounts/alerts |
| `--color-surface` / `-2` | `#f0f5f7` / `#f5f6f8` | section bands, inputs |
| `--color-line` | `#e8ecef` | borders |
| `--color-lime` | `#2dd4bf` | accents on dark surfaces |

### 8.2 Product & category artwork

- Products no longer use emoji. `ProductArt` renders `product.image` (remote URL or `/public` path) or a two-letter monogram derived from the name.
- `CategoryGlyph` maps category id → Lucide icon.
- **Adding a category requires four edits:** `CategoryId` union in `types/market.ts`, `CATEGORIES` in `seed.ts`, `GLYPHS` in `CategoryGlyph.tsx`, and product/vendor assignments.

### 8.3 Vendor stall customisation

Seed vendors carry `avatarBg`, `banner` (CSS gradient string), `initials`, `tagline`, `desc`, `badges`, `categories`, delivery capabilities. The onboarding wizard offers four banner presets (`forest`, `clay`, `rose`, `night`) and collects tagline/bio, but does not persist them as a rendered stall in this prototype. There is no runtime editor for existing stalls.

### 8.4 Commerce configuration

| Config | Where | Runtime-changeable |
|---|---|---|
| Commission rate | `COMMISSION_RATE = 0.08` seed; `state.commissionRate` | ✅ admin (`/admin` → Commission, clamped 0–0.2) |
| Promo codes | `PROMOS` seed + `addPromo`/`removePromo` | ✅ vendor hub |
| Delivery fees | `product.delivery.{pickup,boda,shipping}` | Per listing at creation |
| Buying formats | `acceptsOffers`, `auction`, `dealPercent`, `featured` | Seed/listing data; no edit UI for flags |
| Order protection window | `placeOrder` → `+14 days` | ❌ hardcoded |
| Pickup/tracking code format | `placeOrder` | ❌ hardcoded |
| Payment methods | `PAYMENT_METHODS` array in `CheckoutPage` | ❌ code change |
| Demo roles | `ROLES` in `login/page.tsx` | ❌ code change |
| Seed catalogue | `seed.ts` | ❌ code change (clear storage after) |

### 8.5 Content & metadata

Page copy is inline JSX. SEO metadata lives in `src/app/layout.tsx` (`title`, `description`); only `/product/[id]` pre-generates static params from `PRODUCTS` — pages are client-rendered for data, not ISR/SSG catalogue pages. No sitemap, robots, or structured data yet.

---

## 9. How everything is connected (dependency map)

```mermaid
flowchart LR
  SEED[seed.ts] --> PROV[MarketplaceProvider]
  TYPES[types/market.ts] -.-> SEED
  TYPES -.-> PROV
  CART[lib/cart.ts] --> PROV
  CART --> CARTUI[CartPage / CheckoutPage]
  UTIL[lib/utils.ts] --> PROV
  UTIL --> UI

  PROV --> HDR[Header / MobileTabBar]
  PROV --> HOME[Homepage]
  PROV --> SEARCH[SearchPage]
  PROV --> STALL[VendorStallPage]
  PROV --> PRODUCT[ProductPage]
  PROV --> CARTUI
  PROV --> ORDERS[OrdersPage / OrderDetailPage]
  PROV --> ACCOUNT[AccountPage]
  PROV --> ONBOARD[VendorOnboarding]
  PROV --> VENDOR[VendorHub]
  PROV --> ADMIN[AdminPanel]

  PRODUCT -->|addToCart / offer / bid| PROV
  CARTUI -->|setQty / remove| PROV
  CARTUI -->|query params| CHECKOUT[CheckoutPage]
  CHECKOUT -->|placeOrder| PROV
  ORDERS -->|advance / confirm / claim| PROV
  VENDOR -->|listing / stock / promo / status| PROV
  ADMIN -->|approve / resolve / commission| PROV
  ACCOUNT -->|address / message / offer| PROV
```

### Cross-screen state propagation

| User action | Immediate visible effects |
|---|---|
| Add to cart | Header badge + mobile tab count, cart page, checkout totals |
| Apply promo | Cart stall totals, checkout row totals |
| Place order | Cart empties for those vendors, order appears in `/orders`, account counts, admin GMV/escrow, vendor order queue, notification |
| Vendor advances status | Buyer order timeline, vendor "next action", admin status counts |
| Confirm delivery | Group becomes `completed`, escrow released, vendor released balance, admin escrow liability drops |
| Open claim | Buyer claims tab, admin disputes queue, group `disputed`, escrow marked held |
| Admin resolves refund | Claim status, order group `cancelled`, timeline |
| Admin changes commission | Future `placeOrder` totals only (existing orders keep snapshotted commission) |
| Vendor changes stock | Catalogue stock badge, vendor live listings count (orders do not decrement it) |
| Login role switch | Header account menu, `/vendor` vendor scope (v1), redirect target |

---

## 10. Running, demoing, resetting

```bash
npm install
npm run dev          # http://localhost:3000 (Turbopack + Tailwind v4)
npm run build
npm start
npm run lint
npx tsc --noEmit     # currently clean
```

Demo paths:

1. `/login` → **Shopper / Vendor / Admin** demo buttons (vendor pins `v1` Nakato Fresh).
2. Add items from ≥2 stalls → `/cart` shows per-stall groups, delivery and promo controls.
3. `/checkout` → place order → `/orders/<id>` shows escrow timeline and pickup code.
4. On the order page use the demo vendor controls: *Mark as packed → dispatched → delivered*, then *Confirm delivery & release*.
5. `/vendor` → listings/stock/promos/offers/messages/analytics.
6. `/admin` → approvals, disputes, commission, payouts.
7. Reset: `localStorage.removeItem("quonnect-market-v3")` in DevTools, then reload.

---

## 11. Prototype limitations & correctness gaps (read before extending)

These are real behaviours in the current code, not aspirations:

**Persistence / data integrity**

1. **Single JSON blob, last-write-wins.** No transactions, no cross-tab `storage` sync, no migration. Schema changes require clearing the key.
2. **Shallow load merge.** Nested old data (e.g. `customProducts` created before the emoji→image migration) is trusted as-is; `ProductArt` tolerates a missing `image`, but other shape changes may not.
3. `stockOverrides` and `customProducts` are overlays; seed products cannot be deleted and stock is not decremented by orders.
4. **No stock or price revalidation at checkout.** The cart's `unitPrice` snapshot is trusted; concurrent listing edits are not modelled.

**Commerce logic**

5. **Cart display hardcodes 8%** (`CartPage` passes literal `0.08` to `groupTotals`) while checkout/order creation uses `state.commissionRate`. Cart totals shown to buyers are unaffected (commission isn't added to buyer total), but payout previews would diverge if the admin rate changes.
6. **Claims ignore discount/commission.** `openClaim.amount = subtotal + deliveryFee`, which can overstate the claim versus the discounted total.
7. **Seller-favourable claim resolution is incomplete.** `resolveClaim(id, "resolved")` updates the claim status but leaves the vendor group `disputed` with `escrowHeld: true`; it neither releases funds nor restores the previous status.
8. **Auctions never close.** Bids append and notification fires, but there is no clock, anti-sniping, outbid handling, winner creation, or order.
9. **Offers have no expiry job** (24 h is described in UI copy only), and no server-side amount validation.
10. **Order IDs are 4 random digits** (`QM-1000–9999`) with collision risk; production needs ULIDs/UUIDs.
11. **No auto-release job**; the 48-hour release exists only in documentation.
12. **Successful order placement does not decrement stock or mark products sold.**

**Auth / access**

13. **No route guards.** `/vendor` and `/admin` are directly reachable; `user.role` only changes UI/redirects.
14. One implicit buyer identity; messages/notifications are not per-user isolated.
15. Vendor onboarding approval does not create a vendor/stall or unlock listing rights.

**UX / platform**

16. All catalogue/search work is client-side over 28 products; no pagination, typo tolerance, or server search.
17. Pages are client components; product/stall SEO is limited (no structured data, sitemap, or per-product metadata).
18. Images are either local `/public` paths or arbitrary remote URLs; no upload pipeline, optimisation, or CDN.
19. `ProductArt` uses a plain `<img>` (intentional fallback) — no `next/image` optimisation.
20. Seed timestamps (`Date.now()` at module evaluation) freeze once persisted; "x days ago" labels can drift relative to the stored snapshot.

---

## 12. Porting checklist (prototype → production)

1. **Database first:** create the Postgres schema from `BLUEPRINT.md` §7.2, with money as `bigint` minor units, `order_items` snapshots, and append-only `ledger_entries`.
2. **Replace the provider with server data:** move reads to server components/route handlers; keep a client cart store only for optimistic UI.
3. **Checkout transaction:** revalidate prices/stock, reserve inventory, create parent order + vendor sub-orders + payment intent, write escrow ledger on webhook, release on confirmation/auto-release.
4. **Real auth + RBAC:** phone OTP, httpOnly sessions, row-level ownership checks on every order/vendor/admin mutation.
5. **Jobs:** offer expiry, auction close/anti-sniping, auto-release, payout batches, notification queue with idempotency.
6. **Search:** Postgres FTS/trigram at MVP, then Meilisearch/Typesense; add facets and pagination.
7. **Media:** S3/R2 uploads for listings, private bucket + signed URLs for KYC documents.
8. **Observability:** structured logs, Sentry, payment/fulfilment dashboards, PSP/courier reconciliation.
9. **Marketing:** server-rendered product/stall pages with `Product`/`Offer`/`AggregateRating` structured data, sitemaps, canonical URLs.
10. **Tests:** unit-test `lib/cart.ts` money math; integration-test `placeOrder` split/escrow; E2E the multi-stall checkout and per-vendor release.

---

## 13. File index (all source)

```
src/
├── app/
│   ├── layout.tsx                 # fonts, metadata, Provider, Header/Footer/Toasts/TabBar
│   ├── globals.css                # Tailwind v4 theme tokens, fonts, utilities, animations
│   ├── page.tsx                   # homepage (client) + hero search autocomplete
│   ├── search/page.tsx            # Suspense wrapper → SearchPage
│   ├── stalls/page.tsx            # stall directory (client)
│   ├── stall/[slug]/page.tsx      # → VendorStallPage
│   ├── product/[id]/page.tsx      # static params from PRODUCTS → ProductPage
│   ├── cart/page.tsx              # → CartPage
│   ├── checkout/page.tsx          # → CheckoutPage
│   ├── orders/page.tsx            # → OrdersPage
│   ├── orders/[id]/page.tsx       # → OrderDetailPage
│   ├── account/page.tsx           # → AccountPage
│   ├── sell/page.tsx              # vendor marketing (client)
│   ├── sell/onboarding/page.tsx   # → VendorOnboarding
│   ├── vendor/page.tsx            # → VendorHub
│   ├── admin/page.tsx             # → AdminPanel
│   └── login/page.tsx             # demo auth / role switch
├── components/
│   ├── providers/MarketplaceProvider.tsx   # ★ store, persistence, all CRUD
│   ├── layout/{Header,Footer,MobileTabBar}.tsx
│   ├── market/{ProductCard,ProductArt,CategoryGlyph,VendorCard,SearchPage,Countdown}.tsx
│   ├── product/ProductPage.tsx
│   ├── stall/VendorStallPage.tsx
│   ├── cart/CartPage.tsx
│   ├── checkout/CheckoutPage.tsx
│   ├── orders/{OrdersPage,OrderDetailPage}.tsx
│   ├── account/AccountPage.tsx
│   ├── onboarding/VendorOnboarding.tsx
│   ├── vendor/VendorHub.tsx
│   ├── admin/AdminPanel.tsx
│   └── ui/{primitives,ToastViewport}.tsx
├── data/seed.ts                   # ★ catalogue + starting state
├── lib/{cart,utils}.ts            # ★ money math, formatting/helpers
└── types/market.ts                # ★ domain contracts
```

★ = files to read first when changing behaviour.
