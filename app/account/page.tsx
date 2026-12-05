"use client";

// app/account/page.tsx
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowRight,
  Bell,
  Check,
  ChevronRight,
  Heart,
  LayoutGrid,
  LifeBuoy,
  Loader2,
  LogOut,
  MapPin,
  MessageSquareText,
  Package,
  Pencil,
  Plus,
  Send,
  Settings as SettingsIcon,
  ShieldCheck,
  ShoppingBag,
  Star,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { useToast } from "../../context/ToastContext";
import { formatPrice, PRODUCTS } from "../../lib/products";
import { Product } from "../../lib/types";
import { ProductVisual } from "../../components/ProductVisual";
import { OrderProgress, StatusBadge } from "../../components/OrderTracker";
import {
  TRACK_STEPS,
  fetchMyOrders,
  formatDate,
  getStepIndex,
  isPending,
  itemCount,
} from "../../lib/ordersApi";
import type { ApiOrder } from "../../lib/ordersApi";

/* ------------------------------ types & constants ------------------------------ */

type Tab = "overview" | "orders" | "wishlist" | "reviews" | "addresses" | "settings";
type Toast = (message: string) => void;

type Review = { id: string; productId: string; rating: number; comment: string; date: string };
type Address = {
  id: string;
  label: string;
  line1: string;
  line2?: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
};
type NotifPrefs = { orderUpdates: boolean; promotions: boolean; restock: boolean };
type OrdersState = { status: "loading" | "ready" | "error"; items: ApiOrder[]; total: number };

const DEFAULT_PREFS: NotifPrefs = { orderUpdates: true, promotions: false, restock: true };

const TABS: { id: Tab; label: string; icon: React.ElementType }[] = [
  { id: "overview", label: "Overview", icon: LayoutGrid },
  { id: "orders", label: "Orders", icon: Package },
  { id: "wishlist", label: "Wishlist", icon: Heart },
  { id: "reviews", label: "Reviews", icon: MessageSquareText },
  { id: "addresses", label: "Addresses", icon: MapPin },
  { id: "settings", label: "Settings", icon: SettingsIcon },
];

const isTab = (value: string | null): value is Tab => TABS.some((t) => t.id === value);

// Shared styles. Inputs are 16px on phones so iOS does not zoom on focus.
const card = "rounded-2xl border border-gray-200 bg-white p-4 sm:p-6";
const input =
  "w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-base sm:text-sm font-medium placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-black focus:border-transparent transition-shadow disabled:cursor-not-allowed disabled:bg-gray-50 disabled:text-gray-500";
const primaryBtn =
  "inline-flex items-center justify-center gap-2 rounded-full bg-black px-6 py-3 text-sm font-bold text-white transition hover:bg-gray-800 active:scale-[0.98] disabled:opacity-60 disabled:active:scale-100";
const eyebrow = "text-xs font-bold uppercase tracking-[0.15em] text-gray-400";

/* ------------------------------ helpers ------------------------------ */

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  return ((parts[0]?.[0] ?? "") + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

function loadLocal<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function saveLocal<T>(key: string, value: T) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // storage unavailable: ignore
  }
}

/* ------------------------------ main ------------------------------ */

