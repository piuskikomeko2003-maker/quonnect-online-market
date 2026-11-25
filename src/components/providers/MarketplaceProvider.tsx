"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import {
  COMMISSION_RATE,
  PRODUCTS,
  PROMOS,
  REVIEWS,
  SEED_ADDRESSES,
  SEED_APPLICATIONS,
  SEED_CLAIMS,
  SEED_MESSAGES,
  SEED_NOTIFICATIONS,
  SEED_OFFERS,
  SEED_ORDERS,
  VENDORS,
} from "@/data/seed";
import {
  groupCartByVendor,
  groupTotals,
  methodAvailable,
  cartCount,
} from "@/lib/cart";
import { uid } from "@/lib/utils";
import {
  Address,
  Bid,
  CartLine,
  Claim,
  DeliveryMethod,
  Message,
  Notification,
  Offer,
  Order,
  OrderStatus,
  Product,
  PromoCode,
  Review,
  UserSession,
  Vendor,
  VendorApplication,
} from "@/types/market";

const STORAGE_KEY = "quonnect-market-v3";
const DAY = 1000 * 60 * 60 * 24;

interface Toast {
  id: string;
  title: string;
  body?: string;
  kind: "success" | "info" | "error";
}

interface MarketState {
  cart: CartLine[];
  watchlist: string[];
  following: string[];
  offers: Offer[];
  bids: Bid[];
  orders: Order[];
  notifications: Notification[];
  addresses: Address[];
  user: UserSession;
  applications: VendorApplication[];
  claims: Claim[];
  commissionRate: number;
  promos: PromoCode[];
  reviews: Review[];
  customProducts: Product[];
  messages: Message[];
  stockOverrides: Record<string, number>;
  recentlyViewed: string[];
}

const initialState: MarketState = {
  cart: [],
  watchlist: ["p6", "p9"],
  following: ["v1"],
  offers: SEED_OFFERS,
  bids: [],
  orders: SEED_ORDERS,
  notifications: SEED_NOTIFICATIONS,
  addresses: SEED_ADDRESSES,
  user: { name: "Sarah Namutebi", phone: "+256 772 908 441", role: "buyer" },
  applications: SEED_APPLICATIONS,
  claims: SEED_CLAIMS,
  commissionRate: COMMISSION_RATE,
  promos: PROMOS,
  reviews: REVIEWS,
  customProducts: [],
  messages: SEED_MESSAGES,
  stockOverrides: {},
  recentlyViewed: [],
};

interface PlaceOrderInput {
  vendorIds: string[];
  fulfillment: Record<string, DeliveryMethod>;
  promos: Record<string, string>;
  address: Address | null;
  paymentMethod: string;
  buyerName: string;
  buyerPhone: string;
}

interface MarketContextValue extends MarketState {
  hydrated: boolean;
  toasts: Toast[];
  allProducts: Product[];
  allVendors: Record<string, Vendor>;
  checkoutVendorIds: string[];
  getProduct: (id: string) => Product | undefined;
  getVendor: (id: string) => Vendor | undefined;
  getVendorBySlug: (slug: string) => Vendor | undefined;
  cartGroups: Map<string, CartLine[]>;
  totalCartQty: number;
  currentBid: (product: Product) => number;
  bidCount: (product: Product) => number;
  addToCart: (
    product: Product,
    options?: { qty?: number; size?: string; color?: string; unitPrice?: number; offerId?: string }
  ) => void;
  setQty: (key: string, qty: number) => void;
  removeLine: (key: string) => void;
  clearCart: () => void;
  toggleWatch: (productId: string) => void;
  toggleFollow: (vendorId: string) => void;
  recordProductView: (productId: string) => void;
  submitOffer: (product: Product, amount: number, message?: string) => void;
  respondToOffer: (offerId: string, action: "accept" | "counter" | "decline", counterAmount?: number) => void;
  acceptCounter: (offerId: string) => void;
  placeBid: (product: Product, amount: number) => boolean;
  placeOrder: (input: PlaceOrderInput) => string;
  advanceGroup: (orderId: string, vendorId: string, next: OrderStatus) => void;
  confirmDelivery: (orderId: string, vendorId: string) => void;
  openClaim: (orderId: string, vendorId: string, reason: string, detail: string) => void;
  resolveClaim: (claimId: string, outcome: "resolved" | "refunded") => void;
  addAddress: (address: Omit<Address, "id">) => string;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  updateApplication: (id: string, status: "approved" | "rejected", note?: string) => void;
  submitApplication: (application: Omit<VendorApplication, "id" | "submittedAt" | "status">) => string;
  setCommissionRate: (rate: number) => void;
  addPromo: (promo: Omit<PromoCode, "id">) => void;
  removePromo: (id: string) => void;
  addProduct: (product: Omit<Product, "id" | "vendorId" | "sold" | "rating" | "reviewCount">) => void;
  updateStock: (productId: string, stock: number) => void;
  removeProduct: (productId: string) => void;
  sendMessage: (vendorId: string, text: string) => void;
  replyAsVendor: (vendorId: string, text: string) => void;
  markNotificationsRead: () => void;
  login: (role: UserSession["role"], name: string, phone: string, vendorId?: string) => void;
  logout: () => void;
  setCheckoutVendorIds: (ids: string[]) => void;
  pushToast: (title: string, body?: string, kind?: Toast["kind"]) => void;
  dismissToast: (id: string) => void;
}

