"use client";

// app/account/page.tsx
import { Suspense, useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import { formatPrice } from "../../lib/products";
import { StatusBadge } from "../../components/OrderTracker";
import { fetchMyOrders, formatDate, isPending, itemCount } from "../../lib/ordersApi";
import type { ApiOrder } from "../../lib/ordersApi";

type Tab = "orders" | "profile";
type OrdersState = { status: "loading" | "ready" | "error"; items: ApiOrder[]; total: number };

// Older links used ?tab=overview|orders|settings; keep them working.
function tabFromParam(value: string | null): Tab {
  return value === "profile" || value === "settings" ? "profile" : "orders";
}

function AccountContent() {
  const { user, isLoading, logOut } = useAuth();
  const { showToast } = useToast();
  const router = useRouter();
  const tabParam = useSearchParams().get("tab");

  const [tab, setTab] = useState<Tab>(tabFromParam(tabParam));
  const [orders, setOrders] = useState<OrdersState>({ status: "loading", items: [], total: 0 });
  const [loggingOut, setLoggingOut] = useState(false);

  const userKey = user?.email;

  useEffect(() => {
    if (!isLoading && !user) router.replace("/login");
  }, [isLoading, user, router]);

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
      <div className="flex flex-col items-center justify-center gap-3 py-40 text-neutral-400">
        <Loader2 size={20} className="animate-spin" />
        <span className="text-sm">Loading account…</span>
      </div>
    );
  }

  const changeTab = (next: Tab) => {
    setTab(next);
    router.replace(next === "orders" ? "/account" : `/account?tab=${next}`, { scroll: false });
  };

  const handleLogOut = async () => {
    setLoggingOut(true);
    await logOut();
    router.push("/");
  };

  const pending = orders.items.find((o) => isPending(o.status));

  return (
    <div className="mx-auto max-w-3xl px-4 pb-8 pt-10 md:px-8 md:pt-14">
      <header className="mb-8 flex items-end justify-between gap-4">
        <div className="min-w-0">
          <h1 className="font-display text-3xl md:text-4xl">Account</h1>
          <p className="mt-2 truncate text-sm text-neutral-500">
            {user.fullName} · {user.email}
          </p>
        </div>
        <button
          type="button"
          onClick={handleLogOut}
          disabled={loggingOut}
          className="shrink-0 text-[13px] underline underline-offset-4 hover:opacity-60 disabled:opacity-50"
        >
          {loggingOut ? "Logging out…" : "Log out"}
        </button>
      </header>

      {pending && (
        <div className="mb-8 flex flex-col gap-3 border border-neutral-900 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="min-w-0">
            <p className="text-[14px] font-medium">Order #{pending.orderNumber} is waiting for payment</p>
            <p className="text-xs text-neutral-500">Finish paying to get it processed and shipped.</p>
          </div>
          <Link
            href={`/account/orders?id=${pending.id}`}
            className="flex h-10 shrink-0 items-center justify-center bg-neutral-900 px-6 text-[13px] font-medium text-white hover:bg-neutral-700"
          >
            Complete payment
          </Link>
        </div>
      )}

      <nav aria-label="Account sections" className="mb-8 flex gap-8 border-b border-neutral-200">
        {(
          [
            ["orders", "Orders"],
            ["profile", "Profile"],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => changeTab(id)}
            aria-current={tab === id ? "page" : undefined}
            className={`-mb-px border-b py-3 text-[13px] transition-colors ${
              tab === id
                ? "border-neutral-900 font-medium text-black"
                : "border-transparent text-neutral-500 hover:text-black"
            }`}
          >
            {label}
          </button>
        ))}
      </nav>

      {tab === "orders" && <OrdersTab orders={orders} onRetry={loadOrders} />}
      {tab === "profile" && <ProfileTab showToast={showToast} />}
    </div>
  );
}

/* ------------------------------ orders ------------------------------ */