function AccountContent() {
  const { user, isLoading, logOut } = useAuth();
  const { wishlist } = useCart();
  const { showToast } = useToast();
  const router = useRouter();
  const tabParam = useSearchParams().get("tab");

  const [tab, setTab] = useState<Tab>(isTab(tabParam) ? tabParam : "overview");
  const [orders, setOrders] = useState<OrdersState>({ status: "loading", items: [], total: 0 });
  const [reviews, setReviews] = useState<Review[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [loggingOut, setLoggingOut] = useState(false);

  const userKey = user?.email;

  useEffect(() => {
    if (!isLoading && !user) router.replace("/login");
  }, [isLoading, user, router]);

  useEffect(() => {
    if (!userKey) return;
    setReviews(loadLocal(`reviews_${userKey}`, []));
    setAddresses(loadLocal(`addresses_${userKey}`, []));
  }, [userKey]);

  const loadOrders = useCallback(async () => {
    setOrders((prev) => ({ ...prev, status: "loading" }));
    try {
      const data = await fetchMyOrders(1, 10);
      setOrders({ status: "ready", items: data.items, total: data.totalCount });
    } catch {
      setOrders({ status: "error", items: [], total: 0 });
    }
  }, []);

  useEffect(() => {
    if (userKey) void loadOrders();
  }, [userKey, loadOrders]);

  if (isLoading || !user) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 pb-40 pt-40 text-gray-400">
        <Loader2 size={22} className="animate-spin" />
        <span className="text-sm font-medium">Loading account…</span>
      </div>
    );
  }

  const changeTab = (next: Tab) => {
    setTab(next);
    router.replace(next === "overview" ? "/account" : `/account?tab=${next}`, { scroll: false });
  };

  const handleLogOut = async () => {
    setLoggingOut(true);
    await logOut();
    router.push("/");
  };

  const persistReviews = (next: Review[]) => {
    setReviews(next);
    saveLocal(`reviews_${user.email}`, next);
  };

  const persistAddresses = (next: Address[]) => {
    setAddresses(next);
    saveLocal(`addresses_${user.email}`, next);
  };

  const wishlistProducts = PRODUCTS.filter((p) => wishlist.includes(p.id));

  // Reviewable = things the customer ordered (falls back to the full catalogue).
  const orderedIds = new Set(orders.items.flatMap((o) => o.items.map((i) => i.productId)));
  const fromOrders = PRODUCTS.filter((p) => orderedIds.has(p.id));
  const reviewable = fromOrders.length > 0 ? fromOrders : PRODUCTS;

  const counts: Partial<Record<Tab, number>> = {
    orders: orders.total,
    wishlist: wishlistProducts.length,
    reviews: reviews.length,
    addresses: addresses.length,
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-16 pt-24 sm:px-6 md:pt-32">
      {/* Hero */}
      <section className="rounded-3xl bg-black p-5 text-white sm:p-8">
        <div className="flex items-center gap-4">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-white text-lg font-black text-black sm:h-16 sm:w-16">
            {getInitials(user.fullName)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-gray-400">My account</p>
            <h1 className="font-display truncate text-xl font-bold tracking-tight sm:text-3xl">
              Hi, {user.fullName.split(" ")[0]}
            </h1>
            <p className="truncate text-xs text-gray-400 sm:text-sm">{user.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogOut}
            disabled={loggingOut}
            aria-label="Log out"
            className="inline-flex shrink-0 items-center gap-2 rounded-full border border-white/25 p-2.5 text-sm font-semibold transition-colors hover:bg-white hover:text-black disabled:opacity-50 sm:px-4"
          >
            {loggingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
            <span className="hidden sm:inline">{loggingOut ? "Logging out…" : "Log out"}</span>
          </button>
        </div>

        <dl className="mt-6 grid grid-cols-3 gap-2 sm:gap-3">
          {[
            { label: "Orders", value: orders.total },
            { label: "Wishlist", value: wishlistProducts.length },
            { label: "Reviews", value: reviews.length },
          ].map(({ label, value }) => (
            <div key={label} className="rounded-2xl bg-white/10 px-3 py-3 text-center sm:px-5 sm:py-4 sm:text-left">
              <dd className="text-xl font-black leading-none sm:text-2xl">{value}</dd>
              <dt className="mt-1 text-[10px] font-semibold uppercase tracking-wide text-gray-400 sm:text-[11px]">
                {label}
              </dt>
            </div>
          ))}
        </dl>
      </section>

      {/* Tabs: scrolls sideways on phones, wraps on larger screens */}
      <nav
        aria-label="Account sections"
        className="-mx-4 mt-5 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:mt-6 sm:px-0 [&::-webkit-scrollbar]:hidden"
      >
        <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
          {TABS.map(({ id, label, icon: Icon }) => {
            const count = counts[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => changeTab(id)}
                aria-current={tab === id ? "page" : undefined}
                className={`inline-flex items-center gap-2 whitespace-nowrap rounded-full px-4 py-2.5 text-sm font-semibold transition-colors ${
                  tab === id ? "bg-black text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                <Icon size={15} />
                {label}
                {typeof count === "number" && count > 0 && (
                  <span
                    className={`min-w-[18px] rounded-full px-1.5 py-0.5 text-center text-[10px] font-bold ${
                      tab === id ? "bg-white/20" : "bg-gray-200"
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </nav>

      <div className="mt-6">
        {tab === "overview" && <OverviewTab orders={orders} onTab={changeTab} />}
        {tab === "orders" && <OrdersTab orders={orders} onRetry={loadOrders} />}
        {tab === "wishlist" && <WishlistTab products={wishlistProducts} />}
        {tab === "reviews" && (
          <ReviewsTab reviews={reviews} products={reviewable} onChange={persistReviews} showToast={showToast} />
        )}
        {tab === "addresses" && (
          <AddressesTab addresses={addresses} onChange={persistAddresses} showToast={showToast} />
        )}
        {tab === "settings" && <SettingsTab showToast={showToast} />}
      </div>
    </div>
  );
}

/* ------------------------------ overview ------------------------------ */

function Tile({
  label,
  icon: Icon,
  href,
  onClick,
}: {
  label: string;
  icon: React.ElementType;
  href?: string;
  onClick?: () => void;
}) {
  const cls =
    "group flex flex-col items-start gap-3 rounded-2xl border border-gray-200 p-4 text-left transition hover:border-black hover:bg-black hover:text-white";
  const body = (
    <>
      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-100 text-black transition-colors group-hover:bg-white">
        <Icon size={16} />
      </span>
      <span className="text-sm font-semibold">{label}</span>
    </>
  );

  return href ? (
    <Link href={href} className={cls}>
      {body}
    </Link>
  ) : (
    <button type="button" onClick={onClick} className={cls}>
      {body}
    </button>
  );
}

function OverviewTab({ orders, onTab }: { orders: OrdersState; onTab: (t: Tab) => void }) {
  const pending = orders.items.find((o) => isPending(o.status));
  const inProgress = orders.items.find((o) => {
    const step = getStepIndex(o.status);
    return step >= 1 && step < 4;
  });
  const featured = inProgress ?? orders.items[0];
  const step = featured ? getStepIndex(featured.status) : -1;

  return (
    <div className="space-y-4 sm:space-y-6">
      {pending && (
        <div className="flex flex-col gap-3 rounded-2xl border border-black p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
          <div className="min-w-0">
            <p className="text-sm font-bold">Order #{pending.orderNumber} is waiting for payment</p>
            <p className="text-xs text-gray-500">Finish paying to get it processed and shipped.</p>
          </div>
          <Link
            href={`/account/orders?id=${pending.id}`}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-black px-5 py-2.5 text-sm font-bold text-white transition hover:bg-gray-800"
          >
            Complete payment <ArrowRight size={14} />
          </Link>
        </div>
      )}

      <div className={card}>
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className={eyebrow}>{inProgress ? "Track your order" : "Latest order"}</h2>
          <Link
            href="/account/orders"
            className="inline-flex items-center gap-1 text-xs font-bold text-gray-500 transition-colors hover:text-black"
          >
            All orders <ArrowRight size={12} />
          </Link>
        </div>

        {orders.status === "loading" && <div className="h-24 animate-pulse rounded-xl bg-gray-100" />}

        {orders.status === "error" && (
          <p className="text-sm text-gray-500">We could not load your orders right now.</p>
        )}

        {orders.status === "ready" && !featured && (
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <p className="text-sm text-gray-500">You have not placed an order yet.</p>
            <Link href="/shop" className={`${primaryBtn} py-2.5`}>
              Start shopping
            </Link>
          </div>
        )}

        {orders.status === "ready" && featured && (
          <Link href={`/account/orders?id=${featured.id}`} className="group block">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-bold">#{featured.orderNumber}</p>
                <p className="text-xs text-gray-400">
                  {formatDate(featured.createdAt)} · {itemCount(featured)} item(s) · {formatPrice(featured.total)}
                </p>
              </div>
              <StatusBadge status={featured.status} />
            </div>
            <OrderProgress status={featured.status} className="mt-5" />
            <p className="mt-3 text-sm text-gray-600">
              {step >= 0 ? TRACK_STEPS[step].hint : "This order was cancelled."}
            </p>
            <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-bold">
              Track order
              <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        )}
      </div>

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <Tile label="Track orders" icon={Truck} href="/account/orders" />
        <Tile label="Wishlist" icon={Heart} onClick={() => onTab("wishlist")} />
        <Tile label="Addresses" icon={MapPin} onClick={() => onTab("addresses")} />
        <Tile label="Settings" icon={SettingsIcon} onClick={() => onTab("settings")} />
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-dashed border-gray-300 p-4 sm:flex-row sm:items-center sm:gap-4 sm:p-5">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gray-100">
          <LifeBuoy size={18} className="text-gray-500" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold">Need a hand?</p>
          <p className="text-xs text-gray-500">Track a repair or get support with an order.</p>
        </div>
        <Link
          href="/track-repair"
          className="self-start whitespace-nowrap rounded-full border border-black px-4 py-2.5 text-xs font-bold transition-colors hover:bg-black hover:text-white sm:self-auto"
        >
          Track repair
        </Link>
      </div>
    </div>
  );
}

/* ------------------------------ orders preview ------------------------------ */

function OrdersTab({ orders, onRetry }: { orders: OrdersState; onRetry: () => void }) {
  if (orders.status === "loading") {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((n) => (
          <div key={n} className="h-28 animate-pulse rounded-2xl bg-gray-100" />
        ))}
      </div>
    );
  }

  if (orders.status === "error") {
    return (
      <div className="rounded-2xl border border-gray-200 p-8 text-center">
        <p className="font-semibold">We could not load your orders</p>
        <p className="mb-5 mt-1 text-sm text-gray-500">Check your connection and try again.</p>
        <button type="button" onClick={onRetry} className={primaryBtn}>
          Try again
        </button>
      </div>
    );
  }

  if (orders.items.length === 0) {
    return (
      <EmptyState
        icon={<ShoppingBag size={30} className="text-gray-300" />}
        title="No orders yet"
        subtitle="When you place an order, it will show up here."
      />
    );
  }

  return (
    <div className="space-y-3">
      {orders.items.slice(0, 5).map((order) => (
        <Link
          key={order.id}
          href={`/account/orders?id=${order.id}`}
          className="block rounded-2xl border border-gray-200 p-4 transition hover:border-black sm:p-5"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="truncate text-sm font-bold">#{order.orderNumber}</p>
              <p className="text-xs text-gray-400">{formatDate(order.createdAt)}</p>
            </div>
            <StatusBadge status={order.status} />
          </div>
          <OrderProgress status={order.status} className="mt-4" />
          <div className="mt-3 flex items-center justify-between">
            <p className="text-sm text-gray-500">{itemCount(order)} item(s)</p>
            <p className="font-black">{formatPrice(order.total)}</p>
          </div>
        </Link>
      ))}
      <Link href="/account/orders" className={`${primaryBtn} w-full sm:w-auto`}>
        View all orders and tracking <ArrowRight size={14} />
      </Link>
    </div>
  );
}

/* ------------------------------ wishlist ------------------------------ */

function WishlistTab({ products }: { products: Product[] }) {
  if (products.length === 0) {
    return (
      <EmptyState
        icon={<Heart size={30} className="text-gray-300" />}
        title="Your wishlist is empty"
        subtitle="Tap the heart icon on any product to save it here."
      />
    );
  }

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-3">
      {products.map((p) => (
        <Link
          key={p.id}
          href={`/shop/${p.slug}`}
          className="group flex min-w-0 items-center gap-3 rounded-2xl border border-gray-200 p-3 transition hover:border-black"
        >
          <ProductVisual product={p} className="h-16 w-16 shrink-0 rounded-xl" iconSize={22} />
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold">{p.name}</p>
            <p className="text-sm font-bold">{formatPrice(p.price)}</p>
          </div>
          <ChevronRight
            size={16}
            className="shrink-0 text-gray-300 transition group-hover:translate-x-0.5 group-hover:text-black"
          />
        </Link>
      ))}
    </div>
  );
}

/* ------------------------------ reviews ------------------------------ */

function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);

  return (
    <div className="flex items-center gap-1" onMouseLeave={() => setHover(0)}>
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          type="button"
          key={n}
          onMouseEnter={() => setHover(n)}
          onClick={() => onChange(n)}
          aria-label={`${n} star${n > 1 ? "s" : ""}`}
          className="p-1"
        >
          <Star size={24} className={n <= (hover || value) ? "fill-black text-black" : "text-gray-300"} />
        </button>
      ))}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold text-gray-500">{label}</span>
      {children}
    </label>
  );
}

