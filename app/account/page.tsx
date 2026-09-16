"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  User,
  Package,
  Heart,
  LogOut,
  ChevronRight,
  ShoppingBag,
  Loader2,
  Mail,
  Phone as PhoneIcon,
  Check,
  LayoutGrid,
  MessageSquareText,
  MapPin,
  Settings as SettingsIcon,
  Star,
  Plus,
  Pencil,
  Trash2,
  Bell,
  Gift,
  ShieldCheck,
  ArrowRight,
  Send,
  X,
  HelpCircle,
} from "lucide-react";
import { useAuth } from "../../context/AuthContext";
import { useCart } from "../../context/CartContext";
import { getOrdersForEmail } from "../../lib/orders";
import { formatPrice, PRODUCTS } from "../../lib/products";
import { Order, Product } from "../../lib/types";
import { ProductVisual } from "../../components/ProductVisual";
import { useToast } from "../../context/ToastContext";

type Tab = "overview" | "profile" | "orders" | "wishlist" | "reviews" | "addresses" | "settings";

type Review = {
  id: string;
  productId: string;
  rating: number;
  comment: string;
  date: string;
};

type Address = {
  id: string;
  label: string;
  line1: string;
  line2?: string;
  city: string;
  postalCode: string;
  isDefault: boolean;
};

type NotifPrefs = {
  orderUpdates: boolean;
  promotions: boolean;
  restock: boolean;
};

const DEFAULT_PREFS: NotifPrefs = {
  orderUpdates: true,
  promotions: false,
  restock: true,
};

function getInitials(name: string) {
  const parts = name.trim().split(/\s+/);
  const first = parts[0]?.[0] || "";
  const last = parts.length > 1 ? parts[parts.length - 1][0] : "";
  return (first + last).toUpperCase();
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
    // ignore write errors (e.g. storage disabled)
  }
}

