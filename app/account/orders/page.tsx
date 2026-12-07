"use client";

// app/account/orders/page.tsx
// Full order history with live tracking. Supports deep links like
// /account/orders?id=<orderId> (opens and scrolls to that order).

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ChevronDown,
  CreditCard,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  ShoppingBag,
} from "lucide-react";
import { useAuth } from "../../../context/AuthContext";
import { useToast } from "../../../context/ToastContext";
import { formatPrice } from "../../../lib/products";
import {
  ApiError,
  fetchMyOrder,
  fetchMyOrders,
  formatDate,
  getStepIndex,
  isPending,
  itemCount,
  startOrderPayment,
} from "../../../lib/ordersApi";
import type { ApiOrder } from "../../../lib/ordersApi";
import { OrderProgress, OrderTracker, StatusBadge } from "../../../components/OrderTracker";

type Filter = "all" | "active" | "delivered" | "cancelled";

const PAGE_SIZE = 10;

const FILTERS: { id: Filter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "active", label: "In progress" },
  { id: "delivered", label: "Delivered" },
  { id: "cancelled", label: "Cancelled" },
];

function matchesFilter(order: ApiOrder, filter: Filter) {
  const step = getStepIndex(order.status);
  if (filter === "active") return step >= 0 && step < 4;
  if (filter === "delivered") return step === 4;
  if (filter === "cancelled") return step === -1;
  return true;
}

/* ------------------------------------------------------------------ */