const MarketContext = createContext<MarketContextValue | null>(null);

function loadState(): MarketState {
  if (typeof window === "undefined") return initialState;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialState;
    const parsed = JSON.parse(raw) as Partial<MarketState>;
    return {
      ...initialState,
      ...parsed,
      user: parsed.user ?? initialState.user,
      applications: parsed.applications ?? initialState.applications,
      promos: parsed.promos ?? initialState.promos,
      reviews: parsed.reviews ?? initialState.reviews,
      recentlyViewed: parsed.recentlyViewed ?? initialState.recentlyViewed,
    };
  } catch {
    return initialState;
  }
}

function nextStatusMap(status: OrderStatus): OrderStatus | null {
  switch (status) {
    case "paid":
      return "processing";
    case "processing":
      return "dispatched";
    case "dispatched":
      return "delivered";
    default:
      return null;
  }
}

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<MarketState>(initialState);
  const [hydrated, setHydrated] = useState(false);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [checkoutVendorIds, setCheckoutVendorIds] = useState<string[]>([]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setState(loadState());
      setHydrated(true);
    }, 0);
    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      /* storage may be full or unavailable */
    }
  }, [state, hydrated]);

  const pushToast = useCallback(
    (title: string, body?: string, kind: Toast["kind"] = "success") => {
      const id = uid("toast");
      setToasts((prev) => [...prev, { id, title, body, kind }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const allVendors = VENDORS;

  const allProducts = useMemo(
    () =>
      [...PRODUCTS, ...state.customProducts].map((product) =>
        state.stockOverrides[product.id] !== undefined
          ? { ...product, stock: state.stockOverrides[product.id] }
          : product
      ),
    [state.customProducts, state.stockOverrides]
  );

  const getProduct = useCallback(
    (id: string) => allProducts.find((p) => p.id === id),
    [allProducts]
  );

  const getVendor = useCallback((id: string) => allVendors[id], [allVendors]);

  const getVendorBySlug = useCallback(
    (slug: string) => Object.values(allVendors).find((v) => v.slug === slug),
    [allVendors]
  );

  const cartGroups = useMemo(
    () => groupCartByVendor(state.cart, getProduct),
    [state.cart, getProduct]
  );

  const totalCartQty = useMemo(() => cartCount(state.cart), [state.cart]);

  const currentBid = useCallback(
    (product: Product) => {
      const productBids = state.bids.filter((b) => b.productId === product.id);
      const highest = productBids.reduce((max, b) => Math.max(max, b.amount), 0);
      return Math.max(product.auction?.currentBid ?? 0, highest);
    },
    [state.bids]
  );

  const bidCount = useCallback(
    (product: Product) => {
      const count = state.bids.filter((b) => b.productId === product.id).length;
      return (product.auction?.bids ?? 0) + count;
    },
    [state.bids]
  );

  const addToCart = useCallback<MarketContextValue["addToCart"]>(
    (product, options) => {
      const qty = options?.qty ?? 1;
      const size = options?.size;
      const color = options?.color;
      const unitPrice = options?.unitPrice ?? product.priceNum;
      const offerId = options?.offerId;
      const key = [product.id, size ?? "", color ?? "", offerId ?? ""].join("::");
      setState((prev) => {
        const existing = prev.cart.find((l) => l.key === key);
        if (existing) {
          return {
            ...prev,
            cart: prev.cart.map((l) =>
              l.key === key ? { ...l, qty: l.qty + qty } : l
            ),
          };
        }
        return {
          ...prev,
          cart: [
            ...prev.cart,
            {
              key,
              productId: product.id,
              qty,
              size,
              color,
              unitPrice,
              addedAt: Date.now(),
              offerId,
            },
          ],
        };
      });
      pushToast(
        "Added to cart",
        `${product.name}${size ? ` · ${size}` : ""}${color ? ` · ${color}` : ""}`
      );
    },
    [pushToast]
  );

  const setQty = useCallback((key: string, qty: number) => {
    setState((prev) => ({
      ...prev,
      cart:
        qty <= 0
          ? prev.cart.filter((l) => l.key !== key)
          : prev.cart.map((l) => (l.key === key ? { ...l, qty } : l)),
    }));
  }, []);

  const removeLine = useCallback((key: string) => {
    setState((prev) => ({ ...prev, cart: prev.cart.filter((l) => l.key !== key) }));
  }, []);

  const clearCart = useCallback(() => {
    setState((prev) => ({ ...prev, cart: [] }));
  }, []);

  const toggleWatch = useCallback(
    (productId: string) => {
      setState((prev) => {
        const watching = prev.watchlist.includes(productId);
        return {
          ...prev,
          watchlist: watching
            ? prev.watchlist.filter((id) => id !== productId)
            : [...prev.watchlist, productId],
        };
      });
    },
    []
  );

  const recordProductView = useCallback((productId: string) => {
    setState((prev) => {
      if (prev.recentlyViewed[0] === productId) return prev;
      return {
        ...prev,
        recentlyViewed: [
          productId,
          ...prev.recentlyViewed.filter((id) => id !== productId),
        ].slice(0, 12),
      };
    });
  }, []);

  const toggleFollow = useCallback(
    (vendorId: string) => {
      setState((prev) => {
        const following = prev.following.includes(vendorId);
        return {
          ...prev,
          following: following
            ? prev.following.filter((id) => id !== vendorId)
            : [...prev.following, vendorId],
        };
      });
    },
    []
  );

  const submitOffer = useCallback(
    (product: Product, amount: number, message?: string) => {
      const vendor = allVendors[product.vendorId];
      const offer: Offer = {
        id: uid("of"),
        productId: product.id,
        vendorId: product.vendorId,
        buyerName: state.user.name,
        amount,
        listPrice: product.priceNum,
        message,
        status: "pending",
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        offers: [offer, ...prev.offers],
        notifications: [
          {
            id: uid("n"),
            title: `Offer sent to ${vendor?.name ?? "seller"}`,
            body: `You offered UGX ${amount.toLocaleString()} for ${product.name}. The seller has 24 hours to respond.`,
            at: Date.now(),
            read: false,
            kind: "offer",
          },
          ...prev.notifications,
        ],
      }));
      pushToast(
        "Offer sent to seller",
        `UGX ${amount.toLocaleString()} · you'll be notified when they respond.`
      );
    },
    [pushToast, state.user.name, allVendors]
  );

  const respondToOffer = useCallback(
    (offerId: string, action: "accept" | "counter" | "decline", counterAmount?: number) => {
      setState((prev) => ({
        ...prev,
        offers: prev.offers.map((offer) => {
          if (offer.id !== offerId) return offer;
          if (action === "accept") return { ...offer, status: "accepted" };
          if (action === "counter")
            return { ...offer, status: "countered", counterAmount };
          return { ...offer, status: "declined" };
        }),
        notifications: [
          {
            id: uid("n"),
            title:
              action === "accept"
                ? "Offer accepted"
                : action === "counter"
                ? "Seller sent a counter-offer"
                : "Offer declined",
            body:
              action === "counter"
                ? `New price: UGX ${(counterAmount ?? 0).toLocaleString()}. Open your account to accept.`
                : "Open the seller hub to review the updated negotiation.",
            at: Date.now(),
            read: false,
            kind: "offer",
          },
          ...prev.notifications,
        ],
      }));
      pushToast(
        action === "accept" ? "Offer accepted" : action === "counter" ? "Counter-offer sent" : "Offer declined",
        action === "counter" ? `Counter at UGX ${(counterAmount ?? 0).toLocaleString()}` : undefined
      );
    },
    [pushToast]
  );

  const acceptCounter = useCallback(
    (offerId: string) => {
      setState((prev) => ({
        ...prev,
        offers: prev.offers.map((offer) =>
          offer.id === offerId ? { ...offer, status: "accepted" } : offer
        ),
      }));
      pushToast("Counter-offer accepted", "The agreed price is now available in your account.");
    },
    [pushToast]
  );

  const placeBid = useCallback(
    (product: Product, amount: number) => {
      if (!product.auction) return false;
      const current = currentBid(product);
      if (amount < current + product.auction.minIncrement) {
        pushToast(
          "Bid too low",
          `Minimum next bid is UGX ${(current + product.auction.minIncrement).toLocaleString()}.`,
          "error"
        );
        return false;
      }
      setState((prev) => ({
        ...prev,
        bids: [
          {
            id: uid("bid"),
            productId: product.id,
            amount,
            buyerName: prev.user.name,
            createdAt: Date.now(),
          },
          ...prev.bids,
        ],
        notifications: [
          {
            id: uid("n"),
            title: `Bid placed on ${product.name}`,
            body: `You are the highest bidder at UGX ${amount.toLocaleString()}. We'll alert you if you're outbid.`,
            at: Date.now(),
            read: false,
            kind: "auction",
          },
          ...prev.notifications,
        ],
      }));
      pushToast("You're the highest bidder", `UGX ${amount.toLocaleString()} on ${product.name}`);
      return true;
    },
    [currentBid, pushToast]
  );

  const placeOrder = useCallback<MarketContextValue["placeOrder"]>(
    (input) => {
      const orderId = `QM-${Math.floor(1000 + Math.random() * 9000)}`;
      const now = Date.now();
      const groups = input.vendorIds
        .map((vendorId) => {
          const lines = state.cart.filter(
            (line) => getProduct(line.productId)?.vendorId === vendorId
          );
          if (lines.length === 0) return null;
          const vendor = allVendors[vendorId];
          const products = lines.map((l) => getProduct(l.productId));
          const method = input.fulfillment[vendorId] ?? "pickup";
          const safeMethod: DeliveryMethod = products.every((p) => methodAvailable(p, method))
            ? method
            : "pickup";
          const code = input.promos[vendorId]?.toUpperCase().trim();
          const promo = state.promos.find(
            (p) => p.vendorId === vendorId && p.code === code
          );
          const totals = groupTotals(
            lines,
            products,
            safeMethod,
            promo,
            state.commissionRate
          );
          const pickupCode =
            safeMethod === "pickup"
              ? `QM-PICK-${Math.floor(1000 + Math.random() * 9000)}`
              : undefined;
          const trackingCode =
            safeMethod !== "pickup"
              ? `TRK-${Math.floor(10000 + Math.random() * 89999)}`
              : undefined;
          return {
            vendorId,
            vendorName: vendor?.name ?? "Vendor",
            vendorSlug: vendor?.slug ?? "",
            items: lines.map((line) => {
              const product = getProduct(line.productId)!;
              return {
                productId: product.id,
                name: product.name,
                image: product.image,
                bg: product.bg,
                qty: line.qty,
                unitPrice: line.unitPrice,
                size: line.size,
                color: line.color,
              };
            }),
            subtotal: totals.subtotal,
            deliveryFee: totals.deliveryFee,
            discount: totals.discount,
            commission: totals.commission,
            payout: totals.payout,
            deliveryMethod: safeMethod,
            status: "paid" as OrderStatus,
            pickupCode,
            trackingCode,
            escrowHeld: true,
          };
        })
        .filter(Boolean) as Order["groups"];

      const total = groups.reduce((sum, g) => sum + g.subtotal - g.discount + g.deliveryFee, 0);

      const order: Order = {
        id: orderId,
        createdAt: now,
        buyerName: input.buyerName,
        buyerPhone: input.buyerPhone,
        address: input.address,
        paymentMethod: input.paymentMethod,
        groups,
        total,
        protectionUntil: now + DAY * 14,
        timeline: [
          { status: "pending_payment", at: now, note: "Order placed" },
          { status: "escrow_held", at: now, note: `UGX ${total.toLocaleString()} held in Quonnect escrow` },
          { status: "paid", at: now, note: `Payment confirmed via ${input.paymentMethod}` },
        ],
      };

      setState((prev) => ({
        ...prev,
        cart: prev.cart.filter(
          (line) => !input.vendorIds.includes(getProduct(line.productId)?.vendorId ?? "")
        ),
        orders: [order, ...prev.orders],
        notifications: [
          {
            id: uid("n"),
            title: `Order ${orderId} confirmed`,
            body: `${groups.length} ${groups.length === 1 ? "stall is" : "stalls are"} preparing your items. Funds stay in escrow until you confirm delivery.`,
            at: now,
            read: false,
            kind: "order",
          },
          ...prev.notifications,
        ],
      }));

      pushToast("Payment held in escrow", `Order ${orderId} is confirmed. We'll protect it until delivery.`);
      return orderId;
    },
    [state.cart, state.promos, state.commissionRate, getProduct, allVendors, pushToast]
  );

  const advanceGroup = useCallback(
    (orderId: string, vendorId: string, next: OrderStatus) => {
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((order) => {
          if (order.id !== orderId) return order;
          const groups = order.groups.map((group) => {
            if (group.vendorId !== vendorId) return group;
            const allowed = nextStatusMap(group.status);
            if (allowed !== next) return group;
            return {
              ...group,
              status: next,
              trackingCode:
                next === "dispatched" && !group.trackingCode
                  ? `TRK-${Math.floor(10000 + Math.random() * 89999)}`
                  : group.trackingCode,
            };
          });
          const label: Record<string, string> = {
            processing: "Seller is packing your items",
            dispatched: "Your parcel has been dispatched",
            delivered: "Delivered — awaiting buyer confirmation",
          };
          return {
            ...order,
            groups,
            timeline: [
              ...order.timeline,
              { status: next, at: Date.now(), note: label[next] ?? "Status updated" },
            ],
          };
        }),
      }));
      pushToast("Fulfilment updated", `Order ${orderId} is now ${next.replace("_", " ")}.`);
    },
    [pushToast]
  );

  const confirmDelivery = useCallback(
    (orderId: string, vendorId: string) => {
      const vendor = allVendors[vendorId];
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((order) => {
          if (order.id !== orderId) return order;
          const groups = order.groups.map((group) =>
            group.vendorId === vendorId
              ? { ...group, status: "completed" as OrderStatus, escrowHeld: false, releasedAt: Date.now() }
              : group
          );
          const released = order.groups.find((g) => g.vendorId === vendorId);
          return {
            ...order,
            groups,
            timeline: [
              ...order.timeline,
              {
                status: "escrow_released" as const,
                at: Date.now(),
                note: `Buyer confirmed delivery — UGX ${(released?.payout ?? 0).toLocaleString()} released to ${vendor?.name ?? "vendor"}`,
              },
              { status: "completed" as OrderStatus, at: Date.now(), note: "Order completed" },
            ],
          };
        }),
        notifications: [
          {
            id: uid("n"),
            title: "Payment released from escrow",
            body: `Thanks for confirming. ${vendor?.name ?? "The seller"} has been paid for order ${orderId}.`,
            at: Date.now(),
            read: false,
            kind: "order",
          },
          ...prev.notifications,
        ],
      }));
      pushToast("Escrow released", "Thanks for confirming — the seller has been paid.");
    },
    [allVendors, pushToast]
  );

  const openClaim = useCallback(
    (orderId: string, vendorId: string, reason: string, detail: string) => {
      const order = state.orders.find((o) => o.id === orderId);
      const group = order?.groups.find((g) => g.vendorId === vendorId);
      const claim: Claim = {
        id: uid("cl"),
        orderId,
        vendorId,
        buyerName: state.user.name,
        reason,
        detail,
        amount: group ? group.subtotal + group.deliveryFee : 0,
        status: "open",
        createdAt: Date.now(),
      };
      setState((prev) => ({
        ...prev,
        claims: [claim, ...prev.claims],
        orders: prev.orders.map((o) =>
          o.id === orderId
            ? {
                ...o,
                groups: o.groups.map((g) =>
                  g.vendorId === vendorId ? { ...g, status: "disputed" as OrderStatus } : g
                ),
                timeline: [
                  ...o.timeline,
                  { status: "disputed" as OrderStatus, at: Date.now(), note: `Buyer protection claim opened: ${reason}` },
                ],
              }
            : o
        ),
      }));
      pushToast("Claim opened", "Our resolution team will review within 24 hours. Escrow is frozen.");
    },
    [state.orders, state.user.name, pushToast]
  );

  const resolveClaim = useCallback(
    (claimId: string, outcome: "resolved" | "refunded") => {
      setState((prev) => {
        const claim = prev.claims.find((c) => c.id === claimId);
        return {
          ...prev,
          claims: prev.claims.map((c) =>
            c.id === claimId ? { ...c, status: outcome } : c
          ),
          orders: claim
            ? prev.orders.map((o) =>
                o.id === claim.orderId
                  ? {
                      ...o,
                      groups: o.groups.map((g) =>
                        g.vendorId === claim.vendorId
                          ? {
                              ...g,
                              status: outcome === "refunded" ? ("cancelled" as OrderStatus) : g.status,
                              escrowHeld: outcome === "refunded" ? false : g.escrowHeld,
                            }
                          : g
                      ),
                      timeline: [
                        ...o.timeline,
                        {
                          status: outcome === "refunded" ? ("cancelled" as OrderStatus) : ("completed" as OrderStatus),
                          at: Date.now(),
                          note:
                            outcome === "refunded"
                              ? `Claim ${claimId} resolved — buyer refunded from escrow`
                              : `Claim ${claimId} resolved in favour of the seller`,
                        },
                      ],
                    }
                  : o
              )
            : prev.orders,
        };
      });
      pushToast(
        outcome === "refunded" ? "Buyer refunded" : "Claim resolved",
        outcome === "refunded" ? "Funds returned from escrow." : "Seller payout released."
      );
    },
    [pushToast]
  );

  const addAddress = useCallback((address: Omit<Address, "id">) => {
    const id = uid("ad");
    setState((prev) => ({
      ...prev,
      addresses: [...prev.addresses, { ...address, id }],
    }));
    pushToast("Address saved");
    return id;
  }, [pushToast]);

  const removeAddress = useCallback((id: string) => {
    setState((prev) => ({ ...prev, addresses: prev.addresses.filter((a) => a.id !== id) }));
  }, []);

  const setDefaultAddress = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      addresses: prev.addresses.map((a) => ({ ...a, isDefault: a.id === id })),
    }));
  }, []);

  const updateApplication = useCallback(
    (id: string, status: "approved" | "rejected", note?: string) => {
      setState((prev) => ({
        ...prev,
        applications: prev.applications.map((app) =>
          app.id === id ? { ...app, status, note } : app
        ),
        notifications: [
          {
            id: uid("n"),
            title: status === "approved" ? "Vendor application approved" : "Vendor application declined",
            body: status === "approved" ? "The stall can now publish listings and receive orders." : note ?? "See the application for details.",
            at: Date.now(),
            read: false,
            kind: "vendor",
          },
          ...prev.notifications,
        ],
      }));
      pushToast(status === "approved" ? "Vendor approved" : "Application declined");
    },
    [pushToast]
  );

  const submitApplication = useCallback(
    (application: Omit<VendorApplication, "id" | "submittedAt" | "status">) => {
      const id = uid("app");
      setState((prev) => ({
        ...prev,
        applications: [
          { ...application, id, submittedAt: Date.now(), status: "pending" },
          ...prev.applications,
        ],
        notifications: [
          {
            id: uid("n"),
            title: "Vendor application received",
            body: `${application.businessName} is in the approval queue. We'll notify you within one business day.`,
            at: Date.now(),
            read: false,
            kind: "vendor",
          },
          ...prev.notifications,
        ],
      }));
      pushToast("Application submitted", "Check your SMS — our team reviews within one business day.");
      return id;
    },
    [pushToast]
  );

  const setCommissionRate = useCallback(
    (rate: number) => {
      setState((prev) => ({ ...prev, commissionRate: Math.min(0.2, Math.max(0, rate)) }));
      pushToast("Commission updated", `${(rate * 100).toFixed(1)}% platform fee on item subtotals.`);
    },
    [pushToast]
  );

  const addPromo = useCallback((promo: Omit<PromoCode, "id">) => {
    setState((prev) => ({ ...prev, promos: [{ ...promo, id: uid("pr") }, ...prev.promos] }));
    pushToast("Promotion created", `${promo.code} · ${promo.percent}% off`);
  }, [pushToast]);

  const removePromo = useCallback((id: string) => {
    setState((prev) => ({ ...prev, promos: prev.promos.filter((p) => p.id !== id) }));
  }, []);

  const addProduct = useCallback<MarketContextValue["addProduct"]>(
    (product) => {
      const vendorId = state.user.vendorId ?? "v1";
      const newProduct: Product = {
        ...product,
        id: uid("p"),
        vendorId,
        sold: 0,
        rating: 0,
        reviewCount: 0,
      };
      setState((prev) => ({
        ...prev,
        customProducts: [newProduct, ...prev.customProducts],
        notifications: [
          {
            id: uid("n"),
            title: "Listing published",
            body: `${product.name} is now live on your stall.`,
            at: Date.now(),
            read: false,
            kind: "vendor",
          },
          ...prev.notifications,
        ],
      }));
      pushToast("Listing published", `${product.name} is live on your stall.`);
    },
    [state.user.vendorId, pushToast]
  );

  const sendMessage = useCallback(
    (vendorId: string, text: string) => {
      setState((prev) => ({
        ...prev,
        messages: [
          ...prev.messages,
          {
            id: uid("m"),
            vendorId,
            from: "buyer",
            author: prev.user.name.split(" ")[0],
            text,
            at: Date.now(),
            read: false,
          },
        ],
      }));
    },
    []
  );

  const replyAsVendor = useCallback(
    (vendorId: string, text: string) => {
      setState((prev) => ({
        ...prev,
        messages: [
          ...prev.messages,
          {
            id: uid("m"),
            vendorId,
            from: "vendor",
            author: allVendors[vendorId]?.name ?? "Seller",
            text,
            at: Date.now(),
            read: true,
          },
        ],
      }));
    },
    [allVendors]
  );

  const updateStock = useCallback(
    (productId: string, stock: number) => {
      setState((prev) => ({
        ...prev,
        stockOverrides: { ...prev.stockOverrides, [productId]: Math.max(0, stock) },
      }));
      pushToast("Stock updated", `${Math.max(0, stock)} units now available.`);
    },
    [pushToast]
  );

  const removeProduct = useCallback(
    (productId: string) => {
      setState((prev) => ({
        ...prev,
        customProducts: prev.customProducts.filter((p) => p.id !== productId),
      }));
      pushToast("Listing removed");
    },
    [pushToast]
  );

  const markNotificationsRead = useCallback(() => {
    setState((prev) => ({
      ...prev,
      notifications: prev.notifications.map((n) => ({ ...n, read: true })),
    }));
  }, []);

  const login = useCallback<MarketContextValue["login"]>((role, name, phone, vendorId) => {
    setState((prev) => ({ ...prev, user: { name, phone, role, vendorId } }));
    pushToast(`Welcome, ${name.split(" ")[0]}`, role === "vendor" ? "Seller hub unlocked." : "You're signed in.");
  }, [pushToast]);

  const logout = useCallback(() => {
    setState((prev) => ({ ...prev, user: { name: "", phone: "", role: "guest" } }));
    pushToast("Signed out", undefined, "info");
  }, [pushToast]);

  const value: MarketContextValue = {
    ...state,
    hydrated,
    toasts,
    allProducts,
    allVendors,
    checkoutVendorIds,
    getProduct,
    getVendor,
    getVendorBySlug,
    cartGroups,
    totalCartQty,
    currentBid,
    bidCount,
    addToCart,
    setQty,
    removeLine,
    clearCart,
    toggleWatch,
    toggleFollow,
    recordProductView,
    submitOffer,
    respondToOffer,
    acceptCounter,
    placeBid,
    placeOrder,
    advanceGroup,
    confirmDelivery,
    openClaim,
    resolveClaim,
    addAddress,
    removeAddress,
    setDefaultAddress,
    updateApplication,
    submitApplication,
    setCommissionRate,
    addPromo,
    removePromo,
    addProduct,
    updateStock,
    removeProduct,
    sendMessage,
    replyAsVendor,
    markNotificationsRead,
    login,
    logout,
    setCheckoutVendorIds,
    pushToast,
    dismissToast,
  };

  return <MarketContext.Provider value={value}>{children}</MarketContext.Provider>;
}

export function useMarket() {
  const ctx = useContext(MarketContext);
  if (!ctx) throw new Error("useMarket must be used inside MarketplaceProvider");
  return ctx;
}

export type { PlaceOrderInput };