function ReviewsTab({
  reviews,
  products,
  onChange,
  showToast,
}: {
  reviews: Review[];
  products: Product[];
  onChange: (r: Review[]) => void;
  showToast: Toast;
}) {
  const [productId, setProductId] = useState(products[0]?.id ?? "");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  // Orders load asynchronously, so the product list can change after mount.
  useEffect(() => {
    if (editingId) return;
    if (!products.some((p) => p.id === productId)) setProductId(products[0]?.id ?? "");
  }, [products, productId, editingId]);

  const reset = () => {
    setRating(0);
    setComment("");
    setEditingId(null);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || rating === 0 || !comment.trim()) {
      showToast("Please pick a product, a rating, and add a comment.");
      return;
    }

    if (editingId) {
      onChange(
        reviews.map((r) => (r.id === editingId ? { ...r, productId, rating, comment: comment.trim() } : r))
      );
      showToast("Review updated.");
    } else {
      onChange([
        { id: `rev_${Date.now()}`, productId, rating, comment: comment.trim(), date: new Date().toISOString() },
        ...reviews,
      ]);
      showToast("Thanks, your review was submitted!");
    }
    reset();
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} className={`${card} max-w-xl space-y-5`}>
        <div>
          <h2 className="text-lg font-bold">{editingId ? "Edit review" : "Write a review"}</h2>
          <p className="text-sm text-gray-500">Tell other customers what you thought.</p>
        </div>

        <Field label="Product">
          <select value={productId} onChange={(e) => setProductId(e.target.value)} className={input}>
            {products.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>

        <div>
          <span className="mb-1.5 block text-xs font-bold text-gray-500">Your rating</span>
          <StarInput value={rating} onChange={setRating} />
        </div>

        <Field label="Your review">
          <textarea
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            rows={4}
            placeholder="What did you like or dislike? Would you recommend it?"
            className={`${input} resize-none`}
          />
        </Field>

        <div className="flex flex-wrap items-center gap-3">
          <button type="submit" className={`${primaryBtn} w-full sm:w-auto`}>
            <Send size={14} /> {editingId ? "Update review" : "Submit review"}
          </button>
          {editingId && (
            <button type="button" onClick={reset} className="text-sm font-semibold text-gray-500 hover:text-black">
              Cancel
            </button>
          )}
        </div>
      </form>

      <div>
        <h3 className={`${eyebrow} mb-4`}>Your reviews {reviews.length > 0 && `(${reviews.length})`}</h3>
        {reviews.length === 0 ? (
          <EmptyState
            icon={<MessageSquareText size={30} className="text-gray-300" />}
            title="No reviews yet"
            subtitle="Submit your first review above once you have tried a product."
          />
        ) : (
          <div className="space-y-3">
            {reviews.map((r) => {
              const product = PRODUCTS.find((p) => p.id === r.productId);
              return (
                <div key={r.id} className="flex gap-3 rounded-2xl border border-gray-200 p-4 sm:gap-4 sm:p-5">
                  {product && <ProductVisual product={product} className="h-14 w-14 shrink-0 rounded-xl" iconSize={20} />}
                  <div className="min-w-0 flex-1">
                    <div className="mb-1 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <p className="truncate text-sm font-bold">{product?.name ?? "Product"}</p>
                      <div className="flex gap-0.5">
                        {Array.from({ length: r.rating }).map((_, i) => (
                          <Star key={i} size={12} className="fill-black text-black" />
                        ))}
                      </div>
                    </div>
                    <p className="mb-3 text-sm leading-relaxed text-gray-600">{r.comment}</p>
                    <div className="flex items-center justify-between gap-3">
                      <p className="text-xs text-gray-400">{formatDate(r.date)}</p>
                      <div className="flex items-center gap-4">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(r.id);
                            setProductId(r.productId);
                            setRating(r.rating);
                            setComment(r.comment);
                            window.scrollTo({ top: 0, behavior: "smooth" });
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-black"
                        >
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onChange(reviews.filter((x) => x.id !== r.id));
                            if (editingId === r.id) reset();
                            showToast("Review removed.");
                          }}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-red-600"
                        >
                          <Trash2 size={12} /> Delete
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------ addresses ------------------------------ */

const EMPTY_ADDRESS = { label: "", line1: "", line2: "", city: "", postalCode: "" };

function AddressesTab({
  addresses,
  onChange,
  showToast,
}: {
  addresses: Address[];
  onChange: (a: Address[]) => void;
  showToast: Toast;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_ADDRESS);

  const close = () => {
    setForm(EMPTY_ADDRESS);
    setEditingId(null);
    setShowForm(false);
  };

  const set = (key: keyof typeof EMPTY_ADDRESS) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [key]: e.target.value });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.label.trim() || !form.line1.trim() || !form.city.trim() || !form.postalCode.trim()) {
      showToast("Please fill in the required address fields.");
      return;
    }

    if (editingId) {
      onChange(addresses.map((a) => (a.id === editingId ? { ...a, ...form } : a)));
      showToast("Address updated.");
    } else {
      onChange([...addresses, { id: `addr_${Date.now()}`, isDefault: addresses.length === 0, ...form }]);
      showToast("Address added.");
    }
    close();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">Saved addresses</h2>
        {!showForm && (
          <button type="button" onClick={() => setShowForm(true)} className={`${primaryBtn} px-4 py-2.5 text-xs`}>
            <Plus size={14} /> Add address
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={submit} className={`${card} relative max-w-xl space-y-4`}>
          <button
            type="button"
            onClick={close}
            aria-label="Close form"
            className="absolute right-4 top-4 text-gray-300 transition-colors hover:text-black"
          >
            <X size={16} />
          </button>
          <h3 className="text-sm font-bold">{editingId ? "Edit address" : "New address"}</h3>

          <Field label="Label">
            <input value={form.label} onChange={set("label")} placeholder="Home, Work, etc." className={input} />
          </Field>
          <Field label="Address line 1">
            <input value={form.line1} onChange={set("line1")} className={input} />
          </Field>
          <Field label="Address line 2 (optional)">
            <input value={form.line2} onChange={set("line2")} className={input} />
          </Field>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Field label="City">
              <input value={form.city} onChange={set("city")} className={input} />
            </Field>
            <Field label="Postal code">
              <input value={form.postalCode} onChange={set("postalCode")} inputMode="numeric" className={input} />
            </Field>
          </div>

          <button type="submit" className={`${primaryBtn} w-full sm:w-auto`}>
            <Check size={15} /> {editingId ? "Save changes" : "Save address"}
          </button>
        </form>
      )}

      {addresses.length === 0 && !showForm ? (
        <EmptyState
          icon={<MapPin size={30} className="text-gray-300" />}
          title="No saved addresses"
          subtitle="Add an address to speed up checkout next time."
        />
      ) : (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4">
          {addresses.map((a) => (
            <div key={a.id} className="relative rounded-2xl border border-gray-200 p-4 sm:p-5">
              {a.isDefault && (
                <span className="absolute right-4 top-4 rounded-full bg-black px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                  Default
                </span>
              )}
              <p className="mb-1 text-sm font-bold">{a.label}</p>
              <p className="text-sm leading-relaxed text-gray-600">
                {a.line1}
                {a.line2 && <>, {a.line2}</>}
                <br />
                {a.city}, {a.postalCode}
              </p>
              <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-gray-100 pt-4">
                {!a.isDefault && (
                  <button
                    type="button"
                    onClick={() => onChange(addresses.map((x) => ({ ...x, isDefault: x.id === a.id })))}
                    className="text-xs font-semibold text-gray-500 hover:text-black"
                  >
                    Set as default
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setEditingId(a.id);
                    setForm({ label: a.label, line1: a.line1, line2: a.line2 ?? "", city: a.city, postalCode: a.postalCode });
                    setShowForm(true);
                  }}
                  className="ml-auto inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-black"
                >
                  <Pencil size={12} /> Edit
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onChange(addresses.filter((x) => x.id !== a.id));
                    showToast("Address removed.");
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-gray-500 hover:text-red-600"
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/* ------------------------------ settings (profile + preferences) ------------------------------ */

function Toggle({ checked, label, onChange }: { checked: boolean; label: string; onChange: () => void }) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={onChange}
      className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${checked ? "bg-black" : "bg-gray-200"}`}
    >
      <span
        className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-[22px]" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

const PREF_ROWS: { key: keyof NotifPrefs; title: string; desc: string }[] = [
  { key: "orderUpdates", title: "Order updates", desc: "Payment, shipping and delivery changes." },
  { key: "promotions", title: "Promotions and offers", desc: "Sales, discount codes and subscriber pricing." },
  { key: "restock", title: "Back-in-stock alerts", desc: "Get notified when wishlist items return." },
];

function SettingsTab({ showToast }: { showToast: Toast }) {
  const { user, updateProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [saving, setSaving] = useState(false);
  const [prefs, setPrefs] = useState<NotifPrefs>(DEFAULT_PREFS);

  const prefsKey = `prefs_${user?.email}`;

  useEffect(() => {
    setPrefs(loadLocal(prefsKey, DEFAULT_PREFS));
  }, [prefsKey]);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateProfile({ fullName, phone });
    setSaving(false);
    showToast(res.ok ? "Profile updated." : res.error || "Could not update your profile. Try again.");
  };

  const togglePref = (key: keyof NotifPrefs) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    saveLocal(prefsKey, next);
    showToast("Preferences saved.");
  };

  if (!user) return null;

  return (
    <div className="grid max-w-5xl gap-4 sm:gap-6 lg:grid-cols-2">
      <form onSubmit={saveProfile} className={`${card} space-y-5 lg:row-span-2`}>
        <h2 className="text-lg font-bold">Profile</h2>

        <Field label="Full name">
          <input value={fullName} onChange={(e) => setFullName(e.target.value)} className={input} />
        </Field>
        <Field label="Email address">
          <input value={user.email} disabled className={input} />
        </Field>
        <Field label="Phone number">
          <input
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            type="tel"
            placeholder="082 000 0000"
            className={input}
          />
        </Field>

        <button type="submit" disabled={saving} className={`${primaryBtn} w-full sm:w-auto`}>
          {saving ? (
            <>
              <Loader2 size={15} className="animate-spin" /> Saving…
            </>
          ) : (
            <>
              <Check size={15} /> Save changes
            </>
          )}
        </button>
      </form>

      <div className={card}>
        <div className="mb-5 flex items-center gap-2">
          <Bell size={16} className="text-gray-400" />
          <h2 className="text-lg font-bold">Notifications</h2>
        </div>
        <div className="space-y-5">
          {PREF_ROWS.map(({ key, title, desc }) => (
            <div key={key} className="flex items-center justify-between gap-4">
              <div className="min-w-0">
                <p className="text-sm font-semibold">{title}</p>
                <p className="text-xs text-gray-500">{desc}</p>
              </div>
              <Toggle checked={prefs[key]} label={title} onChange={() => togglePref(key)} />
            </div>
          ))}
        </div>
      </div>

      <div className={card}>
        <div className="mb-5 flex items-center gap-2">
          <ShieldCheck size={16} className="text-gray-400" />
          <h2 className="text-lg font-bold">Security</h2>
        </div>
        <div className="space-y-3">
          <Link
            href="/forgot-password"
            className="flex items-center justify-between rounded-xl border border-gray-200 px-4 py-3.5 transition-colors hover:border-black"
          >
            <span className="text-sm font-semibold">Change password</span>
            <ChevronRight size={15} className="text-gray-300" />
          </Link>
          <button
            type="button"
            onClick={() => showToast("Please contact support to close your account.")}
            className="flex w-full items-center justify-between rounded-xl border border-gray-200 px-4 py-3.5 text-left transition-colors hover:border-red-300 hover:bg-red-50/50"
          >
            <span className="text-sm font-semibold text-red-600">Delete account</span>
            <ChevronRight size={15} className="text-red-300" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------ shared ------------------------------ */

function EmptyState({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle: string;
}) {
  return (
    <div className="rounded-2xl border border-dashed border-gray-300 p-8 text-center sm:p-10">
      <div className="mx-auto mb-3 w-fit">{icon}</div>
      <p className="mb-1 font-semibold">{title}</p>
      <p className="mb-5 text-sm text-gray-500">{subtitle}</p>
      <Link href="/shop" className={`${primaryBtn} py-2.5`}>
        Browse the shop
      </Link>
    </div>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="pt-32 text-center text-gray-400">Loading…</div>}>
      <AccountContent />
    </Suspense>
  );
}