function OrdersContent() {
  const { user, isLoading } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const deepId = useSearchParams().get("id");

  const [orders, setOrders] = useState<ApiOrder[]>([]);
  const [state, setState] = useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = useState<Error | null>(null);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [openId, setOpenId] = useState<string | null>(deepId);
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [payingId, setPayingId] = useState<string | null>(null);

  const userKey = user?.email;

  useEffect(() => {
    if (!isLoading && !user) router.replace("/login");
  }, [isLoading, user, router]);

  const load = useCallback(async () => {
    setState("loading");
    try {
      const data = await fetchMyOrders(1, PAGE_SIZE);
      let items = data.items;

      // A deep-linked order might not be on the first page.
      if (deepId && !items.some((o) => o.id === deepId)) {
        try {
          items = [await fetchMyOrder(deepId), ...items];
        } catch {
          // ignore: order may not belong to this user
        }
      }

      setOrders(items);
      setPage(1);
      setTotalPages(data.totalPages);
      setState("ready");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) {
        router.replace("/login");
        return;
      }
      setError(e instanceof Error ? e : new Error("Something went wrong."));
      setState("error");
    }
  }, [deepId, router]);

  useEffect(() => {
    if (userKey) void load();
  }, [userKey, load]);

  // Scroll to the deep-linked order once the list is on screen.
  useEffect(() => {
    if (state !== "ready" || !deepId) return;
    document
      .getElementById(`order-${deepId}`)
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [state, deepId]);

  // Coming back from PayFast, the payment confirmation can lag a few seconds.
  // Poll the deep-linked order while it is still pending.
  const deepStatus = orders.find((o) => o.id === deepId)?.status;

  useEffect(() => {
    if (!deepId || !deepStatus || !isPending(deepStatus)) return;

    let tries = 0;
    const timer = setInterval(async () => {
      tries += 1;
      try {
        const fresh = await fetchMyOrder(deepId);
        setOrders((prev) => prev.map((o) => (o.id === fresh.id ? fresh : o)));
        if (!isPending(fresh.status)) clearInterval(timer);
      } catch {
        clearInterval(timer);
      }
      if (tries >= 10) clearInterval(timer);
    }, 4000);

    return () => clearInterval(timer);
  }, [deepId, deepStatus]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await fetchMyOrders(page + 1, PAGE_SIZE);
      setOrders((prev) => [
        ...prev,
        ...data.items.filter((n) => !prev.some((o) => o.id === n.id)),
      ]);
      setPage(page + 1);
      setTotalPages(data.totalPages);
    } catch (e) {
      showToast(e instanceof Error ? e.message : "Could not load more orders.");
    } finally {
      setLoadingMore(false);
    }
  };

  const handlePay = async (id: string) => {
    setPayingId(id);
    try {
      window.location.href = await startOrderPayment(id);
    } catch (e) {
      setPayingId(null);
      showToast(e instanceof Error ? e.message : "Could not start payment.");
    }
  };

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return orders.filter(
      (o) =>
        matchesFilter(o, filter) &&
        (!q ||
          o.orderNumber.toLowerCase().includes(q) ||
          o.items.some((i) => i.productName.toLowerCase().includes(q)))
    );
  }, [orders, filter, query]);

  if (isLoading || !user) {
    return (
      <div className="flex flex-col items-center justify-center gap-3 pb-40 pt-20 text-gray-400">
        <Loader2 size={22} className="animate-spin" />
        <span className="text-sm font-medium">Loading orders…</span>
      </div>
    );
  }

  const sessionExpired = error instanceof ApiError && error.status === 401;

  return (
    <div className="mx-auto max-w-4xl px-4 pb-16 pt-10 sm:px-6 md:pt-14">
      <Link
        href="/account"
        className="inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 transition-colors hover:text-black"
      >
        <ArrowLeft size={15} /> My account
      </Link>

      <div className="mt-4 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-medium tracking-tight sm:text-4xl">My orders</h1>
          <p className="mt-1 text-sm text-gray-500">Track, review and pay for your orders.</p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={state === "loading"}
          aria-label="Refresh orders"
          className="inline-flex shrink-0 items-center gap-2 rounded-none border border-gray-200 px-3.5 py-2.5 text-sm font-semibold transition-colors hover:border-black disabled:opacity-50"
        >
          <RefreshCw size={14} className={state === "loading" ? "animate-spin" : ""} />
          <span className="hidden sm:inline">Refresh</span>
        </button>
      </div>

      {/* Search + filters */}
      <div className="mt-6 space-y-3">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by order number or product"
            className="w-full rounded-none border border-gray-200 bg-white py-3 pl-11 pr-4 text-base font-medium placeholder:text-gray-400 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-black sm:text-sm"
          />
        </div>

        <div className="-mx-4 overflow-x-auto px-4 [scrollbar-width:none] sm:mx-0 sm:px-0 [&::-webkit-scrollbar]:hidden">
          <div className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
            {FILTERS.map(({ id, label }) => {
              const count = orders.filter((o) => matchesFilter(o, id)).length;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setFilter(id)}
                  className={`inline-flex items-center gap-2 whitespace-nowrap rounded-none px-4 py-2 text-sm font-semibold transition-colors ${
                    filter === id ? "bg-black text-white" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {label}
                  <span
                    className={`min-w-[18px] rounded-none px-1.5 py-0.5 text-center text-[10px] font-medium ${
                      filter === id ? "bg-white/20" : "bg-gray-200"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Body */}
      <div className="mt-6 space-y-4">
        {state === "loading" &&
          [0, 1, 2].map((n) => (
            <div key={n} className="animate-pulse rounded-none border border-gray-200 p-5">
              <div className="flex justify-between gap-4">
                <div className="space-y-2">
                  <div className="h-4 w-40 rounded bg-gray-200" />
                  <div className="h-3 w-24 rounded bg-gray-100" />
                </div>
                <div className="h-6 w-24 rounded-full bg-gray-200" />
              </div>
              <div className="mt-5 h-1.5 rounded-full bg-gray-100" />
            </div>
          ))}

        {state === "error" && (
          <div className="rounded-none border border-gray-200 p-8 text-center">
            <p className="font-semibold">
              {sessionExpired ? "Your session has expired" : "We could not load your orders"}
            </p>
            <p className="mb-5 mt-1 text-sm text-gray-500">
              {sessionExpired ? "Please log in again to see your orders." : error?.message}
            </p>
            {sessionExpired ? (
              <Link href="/login" className="inline-block rounded-none bg-black px-6 py-2.5 text-sm font-medium text-white hover:bg-gray-800">
                Log in
              </Link>
            ) : (
              <button
                type="button"
                onClick={() => void load()}
                className="rounded-none bg-black px-6 py-2.5 text-sm font-medium text-white hover:bg-gray-800"
              >
                Try again
              </button>
            )}
          </div>
        )}

        {state === "ready" && orders.length === 0 && (
          <div className="rounded-none border border-dashed border-gray-300 p-10 text-center">
            <ShoppingBag size={30} className="mx-auto mb-3 text-gray-300" />
            <p className="mb-1 font-semibold">No orders yet</p>
            <p className="mb-5 text-sm text-gray-500">When you place an order, it will show up here.</p>
            <Link href="/shop" className="inline-block rounded-none bg-black px-6 py-2.5 text-sm font-medium text-white hover:bg-gray-800">
              Browse the shop
            </Link>
          </div>
        )}

        {state === "ready" && orders.length > 0 && visible.length === 0 && (
          <p className="rounded-none border border-dashed border-gray-300 p-10 text-center text-sm text-gray-500">
            No orders match your search.
          </p>
        )}

        {state === "ready" &&
          visible.map((order) => (
            <OrderCard
              key={order.id}
              order={order}
              open={openId === order.id}
              paying={payingId === order.id}
              onToggle={() => setOpenId(openId === order.id ? null : order.id)}
              onPay={() => void handlePay(order.id)}
            />
          ))}

        {state === "ready" && page < totalPages && (
          <div className="pt-2 text-center">
            <button
              type="button"
              onClick={() => void loadMore()}
              disabled={loadingMore}
              className="inline-flex items-center gap-2 rounded-none border border-black px-6 py-3 text-sm font-medium transition-colors hover:bg-black hover:text-white disabled:opacity-60"
            >
              {loadingMore && <Loader2 size={14} className="animate-spin" />}
              {loadingMore ? "Loading…" : "Load older orders"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */

function OrderCard({
  order,
  open,
  paying,
  onToggle,
  onPay,
}: {
  order: ApiOrder;
  open: boolean;
  paying: boolean;
  onToggle: () => void;
  onPay: () => void;
}) {
  const step = getStepIndex(order.status);
  const count = itemCount(order);
  const address = order.shippingAddress;

  return (
    <article
      id={`order-${order.id}`}
      className={`scroll-mt-28 overflow-hidden rounded-none border bg-white transition-shadow ${
        open ? "border-black shadow-sm" : "border-gray-200 hover:border-gray-300"
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="block w-full p-4 text-left sm:p-5"
      >
        <span className="flex items-start justify-between gap-3">
          <span className="block min-w-0">
            <span className="block truncate text-sm font-medium sm:text-base">#{order.orderNumber}</span>
            <span className="block text-xs text-gray-400">
              {formatDate(order.createdAt)} · {count} item{count === 1 ? "" : "s"}
            </span>
          </span>
          <StatusBadge status={order.status} />
        </span>

        <OrderProgress status={order.status} className="mt-4" />

        <span className="mt-3 flex items-center justify-between gap-3">
          <span className="font-semibold">{formatPrice(order.total)}</span>
          <span className="inline-flex items-center gap-1 text-xs font-medium text-gray-500">
            {open ? "Hide details" : "Track order"}
            <ChevronDown size={14} className={`transition-transform ${open ? "rotate-180" : ""}`} />
          </span>
        </span>
      </button>

      {open && (
        <div className="space-y-6 border-t border-gray-100 bg-gray-50/60 p-4 sm:p-6">
          {isPending(order.status) && (
            <div className="flex flex-col gap-3 rounded-none border border-black bg-white p-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-medium">Payment not confirmed yet</p>
                <p className="text-xs text-gray-500">
                  Already paid? This page updates by itself. Otherwise you can finish paying now.
                </p>
              </div>
              <button
                type="button"
                onClick={onPay}
                disabled={paying}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-none bg-black px-5 py-2.5 text-sm font-medium text-white transition hover:bg-gray-800 disabled:opacity-60"
              >
                {paying ? <Loader2 size={14} className="animate-spin" /> : <CreditCard size={14} />}
                {paying ? "Redirecting…" : "Complete payment"}
              </button>
            </div>
          )}

          {step === -1 ? (
            <p className="rounded-none border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700">
              This order was cancelled.
            </p>
          ) : (
            <div className="rounded-none border border-gray-200 bg-white p-4 sm:p-6">
              <OrderTracker status={order.status} />
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            {/* Items + totals */}
            <section className="rounded-none border border-gray-200 bg-white p-4 sm:p-5">
              <h3 className="mb-3 text-xs font-medium uppercase tracking-[0.15em] text-gray-400">Items</h3>
              <ul className="divide-y divide-gray-100">
                {order.items.map((item) => (
                  <li key={`${item.productId}-${item.sku ?? ""}`} className="flex items-start justify-between gap-4 py-2.5 text-sm">
                    <span className="min-w-0">
                      <span className="block font-semibold">{item.productName}</span>
                      <span className="text-xs text-gray-400">
                        {item.quantity} × {formatPrice(item.unitPrice)}
                      </span>
                    </span>
                    <span className="shrink-0 font-semibold">{formatPrice(item.unitPrice * item.quantity)}</span>
                  </li>
                ))}
              </ul>
              <dl className="mt-3 space-y-1.5 border-t border-gray-100 pt-3 text-sm">
                <div className="flex justify-between text-gray-500">
                  <dt>Subtotal</dt>
                  <dd>{formatPrice(order.subtotal)}</dd>
                </div>
                <div className="flex justify-between text-gray-500">
                  <dt>Shipping</dt>
                  <dd>{order.shipping > 0 ? formatPrice(order.shipping) : "Free"}</dd>
                </div>
                {order.tax > 0 && (
                  <div className="flex justify-between text-gray-500">
                    <dt>Tax</dt>
                    <dd>{formatPrice(order.tax)}</dd>
                  </div>
                )}
                <div className="flex justify-between pt-1 text-base font-semibold">
                  <dt>Total</dt>
                  <dd>{formatPrice(order.total)}</dd>
                </div>
              </dl>
            </section>

            {/* Delivery + payment */}
            <section className="space-y-5 rounded-none border border-gray-200 bg-white p-4 sm:p-5">
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.15em] text-gray-400">
                  <MapPin size={13} /> Delivery address
                </h3>
                <p className="text-sm leading-relaxed text-gray-700">
                  {address.line1}
                  <br />
                  {address.city}, {address.province} {address.postalCode}
                  <br />
                  {address.country}
                  {address.phone && (
                    <>
                      <br />
                      {address.phone}
                    </>
                  )}
                </p>
              </div>
              <div>
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-medium uppercase tracking-[0.15em] text-gray-400">
                  <CreditCard size={13} /> Payment
                </h3>
                <p className="text-sm text-gray-700">{order.paymentMethod}</p>
                <p className="text-xs text-gray-400">Last updated {formatDate(order.updatedAt)}</p>
              </div>
            </section>
          </div>
        </div>
      )}
    </article>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<div className="pt-12 text-center text-gray-400">Loading…</div>}>
      <OrdersContent />
    </Suspense>
  );
}