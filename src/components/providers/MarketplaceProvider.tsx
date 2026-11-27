"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import type { User } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/client";
import * as catalog from "@/lib/data/catalog";
import * as commerce from "@/lib/data/commerce";
import * as account from "@/lib/data/account";
import * as messaging from "@/lib/data/messaging";
import * as adminData from "@/lib/data/admin";
import {
  mapAddress,
  mapApplication,
  mapCartLine,
  mapCategory,
  mapClaim,
  mapMessage,
  mapNotification,
  mapOffer,
  mapOrders,
  mapProduct,
  mapReview,
  mapVendor,
} from "@/lib/data/mappers";
import { groupCartByVendor, cartCount } from "@/lib/cart";
import { safeRedirectPath } from "@/lib/auth/errors";
import { uid } from "@/lib/utils";
import type { Json, ProductRow } from "@/types/database.types";
import {
  Address,
  Bid,
  Booking,
  CartLine,
  Category,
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

const GUEST_KEY = "quonnect-market-guest-v1";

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
  bookings: Booking[];
  orders: Order[];
  notifications: Notification[];
  addresses: Address[];
  user: UserSession;
  applications: VendorApplication[];
  claims: Claim[];
  commissionRate: number;
  promos: PromoCode[];
  reviews: Review[];
  messages: Message[];
  recentlyViewed: string[];
}

