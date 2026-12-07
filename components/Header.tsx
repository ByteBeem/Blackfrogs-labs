"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Menu, X, Search, ShoppingBag } from "lucide-react";
import { useCart } from "../context/CartContext";
import { useAuth } from "../context/AuthContext";

const NAV_LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Repairs", href: "/services" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
];

export default function Header() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [query, setQuery] = useState("");
  const pathname = usePathname();
  const router = useRouter();
  const { itemCount, wishlist, openDrawer } = useCart();
  const { user, logOut } = useAuth();

  useEffect(() => {
    setMenuOpen(false);
    setSearchOpen(false);
  }, [pathname]);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (query.trim()) {
      router.push(`/shop?q=${encodeURIComponent(query.trim())}`);
      setSearchOpen(false);
      setQuery("");
    }
  };

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`);

  const iconBtn =
    "flex h-10 w-10 items-center justify-center text-neutral-900 transition-opacity hover:opacity-60";

  return (
    <header className="sticky top-0 z-50 border-b border-neutral-200 bg-white">
      <div className="mx-auto grid h-16 max-w-[1400px] grid-cols-[1fr_auto_1fr] items-center px-4 md:px-8">
        {/* Left: nav (desktop) / menu (mobile) */}
        <div className="flex items-center">
          <button
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={menuOpen ? "Close menu" : "Open menu"}
            className={`${iconBtn} -ml-2 md:hidden`}
          >
            {menuOpen ? <X size={20} strokeWidth={1.5} /> : <Menu size={20} strokeWidth={1.5} />}
          </button>

          <nav className="hidden items-center gap-7 md:flex">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className={`text-[13px] transition-opacity hover:opacity-60 ${
                  isActive(link.href) ? "font-medium underline underline-offset-8 decoration-1" : ""
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Centre: wordmark */}
        <Link href="/" className="flex items-center justify-center gap-2.5" aria-label="Black Frog Labs home">
          <img src="/logo.jpg" alt="" className="h-7 w-7 rounded-full object-cover" />
          <span className="whitespace-nowrap text-[11px] font-semibold uppercase tracking-[0.16em] sm:text-[13px] sm:tracking-[0.22em]">
            Black Frog Labs
          </span>
        </Link>

        {/* Right: search / account / cart */}
        <div className="flex items-center justify-end">
          <button
            onClick={() => setSearchOpen((v) => !v)}
            aria-label="Search"
            className={iconBtn}
          >
            <Search size={19} strokeWidth={1.5} />
          </button>

          <Link
            href={user ? "/account" : "/login"}
            aria-label={user ? "Account" : "Log in"}
            className={`${iconBtn} hidden md:flex md:w-auto md:px-2 md:text-[13px]`}
          >
            <span className="hidden md:inline">{user ? "Account" : "Log in"}</span>
          </Link>
          <button
            onClick={openDrawer}
            aria-label={`Cart${itemCount > 0 ? `, ${itemCount} items` : ""}`}
            className={`${iconBtn} relative -mr-2`}
          >
            <ShoppingBag size={19} strokeWidth={1.5} />
            {itemCount > 0 && (
              <span className="absolute right-0.5 top-1 flex h-4 min-w-4 items-center justify-center bg-neutral-900 px-1 text-[10px] font-medium leading-none text-white">
                {itemCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Search */}
      {searchOpen && (
        <div className="animate-fadeIn border-t border-neutral-200 bg-white">
          <form
            onSubmit={handleSearch}
            className="mx-auto flex max-w-[1400px] items-center gap-3 px-4 py-3 md:px-8"
          >
            <Search size={18} strokeWidth={1.5} className="shrink-0 text-neutral-400" />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search"
              className="flex-1 bg-transparent py-2 text-base outline-none placeholder:text-neutral-400 md:text-sm"
            />
            <button
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
              className={iconBtn}
            >
              <X size={18} strokeWidth={1.5} />
            </button>
          </form>
        </div>
      )}

      {/* Mobile menu */}
      {menuOpen && (
        <nav className="animate-fadeIn border-t border-neutral-200 bg-white md:hidden">
          <div className="flex flex-col px-4 py-2">
            {[
              ...NAV_LINKS,
              { label: "Track repair", href: "/track-repair" },
              { label: `Wishlist${wishlist.length ? ` (${wishlist.length})` : ""}`, href: "/wishlist" },
            ].map((link) => (
              <Link
                key={link.href}
                href={link.href}
                className="border-b border-neutral-100 py-3.5 text-[15px] last:border-b-0"
              >
                {link.label}
              </Link>
            ))}
            <div className="border-t border-neutral-200 py-3.5">
              {user ? (
                <div className="flex items-center justify-between text-[15px]">
                  <Link href="/account">Account</Link>
                  <button onClick={logOut} className="text-neutral-500">
                    Log out
                  </button>
                </div>
              ) : (
                <Link href="/login" className="text-[15px]">
                  Log in
                </Link>
              )}
            </div>
          </div>
        </nav>
      )}
    </header>
  );
}