function AccountContent() {
  const { user, isLoading, logOut, updateProfile } = useAuth();
  const { wishlist } = useCart();
  const { showToast } = useToast();
  const router = useRouter();
  const searchParams = useSearchParams();

  const [tab, setTab] = useState<Tab>((searchParams.get("tab") as Tab) || "overview");
  const [orders, setOrders] = useState<Order[]>([]);
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const [reviews, setReviews] = useState<Review[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [prefs, setPrefs] = useState<NotifPrefs>(DEFAULT_PREFS);

  useEffect(() => {
    if (!isLoading && !user) router.replace("/login");
  }, [isLoading, user, router]);

  useEffect(() => {
    if (user) {
      setOrders(getOrdersForEmail(user.email));
      setFullName(user.fullName);
      setPhone(user.phone || "");
      setReviews(loadLocal(`reviews_${user.email}`, []));
      setAddresses(loadLocal(`addresses_${user.email}`, []));
      setPrefs(loadLocal(`prefs_${user.email}`, DEFAULT_PREFS));
    }
  }, [user]);

  if (isLoading || !user) {
    return (
      <div className="pt-40 pb-40 flex flex-col items-center justify-center gap-3 text-gray-400">
        <Loader2 size={22} className="animate-spin" />
        <span className="text-sm font-medium">Loading account…</span>
      </div>
    );
  }

  const wishlistProducts = PRODUCTS.filter((p) => wishlist.includes(p.id));

  // Products eligible for review: anything the user has ordered, fallback to full catalog
  const orderedProductIds = Array.from(
    new Set(orders.flatMap((o) => o.items.map((i) => i.product.id)))
  );
  const reviewableProducts = (
    orderedProductIds.length > 0
      ? PRODUCTS.filter((p) => orderedProductIds.includes(p.id))
      : PRODUCTS
  );

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    const res = await updateProfile({ fullName, phone });
    setIsSaving(false);
    if (res.ok) {
      showToast("Profile updated.");
    } else {
      showToast(res.error || "Couldn't update your profile. Try again.");
    }
  };

  const handleLogOut = async () => {
    setIsLoggingOut(true);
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

  const persistPrefs = (next: NotifPrefs) => {
    setPrefs(next);
    saveLocal(`prefs_${user.email}`, next);
  };

  const TABS: { id: Tab; label: string; icon: React.ElementType; count?: number }[] = [
    { id: "overview", label: "Overview", icon: LayoutGrid },
    { id: "profile", label: "Profile", icon: User },
    { id: "orders", label: "Order History", icon: Package, count: orders.length },
    { id: "wishlist", label: "Wishlist", icon: Heart, count: wishlistProducts.length },
    { id: "reviews", label: "My Reviews", icon: MessageSquareText, count: reviews.length },
    { id: "addresses", label: "Addresses", icon: MapPin, count: addresses.length },
    { id: "settings", label: "Settings", icon: SettingsIcon },
  ];

  return (
    <div className="max-w-6xl mx-auto px-3 sm:px-4 md:px-6 pt-20 sm:pt-24 md:pt-32 pb-12 sm:pb-16 md:pb-20">
      {/* Header */}
      <div className="mb-6 sm:mb-8 md:mb-10 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <span className="text-[11px] sm:text-xs font-bold uppercase tracking-[0.18em] text-gray-400">Account</span>
            <h1 className="font-display text-2xl sm:text-3xl md:text-4xl font-bold mt-1.5 tracking-tight truncate">
              Hi, {user.fullName.split(" ")[0]}
            </h1>
            <p className="text-xs sm:text-sm text-gray-500 mt-1">Manage your orders, profile and preferences.</p>
          </div>
          <div className="lg:hidden w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-black text-white font-black text-xs sm:text-sm flex items-center justify-center shrink-0">
            {getInitials(user.fullName)}
          </div>
        </div>
       

        {/* Quick stats strip */}
        <div className="flex gap-3 overflow-x-auto">
          <StatPill value={orders.length} label="Orders" />
          <StatPill value={wishlistProducts.length} label="Wishlist" />
          <StatPill value={reviews.length} label="Reviews" />
        </div>
      </div>

      <div className="grid lg:grid-cols-4 gap-6 lg:gap-8">
        {/* Sidebar */}
        <aside className="lg:col-span-1">
          <div className="lg:sticky lg:top-28 space-y-4">
            {/* Avatar card — desktop only */}
            <div className="hidden lg:flex items-center gap-3 border border-gray-200 rounded-2xl p-4">
              <div className="w-11 h-11 rounded-full bg-black text-white font-black text-sm flex items-center justify-center shrink-0">
                {getInitials(user.fullName)}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-bold truncate">{user.fullName}</p>
                <p className="text-xs text-gray-400 truncate">{user.email}</p>
              </div>
            </div>

            <nav className="hidden lg:flex lg:flex-col gap-1.5">
              {TABS.map(({ id, label, icon: Icon, count }) => (
                <button
                  key={id}
                  onClick={() => setTab(id)}
                  className={`flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold whitespace-nowrap transition-all duration-150 shrink-0 ${
                    tab === id
                      ? "bg-black text-white shadow-sm"
                      : "text-gray-600 hover:bg-gray-100"
                  }`}
                >
                  <Icon size={16} />
                  {label}
                  {typeof count === "number" && count > 0 && (
                    <span
                      className={`ml-auto text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center ${
                        tab === id ? "bg-white/20 text-white" : "bg-gray-200 text-gray-600"
                      }`}
                    >
                      {count}
                    </span>
                  )}
                </button>
              ))}
              <button
                onClick={handleLogOut}
                disabled={isLoggingOut}
                className="flex items-center gap-2.5 px-4 py-3 rounded-xl text-sm font-semibold text-gray-600 hover:bg-red-50 hover:text-red-600 transition-colors whitespace-nowrap shrink-0 disabled:opacity-50"
              >
                {isLoggingOut ? <Loader2 size={16} className="animate-spin" /> : <LogOut size={16} />}
                {isLoggingOut ? "Logging out…" : "Log Out"}
              </button>
            </nav>
          </div>
        </aside>

        {/* Main content */}
        <div className="lg:col-span-3 min-w-0">
          {tab === "overview" && (
            <OverviewTab
              user={user}
              orders={orders}
              wishlistProducts={wishlistProducts}
              reviewsCount={reviews.length}
              addressesCount={addresses.length}
              onNavigate={setTab}
            />
          )}

          {tab === "profile" && (
            <div className="border border-gray-200 rounded-2xl p-4 sm:p-6 md:p-8 max-w-xl shadow-sm">
              <div className="flex items-center gap-3 mb-5 lg:hidden pb-5 border-b border-gray-100">
                <div className="w-12 h-12 rounded-full bg-black text-white font-black text-sm flex items-center justify-center shrink-0">
                  {getInitials(user.fullName)}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold truncate">{user.fullName}</p>
                  <p className="text-xs text-gray-400 truncate">{user.email}</p>
                </div>
              </div>

              <h2 className="font-bold text-lg mb-5">Profile Details</h2>

              <form onSubmit={handleSaveProfile} className="space-y-5">
                <label className="block">
                  <span className="block text-xs font-bold text-gray-500 mb-1.5">Full Name</span>
                  <input
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    className="w-full border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-black/80 focus:border-transparent transition-shadow"
                  />
                </label>

                <label className="block">
                  <span className="block text-xs font-bold text-gray-500 mb-1.5">Email Address</span>
                  <div className="relative">
                    <Mail size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" />
                    <input
                      value={user.email}
                      disabled
                      className="w-full border border-gray-200 rounded-xl pl-11 pr-4 py-3 text-sm font-medium bg-gray-50 text-gray-500 cursor-not-allowed"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="block text-xs font-bold text-gray-500 mb-1.5">Phone Number</span>
                  <div className="relative">
                    <PhoneIcon size={15} className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-300" />
                    <input
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="082 000 0000"
                      className="w-full border border-gray-200 rounded-xl pl-11 pr-4 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-black/80 focus:border-transparent transition-shadow"
                    />
                  </div>
                </label>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="w-full sm:w-auto bg-black text-white font-bold px-6 py-3 rounded-full hover:bg-gray-800 active:scale-[0.98] transition-all disabled:opacity-60 disabled:active:scale-100 flex items-center justify-center gap-2"
                >
                  {isSaving ? (
                    <>
                      <Loader2 size={15} className="animate-spin" /> Saving…
                    </>
                  ) : (
                    <>
                      <Check size={15} /> Save Changes
                    </>
                  )}
                </button>
              </form>
            </div>
          )}

          {tab === "orders" && (
            <div>
              {orders.length === 0 ? (
                <EmptyState
                  icon={<ShoppingBag size={30} className="text-gray-300" />}
                  title="No orders yet"
                  subtitle="When you place an order, it will show up here."
                />
              ) : (
                <div className="space-y-4">
                  {orders.map((order) => (
                    <div
                      key={order.id}
                      className="border border-gray-200 rounded-2xl p-5 hover:border-gray-300 hover:shadow-sm transition-all"
                    >
                      <div className="flex items-start justify-between gap-3 mb-4">
                        <div>
                          <p className="font-bold text-sm">#{order.id}</p>
                          <p className="text-xs text-gray-400">
                            {new Date(order.date).toLocaleDateString("en-ZA", {
                              day: "numeric",
                              month: "long",
                              year: "numeric",
                            })}
                          </p>
                        </div>
                        <StatusBadge status={order.status} />
                      </div>
                      <div className="flex -space-x-3 mb-4 overflow-visible">
                        {order.items.slice(0, 5).map(({ product }) => (
                          <ProductVisual
                            key={product.id}
                            product={product}
                            className="w-10 h-10 rounded-full border-2 border-white"
                            iconSize={14}
                          />
                        ))}
                        {order.items.length > 5 && (
                          <div className="w-10 h-10 rounded-full border-2 border-white bg-gray-100 flex items-center justify-center text-[11px] font-bold text-gray-500">
                            +{order.items.length - 5}
                          </div>
                        )}
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-sm text-gray-500">{order.items.length} item(s)</p>
                        <p className="font-black">{formatPrice(order.total)}</p>
                      </div>
                      <div className="mt-4 pt-4 border-t border-gray-100 flex justify-end">

                        <button
                          onClick={() => setTab("reviews")}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-black transition-colors"
                        >
                          <Star size={13} /> Leave a review
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "wishlist" && (
            <div>
              {wishlistProducts.length === 0 ? (
                <EmptyState
                  icon={<Heart size={30} className="text-gray-300" />}
                  title="Your wishlist is empty"
                  subtitle="Tap the heart icon on any product to save it here."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-3 sm:gap-4">
                  {wishlistProducts.map((p) => (
                    <Link
                      key={p.id}
                      href={`/shop/${p.slug}`}
                      className="group flex items-center gap-3 border border-gray-200 rounded-2xl p-3.5 sm:p-3 hover:border-black hover:shadow-sm transition-all min-w-0"
                    >
                      <ProductVisual product={p} className="w-16 h-16 rounded-xl shrink-0" iconSize={22} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold truncate">{p.name}</p>
                        <p className="text-sm font-bold text-gray-900">{formatPrice(p.price)}</p>
                      </div>
                      <ChevronRight
                        size={16}
                        className="text-gray-300 group-hover:text-black group-hover:translate-x-0.5 transition-all shrink-0"
                      />
                    </Link>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "reviews" && (
            <ReviewsTab
              reviews={reviews}
              reviewableProducts={reviewableProducts}
              onChange={persistReviews}
              showToast={showToast}
            />
          )}

          {tab === "addresses" && (
            <AddressesTab addresses={addresses} onChange={persistAddresses} showToast={showToast} />
          )}

          {tab === "settings" && (
            <SettingsTab prefs={prefs} onChange={persistPrefs} showToast={showToast} />
          )}
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Overview / Dashboard                                              */
/* ---------------------------------------------------------------- */

function OverviewTab({
  user,
  orders,
  wishlistProducts,
  reviewsCount,
  addressesCount,
  onNavigate,
}: {
  user: { fullName: string; email: string };
  orders: Order[];
  wishlistProducts: Product[];
  reviewsCount: number;
  addressesCount: number;
  onNavigate: (t: Tab) => void;
}) {
  const latestOrder = orders[0];

  const QUICK_ACTIONS: { label: string; icon: React.ElementType; tab: Tab }[] = [
    { label: "Write a Review", icon: Star, tab: "reviews" },
    { label: "Edit Profile", icon: User, tab: "profile" },
    { label: "Manage Addresses", icon: MapPin, tab: "addresses" },
    { label: "Notification Settings", icon: Bell, tab: "settings" },
  ];

  return (
    <div className="space-y-6">
      {/* Latest order + loyalty */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 sm:gap-4">
        <div className="md:col-span-2 border border-gray-200 rounded-2xl p-4 sm:p-6 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-bold text-sm uppercase tracking-wide text-gray-400">Latest Order</h3>
            {latestOrder && (
              <button
                onClick={() => onNavigate("orders")}
                className="text-xs font-bold text-gray-500 hover:text-black inline-flex items-center gap-1"
              >
                View all <ArrowRight size={12} />
              </button>
            )}
          </div>
          {latestOrder ? (
            <div className="flex flex-col sm:flex-row sm:items-center gap-4">
              <div className="flex -space-x-3 shrink-0">
                {latestOrder.items.slice(0, 4).map(({ product }) => (
                  <ProductVisual
                    key={product.id}
                    product={product}
                    className="w-12 h-12 rounded-full border-2 border-white"
                    iconSize={16}
                  />
                ))}
              </div>
              <div className="flex-1 min-w-0">
                <p className="font-bold text-sm">#{latestOrder.id}</p>
                <p className="text-xs text-gray-400">
                  {new Date(latestOrder.date).toLocaleDateString("en-ZA", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </p>
              </div>
              <div className="flex items-center justify-between sm:justify-end gap-3 w-full sm:w-auto">
                <StatusBadge status={latestOrder.status} />
                <p className="font-black whitespace-nowrap">{formatPrice(latestOrder.total)}</p>
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">You haven't placed an order yet.</p>
              <Link
                href="/shop"
                className="bg-black text-white text-xs font-bold px-4 py-2.5 rounded-full hover:bg-gray-800 transition-colors"
              >
                Start Shopping
              </Link>
            </div>
          )}
        </div>

        <div className="border border-gray-200 rounded-2xl p-5 sm:p-6 bg-black text-white flex flex-col justify-between min-h-[150px]">
          <div className="flex items-center gap-2 mb-3">
            <Gift size={16} />
            <h3 className="font-bold text-sm uppercase tracking-wide text-gray-300">Rewards</h3>
          </div>
          <div>
            <p className="text-2xl font-black leading-none">{orders.length * 50}</p>
            <p className="text-xs text-gray-400 mt-1">points earned so far</p>
          </div>
        </div>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
        <MiniStatCard icon={Package} label="Orders" value={orders.length} onClick={() => onNavigate("orders")} />
        <MiniStatCard
          icon={Heart}
          label="Wishlist"
          value={wishlistProducts.length}
          onClick={() => onNavigate("wishlist")}
        />
        <MiniStatCard icon={MessageSquareText} label="Reviews" value={reviewsCount} onClick={() => onNavigate("reviews")} />
        <MiniStatCard icon={MapPin} label="Addresses" value={addressesCount} onClick={() => onNavigate("addresses")} />
      </div>

      {/* Quick actions */}
      <div className="border border-gray-200 rounded-2xl p-4 sm:p-6 shadow-sm">
        <h3 className="font-bold text-sm uppercase tracking-wide text-gray-400 mb-4">Quick Actions</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 sm:gap-3">
          {QUICK_ACTIONS.map(({ label, icon: Icon, tab }) => (
            <button
              key={label}
              onClick={() => onNavigate(tab)}
              className="group flex items-center gap-3 border border-gray-200 rounded-xl px-3.5 sm:px-4 py-3.5 text-left hover:border-black hover:bg-black transition-all min-w-0"
            >
              <div className="w-9 h-9 rounded-full bg-gray-100 group-hover:bg-white flex items-center justify-center shrink-0 transition-colors">
                <Icon size={16} className="text-black" />
              </div>
              <span className="text-sm font-semibold text-gray-800 group-hover:text-white transition-colors">
                {label}
              </span>
              <ChevronRight
                size={15}
                className="ml-auto text-gray-300 group-hover:text-white group-hover:translate-x-0.5 transition-all"
              />
            </button>
          ))}
        </div>
      </div>

      {/* Help strip */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-4 border border-dashed border-gray-300 rounded-2xl p-4 sm:p-5">
        <div className="w-10 h-10 rounded-full bg-gray-100 flex items-center justify-center shrink-0">
          <HelpCircle size={18} className="text-gray-500" />
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-bold">Need a hand?</p>
          <p className="text-xs text-gray-500">Track a repair, ask about an order, or get support.</p>
        </div>
        <Link
          href="/track-repair"
          className="self-start sm:self-auto text-xs font-bold border border-black px-4 py-2.5 rounded-full hover:bg-black hover:text-white transition-colors whitespace-nowrap"
        >
          Track Repair
        </Link>
      </div>
    </div>
  );
}

function MiniStatCard({
  icon: Icon,
  label,
  value,
  onClick,
}: {
  icon: React.ElementType;
  label: string;
  value: number;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className="border border-gray-200 rounded-2xl p-4 sm:p-5 text-left hover:border-black transition-colors shadow-sm"
    >
      <Icon size={16} className="text-gray-400 mb-3" />
      <p className="text-lg sm:text-xl font-black leading-none">{value}</p>
      <p className="text-xs text-gray-500 mt-1">{label}</p>
    </button>
  );
}

function StatPill({ value, label }: { value: number; label: string }) {
  return (
    <div className="bg-gray-50 border border-gray-200 rounded-xl sm:rounded-2xl px-2.5 sm:px-4 py-2.5 sm:py-3 min-w-0 text-center sm:text-left">
      <p className="text-lg sm:text-xl font-black leading-none">{value}</p>
      <p className="text-[9px] sm:text-[11px] font-semibold text-gray-400 uppercase tracking-wide mt-1 truncate">{label}</p>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Reviews                                                            */
/* ---------------------------------------------------------------- */

function StarInput({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  const [hover, setHover] = useState(0);
  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          type="button"
          key={n}
          onMouseEnter={() => setHover(n)}
          onMouseLeave={() => setHover(0)}
          onClick={() => onChange(n)}
          className="p-0.5"
        >
          <Star
            size={22}
            className={
              n <= (hover || value)
                ? "fill-black text-black"
                : "text-gray-300"
            }
          />
        </button>
      ))}
    </div>
  );
}

function ReviewsTab({
  reviews,
  reviewableProducts,
  onChange,
  showToast,
}: {
  reviews: Review[];
  reviewableProducts: Product[];
  onChange: (r: Review[]) => void;
  showToast: (msg: string) => void;
}) {
  const [productId, setProductId] = useState(reviewableProducts[0]?.id || "");
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);

  useEffect(() => {
    if (!productId && reviewableProducts[0]) setProductId(reviewableProducts[0].id);
  }, [reviewableProducts, productId]);

  const resetForm = () => {
    setRating(0);
    setComment("");
    setEditingId(null);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!productId || rating === 0 || comment.trim().length === 0) {
      showToast("Please pick a product, a rating, and add a comment.");
      return;
    }

    if (editingId) {
      onChange(
        reviews.map((r) =>
          r.id === editingId ? { ...r, productId, rating, comment: comment.trim() } : r
        )
      );
      showToast("Review updated.");
    } else {
      const newReview: Review = {
        id: `rev_${Date.now()}`,
        productId,
        rating,
        comment: comment.trim(),
        date: new Date().toISOString(),
      };
      onChange([newReview, ...reviews]);
      showToast("Thanks — your review was submitted!");
    }
    resetForm();
  };

  const handleEdit = (r: Review) => {
    setEditingId(r.id);
    setProductId(r.productId);
    setRating(r.rating);
    setComment(r.comment);
  };

  const handleDelete = (id: string) => {
    onChange(reviews.filter((r) => r.id !== id));
    if (editingId === id) resetForm();
    showToast("Review removed.");
  };

  return (
    <div className="space-y-6 sm:space-y-8">
      {/* Submit / edit review form */}
      <div className="border border-gray-200 rounded-2xl p-4 sm:p-6 md:p-8 shadow-sm">
        <h2 className="font-bold text-lg mb-1">{editingId ? "Edit Review" : "Write a Review"}</h2>
        <p className="text-sm text-gray-500 mb-6">
          Tell other customers what you thought — it really helps.
        </p>

        <form onSubmit={handleSubmit} className="space-y-5 max-w-xl">
          <label className="block">
            <span className="block text-xs font-bold text-gray-500 mb-1.5">Product</span>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-black/80 focus:border-transparent transition-shadow bg-white"
            >
              {reviewableProducts.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="block text-xs font-bold text-gray-500 mb-1.5">Your Rating</span>
            <StarInput value={rating} onChange={setRating} />
          </label>

          <label className="block">
            <span className="block text-xs font-bold text-gray-500 mb-1.5">Your Review</span>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              rows={4}
              placeholder="What did you like or dislike? Would you recommend it?"
              className="w-full border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-black/80 focus:border-transparent transition-shadow resize-none"
            />
          </label>

          <div className="flex items-center gap-3 self-end sm:self-auto">
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 bg-black text-white font-bold px-5 sm:px-6 py-3 rounded-full hover:bg-gray-800 active:scale-[0.98] transition-all w-full sm:w-auto"
            >
              <Send size={14} /> {editingId ? "Update Review" : "Submit Review"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-sm font-semibold text-gray-500 hover:text-black transition-colors"
              >
                Cancel
              </button>
            )}
          </div>
        </form>
      </div>

      {/* Past reviews */}
      <div>
        <h3 className="font-bold text-sm uppercase tracking-wide text-gray-400 mb-4">
          Your Reviews {reviews.length > 0 && `(${reviews.length})`}
        </h3>
        {reviews.length === 0 ? (
          <EmptyState
            icon={<MessageSquareText size={30} className="text-gray-300" />}
            title="No reviews yet"
            subtitle="Submit your first review above once you've tried a product."
          />
        ) : (
          <div className="space-y-4">
            {reviews.map((r) => {
              const product = PRODUCTS.find((p) => p.id === r.productId);
              return (
                <div
                  key={r.id}
                  className="border border-gray-200 rounded-2xl p-4 sm:p-5 flex gap-3 sm:gap-4 hover:border-gray-300 transition-colors"
                >
                  {product && (
                    <ProductVisual product={product} className="w-14 h-14 rounded-xl shrink-0" iconSize={20} />
                  )}
                  <div className="flex-1 min-w-0">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 mb-1">
                      <p className="font-bold text-sm truncate">{product?.name || "Product"}</p>
                      <div className="flex gap-1 shrink-0">
                        {Array.from({ length: r.rating }).map((_, i) => (
                          <Star key={i} size={12} className="fill-black text-black" />
                        ))}
                      </div>
                    </div>
                    <p className="text-sm text-gray-600 leading-relaxed mb-2">{r.comment}</p>
                    <div className="flex items-center justify-between">
                      <p className="text-xs text-gray-400">
                        {new Date(r.date).toLocaleDateString("en-ZA", {
                          day: "numeric",
                          month: "short",
                          year: "numeric",
                        })}
                      </p>
                      <div className="flex items-center gap-3 self-end sm:self-auto">
                        <button
                          onClick={() => handleEdit(r)}
                          className="text-xs font-semibold text-gray-500 hover:text-black inline-flex items-center gap-1"
                        >
                          <Pencil size={12} /> Edit
                        </button>
                        <button
                          onClick={() => handleDelete(r.id)}
                          className="text-xs font-semibold text-gray-500 hover:text-red-600 inline-flex items-center gap-1"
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

/* ---------------------------------------------------------------- */
/* Addresses                                                          */
/* ---------------------------------------------------------------- */

function AddressesTab({
  addresses,
  onChange,
  showToast,
}: {
  addresses: Address[];
  onChange: (a: Address[]) => void;
  showToast: (msg: string) => void;
}) {
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<Omit<Address, "id" | "isDefault">>({
    label: "",
    line1: "",
    line2: "",
    city: "",
    postalCode: "",
  });

  const resetForm = () => {
    setForm({ label: "", line1: "", line2: "", city: "", postalCode: "" });
    setEditingId(null);
    setShowForm(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.label.trim() || !form.line1.trim() || !form.city.trim() || !form.postalCode.trim()) {
      showToast("Please fill in the required address fields.");
      return;
    }

    if (editingId) {
      onChange(addresses.map((a) => (a.id === editingId ? { ...a, ...form } : a)));
      showToast("Address updated.");
    } else {
      const newAddress: Address = {
        id: `addr_${Date.now()}`,
        isDefault: addresses.length === 0,
        ...form,
      };
      onChange([...addresses, newAddress]);
      showToast("Address added.");
    }
    resetForm();
  };

  const handleEdit = (a: Address) => {
    setEditingId(a.id);
    setForm({ label: a.label, line1: a.line1, line2: a.line2 || "", city: a.city, postalCode: a.postalCode });
    setShowForm(true);
  };

  const handleDelete = (id: string) => {
    onChange(addresses.filter((a) => a.id !== id));
    showToast("Address removed.");
  };

  const handleSetDefault = (id: string) => {
    onChange(addresses.map((a) => ({ ...a, isDefault: a.id === id })));
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="font-bold text-lg">Saved Addresses</h2>
        {!showForm && (
          <button
            onClick={() => setShowForm(true)}
            className="inline-flex items-center gap-1.5 bg-black text-white text-xs font-bold px-3.5 sm:px-4 py-2.5 rounded-full hover:bg-gray-800 transition-colors shrink-0"
          >
            <Plus size={14} /> Add Address
          </button>
        )}
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="border border-gray-200 rounded-2xl p-4 sm:p-6 space-y-4 max-w-xl relative shadow-sm"
        >
          <button
            type="button"
            onClick={resetForm}
            className="absolute top-4 right-4 text-gray-300 hover:text-black transition-colors"
          >
            <X size={16} />
          </button>
          <h3 className="font-bold text-sm mb-1">{editingId ? "Edit Address" : "New Address"}</h3>

          <label className="block">
            <span className="block text-xs font-bold text-gray-500 mb-1.5">Label</span>
            <input
              value={form.label}
              onChange={(e) => setForm({ ...form, label: e.target.value })}
              placeholder="Home, Work, etc."
              className="w-full border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-black/80 focus:border-transparent transition-shadow"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-bold text-gray-500 mb-1.5">Address Line 1</span>
            <input
              value={form.line1}
              onChange={(e) => setForm({ ...form, line1: e.target.value })}
              className="w-full border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-black/80 focus:border-transparent transition-shadow"
            />
          </label>

          <label className="block">
            <span className="block text-xs font-bold text-gray-500 mb-1.5">Address Line 2 (optional)</span>
            <input
              value={form.line2}
              onChange={(e) => setForm({ ...form, line2: e.target.value })}
              className="w-full border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-black/80 focus:border-transparent transition-shadow"
            />
          </label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="block">
              <span className="block text-xs font-bold text-gray-500 mb-1.5">City</span>
              <input
                value={form.city}
                onChange={(e) => setForm({ ...form, city: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-black/80 focus:border-transparent transition-shadow"
              />
            </label>
            <label className="block">
              <span className="block text-xs font-bold text-gray-500 mb-1.5">Postal Code</span>
              <input
                value={form.postalCode}
                onChange={(e) => setForm({ ...form, postalCode: e.target.value })}
                className="w-full border border-gray-200 rounded-xl px-4 py-3.5 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-black/80 focus:border-transparent transition-shadow"
              />
            </label>
          </div>

          <button
            type="submit"
            className="inline-flex items-center justify-center gap-2 bg-black text-white font-bold px-5 sm:px-6 py-3 rounded-full hover:bg-gray-800 active:scale-[0.98] transition-all w-full sm:w-auto"
          >
            <Check size={15} /> {editingId ? "Save Changes" : "Save Address"}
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
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-4">
          {addresses.map((a) => (
            <div key={a.id} className="border border-gray-200 rounded-2xl p-4 sm:p-5 relative shadow-sm">
              {a.isDefault && (
                <span className="absolute top-4 right-4 text-[10px] font-bold uppercase tracking-wide bg-gray-100 text-gray-600 px-2 py-1 rounded-full">
                  Default
                </span>
              )}
              <p className="font-bold text-sm mb-1">{a.label}</p>
              <p className="text-sm text-gray-600 leading-relaxed">
                {a.line1}
                {a.line2 && <>, {a.line2}</>}
                <br />
                {a.city}, {a.postalCode}
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-2 mt-4 pt-4 border-t border-gray-100">
                {!a.isDefault && (
                  <button
                    onClick={() => handleSetDefault(a.id)}
                    className="text-xs font-semibold text-gray-500 hover:text-black transition-colors"
                  >
                    Set as default
                  </button>
                )}
                <button
                  onClick={() => handleEdit(a)}
                  className="text-xs font-semibold text-gray-500 hover:text-black inline-flex items-center gap-1 ml-auto"
                >
                  <Pencil size={12} /> Edit
                </button>
                <button
                  onClick={() => handleDelete(a.id)}
                  className="text-xs font-semibold text-gray-500 hover:text-red-600 inline-flex items-center gap-1"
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

/* ---------------------------------------------------------------- */
/* Settings                                                            */
/* ---------------------------------------------------------------- */

function Toggle({ checked, onChange }: { checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className={`w-11 h-6 rounded-full relative transition-colors shrink-0 ${
        checked ? "bg-black" : "bg-gray-200"
      }`}
    >
      <span
        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-transform ${
          checked ? "translate-x-[22px]" : "translate-x-0.5"
        }`}
      />
    </button>
  );
}

function SettingsTab({
  prefs,
  onChange,
  showToast,
}: {
  prefs: NotifPrefs;
  onChange: (p: NotifPrefs) => void;
  showToast: (msg: string) => void;
}) {
  const update = (key: keyof NotifPrefs, value: boolean) => {
    const next = { ...prefs, [key]: value };
    onChange(next);
    showToast("Preferences saved.");
  };

  return (
    <div className="space-y-5 sm:space-y-6 max-w-xl">
      <div className="border border-gray-200 rounded-2xl p-4 sm:p-6 md:p-8 shadow-sm">
        <div className="flex items-center gap-2 mb-6">
          <Bell size={16} className="text-gray-400" />
          <h2 className="font-bold text-lg">Notification Preferences</h2>
        </div>
        <div className="space-y-5">
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">Order Updates</p>
              <p className="text-xs text-gray-500">Shipping, delivery, and repair status changes.</p>
            </div>
            <Toggle checked={prefs.orderUpdates} onChange={(v) => update("orderUpdates", v)} />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">Promotions & Offers</p>
              <p className="text-xs text-gray-500">Sales, discount codes, and subscriber pricing.</p>
            </div>
            <Toggle checked={prefs.promotions} onChange={(v) => update("promotions", v)} />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div>
              <p className="text-sm font-semibold">Back-in-Stock Alerts</p>
              <p className="text-xs text-gray-500">Get notified when wishlist items are restocked.</p>
            </div>
            <Toggle checked={prefs.restock} onChange={(v) => update("restock", v)} />
          </div>
        </div>
      </div>

      <div className="border border-gray-200 rounded-2xl p-4 sm:p-6 md:p-8 shadow-sm">
        <div className="flex items-center gap-2 mb-5">
          <ShieldCheck size={16} className="text-gray-400" />
          <h2 className="font-bold text-lg">Account & Security</h2>
        </div>
        <div className="space-y-3">
          <Link
            href="/forgot-password"
            className="flex items-center justify-between border border-gray-200 rounded-xl px-4 py-3.5 hover:border-black transition-colors"
          >
            <span className="text-sm font-semibold">Change Password</span>
            <ChevronRight size={15} className="text-gray-300" />
          </Link>
          <button
            onClick={() => showToast("Please contact support to close your account.")}
            className="w-full flex items-center justify-between border border-gray-200 rounded-xl px-4 py-3.5 hover:border-red-300 hover:bg-red-50/50 transition-colors text-left"
          >
            <span className="text-sm font-semibold text-red-600">Delete Account</span>
            <ChevronRight size={15} className="text-red-300" />
          </button>
        </div>
      </div>
    </div>
  );
}

/* ---------------------------------------------------------------- */
/* Shared bits                                                        */
/* ---------------------------------------------------------------- */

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
    <div className="border border-dashed border-gray-300 rounded-2xl p-8 sm:p-10 text-center">
      <div className="mx-auto mb-3 w-fit">{icon}</div>
      <p className="font-semibold text-gray-900 mb-1">{title}</p>
      <p className="text-sm text-gray-500 mb-5">{subtitle}</p>
      <Link href="/shop" className="bg-black text-white font-bold px-6 py-2.5 rounded-full text-sm inline-block hover:bg-gray-800 transition-colors">
        Browse the Shop
      </Link>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const normalized = status.toLowerCase();
  const styles = normalized.includes("deliver") || normalized.includes("complete")
    ? "bg-green-100 text-green-700"
    : normalized.includes("cancel") || normalized.includes("refund")
    ? "bg-red-100 text-red-700"
    : normalized.includes("ship") || normalized.includes("transit")
    ? "bg-blue-100 text-blue-700"
    : "bg-gray-100 text-gray-600";

  return (
    <span className={`text-xs font-bold px-3 py-1 rounded-full ${styles}`}>{status}</span>
  );
}

export default function AccountPage() {
  return (
    <Suspense fallback={<div className="pt-32 text-center text-gray-400">Loading…</div>}>
      <AccountContent />
    </Suspense>
  );
}