function OrdersTab({ orders, onRetry }: { orders: OrdersState; onRetry: () => void }) {
  if (orders.status === "loading") {
    return (
      <div className="space-y-3">
        {[0, 1, 2].map((n) => (
          <div key={n} className="h-20 animate-pulse bg-neutral-100" />
        ))}
      </div>
    );
  }

  if (orders.status === "error") {
    return (
      <div className="py-12 text-center">
        <p className="text-[15px]">We could not load your orders</p>
        <p className="mb-5 mt-1 text-sm text-neutral-500">Check your connection and try again.</p>
        <button
          type="button"
          onClick={onRetry}
          className="border border-neutral-900 px-8 py-3 text-[13px] transition-colors hover:bg-neutral-900 hover:text-white"
        >
          Try again
        </button>
      </div>
    );
  }

  if (orders.items.length === 0) {
    return (
      <div className="py-12 text-center">
        <p className="text-[15px]">No orders yet</p>
        <p className="mb-5 mt-1 text-sm text-neutral-500">When you place an order, it will show up here.</p>
        <Link
          href="/shop"
          className="inline-flex border border-neutral-900 px-8 py-3 text-[13px] transition-colors hover:bg-neutral-900 hover:text-white"
        >
          Browse the shop
        </Link>
      </div>
    );
  }

  return (
    <div>
      <ul>
        {orders.items.slice(0, 5).map((order) => (
          <li key={order.id} className="border-b border-neutral-200">
            <Link
              href={`/account/orders?id=${order.id}`}
              className="flex items-center justify-between gap-4 py-5 transition-colors hover:bg-neutral-50"
            >
              <div className="min-w-0">
                <p className="truncate text-[14px] font-medium">#{order.orderNumber}</p>
                <p className="mt-1 text-xs text-neutral-500">
                  {formatDate(order.createdAt)} · {itemCount(order)} item{itemCount(order) !== 1 ? "s" : ""}
                </p>
              </div>
              <div className="flex shrink-0 flex-col items-end gap-1.5">
                <span className="text-[14px]">{formatPrice(order.total)}</span>
                <StatusBadge status={order.status} />
              </div>
            </Link>
          </li>
        ))}
      </ul>
      <Link
        href="/account/orders"
        className="mt-6 inline-block text-[13px] underline underline-offset-4 hover:opacity-60"
      >
        View all orders and tracking
      </Link>
    </div>
  );
}

/* ------------------------------ profile ------------------------------ */

function ProfileTab({ showToast }: { showToast: (message: string) => void }) {
  const { user, updateProfile } = useAuth();
  const [fullName, setFullName] = useState(user?.fullName ?? "");
  const [phone, setPhone] = useState(user?.phone ?? "");
  const [saving, setSaving] = useState(false);

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    const res = await updateProfile({ fullName, phone });
    setSaving(false);
    showToast(res.ok ? "Profile updated." : res.error || "Could not update your profile. Try again.");
  };

  if (!user) return null;

  return (
    <form onSubmit={saveProfile} className="max-w-md space-y-5">
      <Field label="Full name">
        <input value={fullName} onChange={(e) => setFullName(e.target.value)} className="input" />
      </Field>
      <Field label="Email">
        <input value={user.email} disabled className="input bg-neutral-50 text-neutral-500" />
      </Field>
      <Field label="Phone">
        <input
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          type="tel"
          placeholder="082 000 0000"
          className="input"
        />
      </Field>

      <button
        type="submit"
        disabled={saving}
        className="flex h-12 w-full items-center justify-center gap-2 bg-neutral-900 text-[13px] font-medium text-white transition-colors hover:bg-neutral-700 disabled:opacity-60 sm:w-auto sm:px-10"
      >
        {saving ? (
          <>
            <Loader2 size={14} className="animate-spin" /> Saving…
          </>
        ) : (
          "Save changes"
        )}
      </button>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="label mb-2 block">{label}</span>
      {children}
    </label>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="py-32 text-center text-sm text-neutral-400">Loading…</div>}>
      <AccountContent />
    </Suspense>
  );
}