const emptyState: MarketState = {
  cart: [],
  watchlist: [],
  following: [],
  offers: [],
  bids: [],
  bookings: [],
  orders: [],
  notifications: [],
  addresses: [],
  user: { name: "", phone: "", role: "guest" },
  applications: [],
  claims: [],
  commissionRate: 0.08,
  promos: [],
  reviews: [],
  messages: [],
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

export interface SignUpInput {
  fullName: string;
  phone: string;
  email: string;
  password: string;
  businessName?: string;
}

interface MarketContextValue extends MarketState {
  hydrated: boolean;
  error: string | null;
  toasts: Toast[];
  allProducts: Product[];
  allVendors: Record<string, Vendor>;
  categories: Category[];
  checkoutVendorIds: string[];
  authUser: User | null;
  myVendor: Vendor | null;
  getProduct: (id: string) => Product | undefined;
  getVendor: (id: string) => Vendor | undefined;
  getVendorBySlug: (slug: string) => Vendor | undefined;
  cartGroups: Map<string, CartLine[]>;
  totalCartQty: number;
  currentBid: (product: Product) => number;
  bidCount: (product: Product) => number;
  refresh: () => Promise<void>;
  signIn: (email: string, password: string) => Promise<{ role: UserSession["role"] }>;
  signUp: (input: SignUpInput) => Promise<{ needsConfirmation: boolean; alreadyRegistered: boolean }>;
  detectAccount: (email: string, next?: string) => Promise<"existing" | "new">;
  sendMagicLink: (email: string, next?: string) => Promise<void>;
  signInWithProvider: (provider: "google" | "facebook" | "apple", next?: string) => Promise<void>;
  sendPhoneOtp: (phone: string) => Promise<void>;
  verifyPhoneOtp: (phone: string, token: string) => Promise<void>;
  signOut: () => Promise<void>;
  sendPasswordReset: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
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
  placeOrder: (input: PlaceOrderInput) => Promise<string>;
  advanceGroup: (orderId: string, vendorId: string, next: OrderStatus) => void;
  confirmDelivery: (orderId: string, vendorId: string) => void;
  openClaim: (orderId: string, vendorId: string, reason: string, detail: string) => void;
  resolveClaim: (claimId: string, outcome: "resolved" | "refunded") => void;
  addAddress: (address: Omit<Address, "id">) => Promise<string>;
  removeAddress: (id: string) => void;
  setDefaultAddress: (id: string) => void;
  updateApplication: (id: string, status: "approved" | "rejected", note?: string) => void;
  submitApplication: (application: Omit<VendorApplication, "id" | "submittedAt" | "status">) => Promise<string>;
  setCommissionRate: (rate: number) => void;
  addPromo: (promo: Omit<PromoCode, "id">) => void;
  removePromo: (id: string) => void;
  addProduct: (product: Omit<Product, "id" | "vendorId" | "sold" | "rating" | "reviewCount">) => void;
  updateProduct: (productId: string, patch: Partial<Product>) => Promise<void>;
  uploadProductPhoto: (file: File) => Promise<string>;
  saveStall: (patch: { stallName: string; description: string; location: string; bannerUrl?: string; logoUrl?: string }) => Promise<void>;
  createBooking: (input: { title: string; bookingDate: string; timeSlot?: string; contactName: string; contactPhone: string; notes?: string }) => Promise<void>;
  updateBookingStatus: (bookingId: string, status: Booking["status"]) => void;
  updateStock: (productId: string, stock: number) => void;
  removeProduct: (productId: string) => void;
  sendMessage: (vendorId: string, text: string) => void;
  replyAsVendor: (vendorId: string, text: string) => void;
  markNotificationsRead: () => void;
  setCheckoutVendorIds: (ids: string[]) => void;
  pushToast: (title: string, body?: string, kind?: Toast["kind"]) => void;
  dismissToast: (id: string) => void;
}

const MarketContext = createContext<MarketContextValue | null>(null);

function readGuest(): Pick<MarketState, "cart" | "watchlist" | "following" | "recentlyViewed"> {
  if (typeof window === "undefined") {
    return { cart: [], watchlist: [], following: [], recentlyViewed: [] };
  }
  try {
    const raw = window.localStorage.getItem(GUEST_KEY);
    if (!raw) return { cart: [], watchlist: [], following: [], recentlyViewed: [] };
    const parsed = JSON.parse(raw) as Partial<MarketState>;
    return {
      cart: parsed.cart ?? [],
      watchlist: parsed.watchlist ?? [],
      following: parsed.following ?? [],
      recentlyViewed: parsed.recentlyViewed ?? [],
    };
  } catch {
    return { cart: [], watchlist: [], following: [], recentlyViewed: [] };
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

function roleFor(profileRole: string | null | undefined, hasVendor: boolean): UserSession["role"] {
  if (profileRole === "admin") return "admin";
  if (hasVendor) return "vendor";
  return "buyer";
}

export function MarketplaceProvider({ children }: { children: React.ReactNode }) {
  const supabase = useMemo(() => createClient(), []);
  const [state, setState] = useState<MarketState>(emptyState);
  const [authUser, setAuthUser] = useState<User | null>(null);
  const [myVendor, setMyVendor] = useState<Vendor | null>(null);
  const [allProducts, setAllProducts] = useState<Product[]>([]);
  const [allVendors, setAllVendors] = useState<Record<string, Vendor>>({});
  const [categories, setCategories] = useState<Category[]>([]);
  const [hydrated, setHydrated] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const [checkoutVendorIds, setCheckoutVendorIds] = useState<string[]>([]);
  const loadSeq = useRef(0);
  const mergedGuestCart = useRef(false);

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

  const fail = useCallback(
    (cause: unknown) => {
      const message = cause instanceof Error ? cause.message : String(cause ?? "Something went wrong");
      setError(message);
      pushToast("Something went wrong", message, "error");
    },
    [pushToast]
  );

  const load = useCallback(async () => {
    const seq = ++loadSeq.current;
    setError(null);
    try {
      const {
        data: { session },
      } = await supabase.auth.getSession();
      const user = session?.user ?? null;

      const [categoryRows, productRows, vendorRows, reviewRows, promoRows, rate] = await Promise.all([
        catalog.listCategories(supabase),
        catalog.listProducts(supabase, { pageSize: 100 }),
        catalog.listVendors(supabase),
        catalog.listReviews(supabase),
        catalog.listPromos(supabase),
        account.getCommissionRate(supabase),
      ]);

      const profile = user ? await account.getProfile(supabase, user.id).catch(() => null) : null;
      const ownVendorRow = user ? await catalog.getMyVendor(supabase, user.id).catch(() => null) : null;

      let vendorRowsForMap = vendorRows;
      if (ownVendorRow && !vendorRowsForMap.some((row) => row.id === ownVendorRow.id)) {
        vendorRowsForMap = [...vendorRowsForMap, ownVendorRow];
      }

      const categorySlug = new Map(categoryRows.map((row) => [row.id, row.slug]));
      const vendorMap: Record<string, Vendor> = {};
      for (const row of vendorRowsForMap) {
        vendorMap[row.id] = mapVendor(row);
      }

      let productRowsForMap = productRows;
      if (ownVendorRow) {
        const ownProducts = await catalog.listVendorProducts(supabase, ownVendorRow.id);
        const seen = new Set(productRowsForMap.map((row) => row.id));
        productRowsForMap = [...productRowsForMap, ...ownProducts.filter((row) => !seen.has(row.id))];
      }

      const productMap: Product[] = productRowsForMap.map((row) => {
        const mapped = mapProduct(row);
        return {
          ...mapped,
          category: (row.category_id ? (categorySlug.get(row.category_id) as Product["category"]) : mapped.category) ?? mapped.category,
        };
      });

      let orders: Order[] = [];
      let cart: CartLine[] = [];
      let addresses: Address[] = [];
      let watchlist: string[] = [];
      let following: string[] = [];
      let notifications: Notification[] = [];
      let offers: Offer[] = [];
      let claims: Claim[] = [];
      let applications: VendorApplication[] = [];
      let messages: Message[] = [];
      let bids: Bid[] = [];
      let bookings: Booking[] = [];

      if (user) {
        const role = profile?.role ?? "customer";

        const guest = readGuest();
        if (guest.cart.length && !mergedGuestCart.current) {
          mergedGuestCart.current = true;
          for (const line of guest.cart) {
            const product = productRowsForMap.find((row) => row.id === line.productId);
            if (!product) continue;
            await commerce.addCartItem(supabase, {
              customerId: user.id,
              productId: line.productId,
              vendorId: product.vendor_id,
              qty: line.qty,
              unitPrice: line.unitPrice,
              size: line.size,
              color: line.color,
              offerId: line.offerId,
            });
          }
          try {
            window.localStorage.removeItem(GUEST_KEY);
          } catch {
            /* ignore */
          }
        }

        const [orderRows, cartRows, addressRows, watchRows, followRows, notificationRows] =
          await Promise.all([
            catalog.listCategories(supabase).then(async () => {
              if (role === "admin") return commerce.listOrders(supabase, {});
              if (ownVendorRow) return commerce.listOrders(supabase, { vendorId: ownVendorRow.id });
              return commerce.listOrders(supabase, { customerId: user.id });
            }),
            commerce.listCart(supabase, user.id),
            account.listAddresses(supabase, user.id),
            account.listWatchlist(supabase, user.id),
            account.listFollows(supabase, user.id),
            account.listNotifications(supabase, user.id),
          ]);

        const allOrderRows =
          role === "admin" || ownVendorRow
            ? await commerce.listOrders(supabase, { customerId: user.id })
            : [];
        const orderRowMap = new Map(orderRows.map((row) => [row.id, row]));
        for (const row of allOrderRows) orderRowMap.set(row.id, row);
        const mergedOrders = Array.from(orderRowMap.values());
        const orderItems = await commerce.listOrderItems(supabase, mergedOrders.map((row) => row.id));

        orders = mapOrders(mergedOrders, orderItems, vendorMap).map((order) => ({
          ...order,
          buyerName: order.buyerName || profile?.full_name || "",
          buyerPhone: order.buyerPhone || profile?.phone || "",
        }));
        cart = cartRows.map(mapCartLine);
        addresses = addressRows.map(mapAddress);
        // Complete guest "wishlist" / "follow" actions after sign-in. The
        // local list is additive, so only insert the ids missing from the
        // account, then clear the guest copy to keep reloads idempotent.
        const pendingWatch = guest.watchlist.filter((id) => !watchRows.includes(id));
        const pendingFollow = guest.following.filter((id) => !followRows.includes(id));
        for (const id of pendingWatch) {
          try {
            await account.toggleWatchlist(supabase, user.id, id);
          } catch {
            /* product may no longer exist */
          }
        }
        for (const id of pendingFollow) {
          try {
            await account.toggleFollow(supabase, user.id, id);
          } catch {
            /* vendor may no longer exist */
          }
        }
        if (pendingWatch.length || pendingFollow.length) {
          try {
            const raw = window.localStorage.getItem(GUEST_KEY);
            if (raw) {
              const parsed = JSON.parse(raw) as Partial<MarketState>;
              window.localStorage.setItem(
                GUEST_KEY,
                JSON.stringify({ ...parsed, watchlist: [], following: [] })
              );
            }
          } catch {
            /* storage unavailable */
          }
        }
        watchlist = Array.from(new Set([...watchRows, ...guest.watchlist]));
        following = Array.from(new Set([...followRows, ...guest.following]));
        notifications = notificationRows.map(mapNotification);

        const [offerRows, claimRows, appRows, convoRows, bookingRows] = await Promise.all([
          account.listOffers(
            supabase,
            role === "admin" ? {} : ownVendorRow ? { vendorId: ownVendorRow.id } : { customerId: user.id }
          ),
          account.listClaims(
            supabase,
            role === "admin" ? {} : ownVendorRow ? { vendorId: ownVendorRow.id } : { customerId: user.id }
          ),
          role === "admin" ? account.listApplications(supabase) : Promise.resolve([]),
          messaging.listConversations(supabase, {
            customerId: user.id,
          }),
          commerce.listBookings(supabase, role === "admin" ? {} : ownVendorRow ? { vendorId: ownVendorRow.id } : { customerId: user.id }),
        ]);

        const vendorConvoRows = ownVendorRow
          ? await messaging.listConversations(supabase, { vendorId: ownVendorRow.id })
          : [];
        const convoMap = new Map(convoRows.map((row) => [row.id, row]));
        for (const row of vendorConvoRows) convoMap.set(row.id, row);
        const conversations = Array.from(convoMap.values());
        const messageRows = await messaging.listMessages(supabase, conversations.map((row) => row.id));

        offers = offerRows.map(mapOffer);
        claims = claimRows.map(mapClaim);
        applications = appRows.map(mapApplication);
        bookings = bookingRows.map((row) => ({
          id: row.id,
          vendorId: row.vendor_id,
          customerId: row.customer_id,
          title: row.title,
          bookingDate: row.booking_date,
          timeSlot: row.time_slot ?? "",
          status: row.status as Booking["status"],
          total: Number(row.total),
          contactName: row.contact_name ?? "",
          contactPhone: row.contact_phone ?? "",
          notes: row.notes ?? undefined,
          createdAt: new Date(row.created_at).getTime(),
        }));
        messages = messageRows.map((row) => {
          const convo = conversations.find((c) => c.id === row.conversation_id);
          return mapMessage({
            id: row.id,
            vendor_id: convo?.vendor_id ?? "",
            sender_role: row.sender_role,
            sender_id: row.sender_id,
            body: row.body,
            read_at: row.read_at,
            created_at: row.created_at,
            author_name:
              row.sender_role === "vendor"
                ? vendorMap[convo?.vendor_id ?? ""]?.name
                : profile?.full_name,
          });
        });

        const bidRows = await catalog.listBids(supabase);
        bids = bidRows.map((row) => ({
          id: row.id,
          productId: row.product_id,
          amount: Number(row.amount),
          buyerName: row.buyer_name ?? "Buyer",
          createdAt: new Date(row.created_at).getTime(),
        }));

        setState((prev) => ({
          ...prev,
          cart,
          watchlist,
          following,
          addresses,
          notifications,
          orders,
          offers,
          claims,
          applications,
          messages,
          bids,
          bookings,
          user: {
            name: profile?.full_name ?? user.email ?? "Quonnect member",
            phone: profile?.phone ?? user.phone ?? "",
            role: roleFor(profile?.role, Boolean(ownVendorRow)),
            vendorId: ownVendorRow?.id,
          },
        }));
      } else {
        const guest = readGuest();
        setState((prev) => ({
          ...prev,
          ...guest,
          orders: [],
          offers: [],
          claims: [],
          applications: [],
          bookings: [],
          notifications: [],
          addresses: [],
          messages: [],
          bids: [],
          user: { name: "", phone: "", role: "guest" },
        }));
      }

      if (seq !== loadSeq.current) return;

      setAuthUser(user);
      setMyVendor(ownVendorRow ? vendorMap[ownVendorRow.id] ?? mapVendor(ownVendorRow) : null);
      setCategories(categoryRows.map(mapCategory));
      setAllVendors(vendorMap);
      setAllProducts(productMap);
      setState((prev) => ({
        ...prev,
        reviews: reviewRows.map(mapReview),
        promos: promoRows.map((row) => ({
          id: row.id,
          code: row.code,
          vendorId: row.vendor_id,
          percent: Number(row.percent),
          maxDiscount: Number(row.max_discount),
          minSpend: Number(row.min_spend),
          label: row.label ?? "",
        })),
        commissionRate: rate,
      }));
    } catch (cause) {
      if (seq === loadSeq.current) fail(cause);
    } finally {
      if (seq === loadSeq.current) setHydrated(true);
    }
  }, [fail, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- initial Supabase hydration
    void load();
  }, [load]);

  // Persist guest-only state.
  useEffect(() => {
    if (!hydrated || authUser) return;
    try {
      window.localStorage.setItem(
        GUEST_KEY,
        JSON.stringify({
          cart: state.cart,
          watchlist: state.watchlist,
          following: state.following,
          recentlyViewed: state.recentlyViewed,
        })
      );
    } catch {
      /* storage unavailable */
    }
  }, [authUser, hydrated, state.cart, state.watchlist, state.following, state.recentlyViewed]);

  // Realtime: orders, messages, products, bookings.
  useEffect(() => {
    const channel = supabase
      .channel("quonnect-market-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "orders" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "products" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, () => void load())
      .on("postgres_changes", { event: "*", schema: "public", table: "bookings" }, () => void load())
      .subscribe();

    return () => {
      void supabase.removeChannel(channel);
    };
  }, [load, supabase]);

  const auth = useMemo(() => {
    const authClient = supabase.auth;
    return authClient;
  }, [supabase]);

  useEffect(() => {
    const { data } = auth.onAuthStateChange(() => {
      void load();
    });
    return () => data.subscription.unsubscribe();
  }, [auth, load]);

  const getProduct = useCallback(
    (id: string) => allProducts.find((product) => product.id === id),
    [allProducts]
  );
  const getVendor = useCallback((id: string) => allVendors[id], [allVendors]);
  const getVendorBySlug = useCallback(
    (slug: string) => Object.values(allVendors).find((vendor) => vendor.slug === slug),
    [allVendors]
  );

  const cartGroups = useMemo(
    () => groupCartByVendor(state.cart, getProduct),
    [state.cart, getProduct]
  );
  const totalCartQty = useMemo(() => cartCount(state.cart), [state.cart]);

  const currentBid = useCallback(
    (product: Product) => {
      const productBids = state.bids.filter((bid) => bid.productId === product.id);
      const highest = productBids.reduce((max, bid) => Math.max(max, bid.amount), 0);
      return Math.max(product.auction?.currentBid ?? 0, highest);
    },
    [state.bids]
  );
  const bidCount = useCallback(
    (product: Product) => {
      const count = state.bids.filter((bid) => bid.productId === product.id).length;
      return (product.auction?.bids ?? 0) + count;
    },
    [state.bids]
  );

  const signIn = useCallback(
    async (email: string, password: string) => {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });
      if (signInError) throw new Error(signInError.message);

      const user = data.user;
      const [profile, vendor] = user
        ? await Promise.all([
            account.getProfile(supabase, user.id).catch(() => null),
            catalog.getMyVendor(supabase, user.id).catch(() => null),
          ])
        : [null, null];

      // Let `onAuthStateChange` hydrate the market in the background so the
      // sign-in button can hand off to the destination without a long wait.
      return { role: roleFor(profile?.role, Boolean(vendor)) };
    },
    [supabase]
  );

  const signUp = useCallback(
    async (input: SignUpInput) => {
      const email = input.email.trim().toLowerCase();
      const { data, error: signUpError } = await supabase.auth.signUp({
        email,
        password: input.password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/confirm?next=/account`,
          data: {
            full_name: input.fullName || email.split("@")[0],
            phone: input.phone || null,
            account_type: input.businessName ? "vendor" : "customer",
            business_name: input.businessName ?? null,
          },
        },
      });
      if (signUpError) throw new Error(signUpError.message);

      // Supabase returns a user with no identities when the email already
      // exists (so it never reveals account existence). Treat that as a
      // "sign in instead" signal rather than a fresh account.
      const alreadyRegistered = (data.user?.identities?.length ?? 0) === 0;
      return { needsConfirmation: !data.session && !alreadyRegistered, alreadyRegistered };
    },
    [supabase]
  );

  /**
   * Single-entry account detection.
   *
   * `shouldCreateUser: false` asks Supabase to check for an existing identity.
   * When the email exists it succeeds (and sends the one-time sign-in link we
   * offer as an alternative to the password). When it does not, Supabase
   * returns 422 "Signups not allowed for otp".
   */
  const detectAccount = useCallback(
    async (email: string, next?: string): Promise<"existing" | "new"> => {
      const address = email.trim().toLowerCase();
      const redirect = safeRedirectPath(next, "/account");
      const { error } = await supabase.auth.signInWithOtp({
        email: address,
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(redirect)}`,
        },
      });
      if (!error) return "existing";
      if (error.status === 422 || /signups not allowed for otp/i.test(error.message)) {
        return "new";
      }
      const wrapped = new Error(error.message) as Error & { code?: string; status?: number };
      wrapped.code = error.code;
      wrapped.status = error.status;
      throw wrapped;
    },
    [supabase]
  );

  const sendMagicLink = useCallback(
    async (email: string, next?: string) => {
      const redirect = safeRedirectPath(next, "/account");
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          shouldCreateUser: false,
          emailRedirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(redirect)}`,
        },
      });
      if (error) throw new Error(error.message);
    },
    [supabase]
  );

  const signInWithProvider = useCallback(
    async (provider: "google" | "facebook" | "apple", next?: string) => {
      const redirect = safeRedirectPath(next, "/account");
      const { error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/auth/confirm?next=${encodeURIComponent(redirect)}`,
        },
      });
      if (error) throw new Error(error.message);
    },
    [supabase]
  );

  const sendPhoneOtp = useCallback(
    async (phone: string) => {
      const { error } = await supabase.auth.signInWithOtp({ phone: phone.trim() });
      if (error) throw new Error(error.message);
    },
    [supabase]
  );

  const verifyPhoneOtp = useCallback(
    async (phone: string, token: string) => {
      const { error } = await supabase.auth.verifyOtp({
        phone: phone.trim(),
        token: token.trim(),
        type: "sms",
      });
      if (error) throw new Error(error.message);
      await load();
    },
    [load, supabase]
  );

  const signOut = useCallback(async () => {
    await supabase.auth.signOut();
    setAuthUser(null);
    setMyVendor(null);
    mergedGuestCart.current = false;
    setState({ ...emptyState, ...readGuest() });
    pushToast("Signed out", undefined, "info");
  }, [pushToast, supabase]);

  const sendPasswordReset = useCallback(
    async (email: string) => {
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim().toLowerCase(), {
        redirectTo: `${window.location.origin}/auth/confirm?next=/reset-password`,
      });
      if (resetError) throw new Error(resetError.message);
    },
    [supabase]
  );

  const updatePassword = useCallback(
    async (password: string) => {
      const { error: updateError } = await supabase.auth.updateUser({ password });
      if (updateError) throw new Error(updateError.message);
    },
    [supabase]
  );

  const addToCart = useCallback<MarketContextValue["addToCart"]>(
    (product, options) => {
      const qty = options?.qty ?? 1;
      const unitPrice = options?.unitPrice ?? product.priceNum;

      if (authUser) {
        void commerce
          .addCartItem(supabase, {
            customerId: authUser.id,
            productId: product.id,
            vendorId: product.vendorId,
            qty,
            unitPrice,
            size: options?.size,
            color: options?.color,
            offerId: options?.offerId,
          })
          .then(() => commerce.listCart(supabase, authUser.id))
          .then((rows) => setState((prev) => ({ ...prev, cart: rows.map(mapCartLine) })))
          .catch(fail);
      } else {
        const key = [product.id, options?.size ?? "", options?.color ?? "", options?.offerId ?? ""].join("::");
        setState((prev) => {
          const existing = prev.cart.find((line) => line.key === key);
          return {
            ...prev,
            cart: existing
              ? prev.cart.map((line) => (line.key === key ? { ...line, qty: line.qty + qty } : line))
              : [
                  ...prev.cart,
                  {
                    key,
                    productId: product.id,
                    qty,
                    size: options?.size,
                    color: options?.color,
                    unitPrice,
                    addedAt: Date.now(),
                    offerId: options?.offerId,
                  },
                ],
          };
        });
      }

      pushToast(
        "Added to cart",
        `${product.name}${options?.size ? ` · ${options.size}` : ""}${options?.color ? ` · ${options.color}` : ""}`
      );
    },
    [authUser, fail, pushToast, supabase]
  );

  const setQty = useCallback(
    (key: string, qty: number) => {
      if (authUser) {
        void commerce
          .updateCartQty(supabase, key, qty)
          .then(() => commerce.listCart(supabase, authUser.id))
          .then((rows) => setState((prev) => ({ ...prev, cart: rows.map(mapCartLine) })))
          .catch(fail);
      } else {
        setState((prev) => ({
          ...prev,
          cart:
            qty <= 0
              ? prev.cart.filter((line) => line.key !== key)
              : prev.cart.map((line) => (line.key === key ? { ...line, qty } : line)),
        }));
      }
    },
    [authUser, fail, supabase]
  );

  const removeLine = useCallback(
    (key: string) => {
      if (authUser) {
        void commerce
          .removeCartItem(supabase, key)
          .then(() => commerce.listCart(supabase, authUser.id))
          .then((rows) => setState((prev) => ({ ...prev, cart: rows.map(mapCartLine) })))
          .catch(fail);
      } else {
        setState((prev) => ({ ...prev, cart: prev.cart.filter((line) => line.key !== key) }));
      }
    },
    [authUser, fail, supabase]
  );

  const clearCart = useCallback(() => {
    if (authUser) {
      void commerce
        .clearCart(supabase, authUser.id)
        .then(() => setState((prev) => ({ ...prev, cart: [] })))
        .catch(fail);
    } else {
      setState((prev) => ({ ...prev, cart: [] }));
    }
  }, [authUser, fail, supabase]);

  const toggleWatch = useCallback(
    (productId: string) => {
      if (authUser) {
        void account
          .toggleWatchlist(supabase, authUser.id, productId)
          .then((added) =>
            setState((prev) => ({
              ...prev,
              watchlist: added
                ? [...prev.watchlist, productId]
                : prev.watchlist.filter((id) => id !== productId),
            }))
          )
          .catch(fail);
      } else {
        setState((prev) => ({
          ...prev,
          watchlist: prev.watchlist.includes(productId)
            ? prev.watchlist.filter((id) => id !== productId)
            : [...prev.watchlist, productId],
        }));
      }
    },
    [authUser, fail, supabase]
  );

  const toggleFollow = useCallback(
    (vendorId: string) => {
      if (authUser) {
        void account
          .toggleFollow(supabase, authUser.id, vendorId)
          .then((added) =>
            setState((prev) => ({
              ...prev,
              following: added
                ? [...prev.following, vendorId]
                : prev.following.filter((id) => id !== vendorId),
            }))
          )
          .catch(fail);
      } else {
        setState((prev) => ({
          ...prev,
          following: prev.following.includes(vendorId)
            ? prev.following.filter((id) => id !== vendorId)
            : [...prev.following, vendorId],
        }));
      }
    },
    [authUser, fail, supabase]
  );

  const recordProductView = useCallback((productId: string) => {
    setState((prev) => {
      if (prev.recentlyViewed[0] === productId) return prev;
      return {
        ...prev,
        recentlyViewed: [productId, ...prev.recentlyViewed.filter((id) => id !== productId)].slice(0, 12),
      };
    });
  }, []);

  const submitOffer = useCallback(
    (product: Product, amount: number, message?: string) => {
      if (!authUser) {
        pushToast("Sign in to make an offer", "Your offer is attached to your account.", "info");
        return;
      }
      void account
        .createOffer(supabase, {
          product_id: product.id,
          vendor_id: product.vendorId,
          customer_id: authUser.id,
          buyer_name: state.user.name,
          amount,
          list_price: product.priceNum,
          message: message ?? null,
        })
        .then(() => load())
        .then(() => pushToast("Offer sent to seller", `UGX ${amount.toLocaleString()}`))
        .catch(fail);
    },
    [authUser, fail, load, pushToast, state.user.name, supabase]
  );

  const respondToOffer = useCallback(
    (offerId: string, action: "accept" | "counter" | "decline", counterAmount?: number) => {
      void account
        .updateOffer(supabase, offerId, {
          status: action === "accept" ? "accepted" : action === "counter" ? "countered" : "declined",
          counter_amount: action === "counter" ? counterAmount ?? null : null,
        })
        .then(() => load())
        .then(() => pushToast(action === "accept" ? "Offer accepted" : action === "counter" ? "Counter-offer sent" : "Offer declined"))
        .catch(fail);
    },
    [fail, load, pushToast, supabase]
  );

  const acceptCounter = useCallback(
    (offerId: string) => {
      void account
        .updateOffer(supabase, offerId, { status: "accepted" })
        .then(() => load())
        .then(() => pushToast("Counter-offer accepted"))
        .catch(fail);
    },
    [fail, load, pushToast, supabase]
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
      if (!authUser) {
        pushToast("Sign in to bid", "Bids are attached to your account.", "info");
        return false;
      }
      void catalog
        .placeBid(supabase, {
          product_id: product.id,
          customer_id: authUser.id,
          buyer_name: state.user.name,
          amount,
        })
        .then(() => load())
        .then(() => pushToast("You're the highest bidder", `UGX ${amount.toLocaleString()}`))
        .catch(fail);
      return true;
    },
    [authUser, currentBid, fail, load, pushToast, state.user.name, supabase]
  );

  const placeOrder = useCallback(
    async (input: PlaceOrderInput) => {
      if (!authUser) throw new Error("Sign in to checkout");
      const checkoutId = crypto.randomUUID();
      const checkoutRef = `QM-${Math.floor(1000 + Math.random() * 9000)}`;

      for (const vendorId of input.vendorIds) {
        const lines = state.cart.filter((line) => getProduct(line.productId)?.vendorId === vendorId);
        if (!lines.length) continue;
        const method = input.fulfillment[vendorId] ?? "pickup";
        await commerce.checkoutOrder(supabase, {
          vendorId,
          items: lines.map((line) => ({
            product_id: line.productId,
            qty: line.qty,
            size: line.size,
            color: line.color,
            offer_id: line.offerId,
          })),
          deliveryMethod: method,
          promoCode: input.promos[vendorId],
          deliveryAddress: (input.address ?? null) as Json,
          paymentMethod: input.paymentMethod,
          buyerName: input.buyerName,
          buyerPhone: input.buyerPhone,
          checkoutId,
          checkoutRef,
        });
      }

      await commerce.clearCart(supabase, authUser.id, input.vendorIds);
      await load();
      pushToast("Payment held in escrow", `Order ${checkoutRef} is confirmed. We'll protect it until delivery.`);
      return checkoutRef;
    },
    [authUser, getProduct, load, pushToast, state.cart, supabase]
  );

  const advanceGroup = useCallback(
    (orderId: string, vendorId: string, next: OrderStatus) => {
      if (!myVendor) return;
      void commerce
        .findVendorOrder(supabase, orderId, vendorId)
        .then(async (order) => {
          if (!order) throw new Error("Order not found");
          const allowed = nextStatusMap(order.status as OrderStatus);
          if (allowed !== next) throw new Error("That status change is not allowed");
          await commerce.advanceOrderStatus(supabase, order.id, next);
          await load();
        })
        .then(() => pushToast("Fulfilment updated", `Order ${orderId} is now ${next.replace("_", " ")}.`))
        .catch(fail);
    },
    [fail, load, myVendor, pushToast, supabase]
  );

  const confirmDelivery = useCallback(
    (orderId: string, vendorId: string) => {
      void commerce
        .findVendorOrder(supabase, orderId, vendorId)
        .then(async (order) => {
          if (!order) throw new Error("Order not found");
          await commerce.confirmOrderDelivery(supabase, order.id);
          await load();
        })
        .then(() => pushToast("Escrow released", "Thanks for confirming — the seller has been paid."))
        .catch(fail);
    },
    [fail, load, pushToast, supabase]
  );

  const openClaim = useCallback(
    (orderId: string, vendorId: string, reason: string, detail: string) => {
      void commerce
        .findVendorOrder(supabase, orderId, vendorId)
        .then(async (order) => {
          if (!order) throw new Error("Order not found");
          await commerce.openOrderClaim(supabase, order.id, reason, detail);
          await load();
        })
        .then(() => pushToast("Claim opened", "Our resolution team will review within 24 hours. Escrow is frozen."))
        .catch(fail);
    },
    [fail, load, pushToast, supabase]
  );

  const resolveClaim = useCallback(
    (claimId: string, outcome: "resolved" | "refunded") => {
      void account
        .updateClaim(supabase, claimId, { status: outcome })
        .then(() => load())
        .then(() =>
          pushToast(outcome === "refunded" ? "Buyer refunded" : "Claim resolved", outcome === "refunded" ? "Funds returned from escrow." : "Seller payout released.")
        )
        .catch(fail);
    },
    [fail, load, pushToast, supabase]
  );

  const addAddress = useCallback(
    async (address: Omit<Address, "id">) => {
      if (!authUser) throw new Error("Sign in to save an address");
      const created = (await account.createAddress(supabase, {
        customer_id: authUser.id,
        label: address.label,
        recipient: address.recipient,
        phone: address.phone,
        line1: address.line1,
        city: address.city,
        region: address.region,
        is_default: address.isDefault ?? false,
      })) as { id: string } | null;
      await load();
      pushToast("Address saved");
      if (!created) throw new Error("Address was not saved");
      return created.id;
    },
    [authUser, load, pushToast, supabase]
  );

  const removeAddress = useCallback(
    (id: string) => {
      void account
        .deleteAddress(supabase, id)
        .then(() => load())
        .catch(fail);
    },
    [fail, load, supabase]
  );

  const setDefaultAddress = useCallback(
    (id: string) => {
      if (!authUser) return;
      void account
        .setDefaultAddress(supabase, authUser.id, id)
        .then(() => load())
        .catch(fail);
    },
    [authUser, fail, load, supabase]
  );

  const updateApplication = useCallback(
    (id: string, status: "approved" | "rejected", note?: string) => {
      const application = state.applications.find((item) => item.id === id);
      void account
        .updateApplication(supabase, id, { status, note: note ?? null })
        .then(async () => {
          if (status === "approved" && application?.applicantUserId) {
            const vendor = await catalog.getMyVendor(supabase, application.applicantUserId);
            if (vendor) await adminData.setVendorStatus(supabase, vendor.id, true, true);
          }
          await load();
        })
        .then(() => pushToast(status === "approved" ? "Vendor approved" : "Application declined"))
        .catch(fail);
    },
    [fail, load, pushToast, state.applications, supabase]
  );

  const submitApplication = useCallback(
    async (application: Omit<VendorApplication, "id" | "submittedAt" | "status">) => {
      if (!authUser) throw new Error("Sign in to apply");
      const vendorId = await catalog.becomeVendor(supabase, {
        businessName: application.businessName,
        category: application.category,
        location: application.city,
        phone: application.phone,
        description: application.note,
      });
      const created = (await account.submitApplication(supabase, {
        applicant_user_id: authUser.id,
        business_name: application.businessName,
        owner: application.owner,
        phone: application.phone,
        city: application.city,
        category: application.category,
        nin_status: application.ninStatus,
        payout_method: application.payoutMethod,
      })) as { id: string } | null;
      await load();
      pushToast("Application submitted", `Stall ${vendorId.slice(0, 8)} is in the approval queue.`);
      if (!created) throw new Error("Application was not saved");
      return created.id;
    },
    [authUser, load, pushToast, supabase]
  );

  const setCommissionRate = useCallback(
    (rate: number) => {
      const next = Math.min(0.2, Math.max(0, rate));
      void account
        .setCommissionRate(supabase, next)
        .then(() => setState((prev) => ({ ...prev, commissionRate: next })))
        .then(() => pushToast("Commission updated", `${(next * 100).toFixed(1)}% platform fee`))
        .catch(fail);
    },
    [fail, pushToast, supabase]
  );

  const addPromo = useCallback(
    (promo: Omit<PromoCode, "id">) => {
      if (!myVendor) return;
      void catalog
        .createPromo(supabase, {
          vendor_id: myVendor.id,
          code: promo.code.toUpperCase(),
          percent: promo.percent,
          max_discount: promo.maxDiscount,
          min_spend: promo.minSpend,
          label: promo.label,
        })
        .then(() => load())
        .then(() => pushToast("Promotion created", `${promo.code} · ${promo.percent}% off`))
        .catch(fail);
    },
    [fail, load, myVendor, pushToast, supabase]
  );

  const removePromo = useCallback(
    (id: string) => {
      void catalog
        .deletePromo(supabase, id)
        .then(() => load())
        .catch(fail);
    },
    [fail, load, supabase]
  );

  const addProduct = useCallback(
    (product: Omit<Product, "id" | "vendorId" | "sold" | "rating" | "reviewCount">) => {
      if (!myVendor) {
        pushToast("Vendor profile required", "Open your stall first.", "error");
        return;
      }
      const category = categories.find((item) => item.id === product.category);
      void catalog
        .createProduct(supabase, {
          vendor_id: myVendor.id,
          category_id: category?.dbId ?? null,
          category: product.category,
          name: product.name,
          description: product.desc,
          price: product.priceNum,
          stock: product.stock,
          is_active: true,
          is_featured: product.featured ?? false,
          condition: product.condition,
          sizes: product.sizes ?? [],
          colors: (product.colors ?? []) as unknown as Json,
          market_meta: {
            bg: product.bg,
            sold: 0,
            trending: product.trending ?? false,
            acceptsOffers: product.acceptsOffers ?? false,
            delivery: product.delivery,
            specs: product.specs ?? [],
            colors: product.colors ?? [],
          } as unknown as Json,
          photo_url: product.image ?? null,
          photo_urls: product.image ? [product.image] : [],
        })
        .then(() => load())
        .then(() => pushToast("Listing published", `${product.name} is live on your stall.`))
        .catch(fail);
    },
    [categories, fail, load, myVendor, pushToast, supabase]
  );

  const updateProduct = useCallback(
    async (productId: string, patch: Partial<Product>) => {
      const category = patch.category
        ? categories.find((item) => item.id === patch.category)
        : undefined;

      const row: Partial<ProductRow> = {};
      if (patch.name !== undefined) row.name = patch.name;
      if (patch.desc !== undefined) row.description = patch.desc;
      if (patch.priceNum !== undefined) row.price = Math.max(0, Math.round(patch.priceNum));
      if (patch.stock !== undefined) row.stock = Math.max(0, Math.floor(patch.stock));
      if (patch.featured !== undefined) row.is_featured = patch.featured;
      if (patch.condition !== undefined) row.condition = patch.condition;
      if (category) {
        row.category_id = category.dbId ?? null;
        row.category = category.id;
      }
      if (patch.images !== undefined) {
        const images = patch.images.filter((url) => typeof url === "string" && url.trim());
        row.photo_urls = images;
        row.photo_url = images[0] ?? null;
      } else if (patch.image !== undefined) {
        row.photo_url = patch.image || null;
        row.photo_urls = patch.image ? [patch.image] : [];
      }
      if (patch.dealPercent !== undefined) {
        row.discount_pct = Math.max(0, Math.min(90, Math.round(patch.dealPercent)));
      }

      try {
        if (Object.keys(row).length) {
          await catalog.updateProduct(supabase, productId, row);
        }
        if (patch.acceptsOffers !== undefined) {
          await catalog.updateProductMarketMeta(supabase, productId, {
            acceptsOffers: patch.acceptsOffers,
          });
        }
        await load();
        pushToast("Listing updated");
      } catch (cause) {
        fail(cause);
        throw cause;
      }
    },
    [categories, fail, load, pushToast, supabase]
  );

  const uploadProductPhoto = useCallback(
    async (file: File) => {
      if (!myVendor) throw new Error("Vendor profile required");
      return catalog.uploadProductImage(supabase, myVendor.id, file);
    },
    [myVendor, supabase]
  );


  const saveStall = useCallback(
    async (patch: { stallName: string; description: string; location: string; bannerUrl?: string; logoUrl?: string }) => {
      if (!myVendor) throw new Error("Vendor profile required");
      await catalog.updateVendor(supabase, myVendor.id, {
        stall_name: patch.stallName,
        description: patch.description,
        location: patch.location,
        banner_url: patch.bannerUrl ?? myVendor.banner,
        logo_url: patch.logoUrl ?? undefined,
      });
      await load();
      pushToast("Stall updated");
    },
    [load, myVendor, pushToast, supabase]
  );

  const createBooking = useCallback(
    async (input: { title: string; bookingDate: string; timeSlot?: string; contactName: string; contactPhone: string; notes?: string }) => {
      if (!authUser || !myVendor) throw new Error("Vendor profile required");
      await commerce.createBooking(supabase, {
        vendor_id: myVendor.id,
        customer_id: authUser.id,
        title: input.title,
        booking_date: input.bookingDate,
        time_slot: input.timeSlot ?? null,
        contact_name: input.contactName,
        contact_phone: input.contactPhone,
        notes: input.notes ?? null,
        status: "pending",
      });
      await load();
      pushToast("Booking saved");
    },
    [authUser, load, myVendor, pushToast, supabase]
  );

  const updateBookingStatus = useCallback(
    (bookingId: string, status: Booking["status"]) => {
      void commerce
        .updateBooking(supabase, bookingId, { status })
        .then(() => load())
        .then(() => pushToast("Booking updated"))
        .catch(fail);
    },
    [fail, load, pushToast, supabase]
  );

  const updateStock = useCallback(
    (productId: string, stock: number) => {
      void catalog
        .updateStock(supabase, productId, stock)
        .then(() => load())
        .then(() => pushToast("Stock updated", `${Math.max(0, Math.floor(stock))} units now available.`))
        .catch(fail);
    },
    [fail, load, pushToast, supabase]
  );

  const removeProduct = useCallback(
    (productId: string) => {
      void catalog
        .deleteProduct(supabase, productId)
        .then(() => load())
        .then(() => pushToast("Listing removed"))
        .catch(fail);
    },
    [fail, load, pushToast, supabase]
  );

  const sendMessage = useCallback(
    (vendorId: string, text: string) => {
      if (!authUser) {
        pushToast("Sign in to message the seller", undefined, "info");
        return;
      }
      void messaging
        .getOrCreateConversation(supabase, authUser.id, vendorId)
        .then((conversation) =>
          messaging.sendMessage(supabase, {
            conversationId: conversation.id,
            senderId: authUser.id,
            senderRole: "customer",
            body: text,
          })
        )
        .then(() => load())
        .catch(fail);
    },
    [authUser, fail, load, pushToast, supabase]
  );

  const replyAsVendor = useCallback(
    (vendorId: string, text: string) => {
      if (!authUser || !myVendor) return;
      const conversation = state.messages.find((message) => message.vendorId === vendorId);
      if (!conversation) {
        pushToast("No conversation yet", "A customer has to message the stall first.", "error");
        return;
      }
      void messaging
        .listConversations(supabase, { vendorId: myVendor.id })
        .then((rows) => {
          const convo = rows[0];
          if (!convo) throw new Error("No conversation found");
          return messaging.sendMessage(supabase, {
            conversationId: convo.id,
            senderId: authUser.id,
            senderRole: "vendor",
            body: text,
          });
        })
        .then(() => load())
        .catch(fail);
    },
    [authUser, fail, load, myVendor, pushToast, state.messages, supabase]
  );

  const markNotificationsRead = useCallback(() => {
    if (!authUser) return;
    void account
      .markNotificationsRead(supabase, authUser.id)
      .then(() => setState((prev) => ({ ...prev, notifications: prev.notifications.map((n) => ({ ...n, read: true })) })))
      .catch(fail);
  }, [authUser, fail, supabase]);

  const value: MarketContextValue = {
    ...state,
    hydrated,
    error,
    toasts,
    allProducts,
    allVendors,
    categories,
    checkoutVendorIds,
    authUser,
    myVendor,
    getProduct,
    getVendor,
    getVendorBySlug,
    cartGroups,
    totalCartQty,
    currentBid,
    bidCount,
    refresh: load,
    signIn,
    signUp,
    detectAccount,
    sendMagicLink,
    signInWithProvider,
    sendPhoneOtp,
    verifyPhoneOtp,
    signOut,
    sendPasswordReset,
    updatePassword,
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
    updateProduct,
    uploadProductPhoto,
    saveStall,
    createBooking,
    updateBookingStatus,
    updateStock,
    removeProduct,
    sendMessage,
    replyAsVendor,
    markNotificationsRead,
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
