"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { fetchProducts, fetchCategories, toCardProduct } from "../lib/api";
import type { Product } from "../lib/types";
import { ProductCard } from "../components/ProductCard";

import AiChat from "@/components/AIChat";

export default function Home() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function loadHomeData() {
      try {
        const [productResult, categoryResult] = await Promise.all([
          fetchProducts({
            page: 1,
            pageSize: 60,
          }),
          fetchCategories(),
        ]);

        if (cancelled) return;

        setProducts(productResult.items.map(toCardProduct));
        setCategories(categoryResult.filter((c) => c !== "All"));
      } catch (error) {
        console.error("Failed to load homepage products:", error);
      } finally {
        if (!cancelled) {
          setLoadingProducts(false);
        }
      }
    }

    loadHomeData();

    return () => {
      cancelled = true;
    };
  }, []);

  // Bestsellers first, then everything else, capped at 8.
  const featured = [
    ...products.filter((p) => p.badge === "Bestseller"),
    ...products.filter((p) => p.badge !== "Bestseller"),
  ].slice(0, 8);

  return (
    <div>
      {/* HERO */}
      <section className="relative isolate flex min-h-[70vh] items-end overflow-hidden bg-neutral-900 md:min-h-[78vh]">
        <img
          src="/bag.jpeg"
          alt=""
          className="absolute inset-0 -z-20 h-full w-full object-cover"
        />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/75 via-black/30 to-black/10" />

        <div className="mx-auto w-full max-w-[1400px] px-4 pb-12 md:px-8 md:pb-20">
          <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.22em] text-white/80">
            Lydenburg, South Africa
          </p>
          <h1 className="font-display text-balance max-w-2xl text-[34px] leading-[1.08] text-white md:text-6xl">
            Mobile accessories and repairs, done properly.
          </h1>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/shop"
              className="flex h-12 items-center bg-white px-9 text-[13px] font-medium text-black transition-colors hover:bg-neutral-200"
            >
              Shop now
            </Link>
            <Link
              href="/book-repair"
              className="flex h-12 items-center border border-white px-9 text-[13px] font-medium text-white transition-colors hover:bg-white hover:text-black"
            >
              Book a repair
            </Link>
          </div>
        </div>
      </section>

      {/* CATEGORIES */}
      {categories.length > 0 && (
        <nav
          aria-label="Shop by category"
          className="border-b border-neutral-200"
        >
          <div className="mx-auto flex max-w-[1400px] gap-x-8 gap-y-2 overflow-x-auto px-4 py-4 text-[13px] md:justify-center md:px-8 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {categories.map((cat) => (
              <Link
                key={cat}
                href={`/shop?category=${encodeURIComponent(cat)}`}
                className="shrink-0 whitespace-nowrap text-neutral-600 transition-colors hover:text-black"
              >
                {cat}
              </Link>
            ))}
          </div>
        </nav>
      )}

      {/* FEATURED PRODUCTS */}
      <section className="mx-auto max-w-[1400px] px-4 pt-14 md:px-8 md:pt-20">
        <div className="mb-8 flex items-baseline justify-between">
          <h2 className="font-display text-2xl md:text-3xl">Featured</h2>
          <Link href="/shop" className="text-[13px] underline underline-offset-4 hover:opacity-60">
            View all
          </Link>
        </div>

        {loadingProducts ? (
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-5">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i}>
                <div className="aspect-[4/5] animate-pulse bg-neutral-100" />
                <div className="mt-3 h-3 w-3/4 animate-pulse bg-neutral-100" />
                <div className="mt-2 h-3 w-1/3 animate-pulse bg-neutral-100" />
              </div>
            ))}
          </div>
        ) : featured.length === 0 ? (
          <p className="py-16 text-center text-sm text-neutral-500">New stock is on the way.</p>
        ) : (
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-5 md:gap-y-10">
            {featured.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        )}
      </section>

      {/* REPAIRS */}
      <section className="mx-auto mt-20 max-w-[1400px] px-4 md:mt-28 md:px-8">
        <div className="grid items-center gap-8 border border-neutral-200 p-8 md:grid-cols-[1fr_auto] md:p-14">
          <div>
            <p className="label mb-3">Repairs</p>
            <h2 className="font-display text-balance max-w-lg text-2xl md:text-4xl">
              Cracked screen or tired battery? We fix that too.
            </h2>
            <p className="mt-4 max-w-md text-[15px] leading-relaxed text-neutral-500">
              Screens, batteries, charging ports and water damage — most repairs done the same day, with a 90-day
              warranty.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/book-repair"
              className="flex h-12 items-center bg-neutral-900 px-9 text-[13px] font-medium text-white transition-colors hover:bg-neutral-700"
            >
              Book a repair
            </Link>
            <Link
              href="/track-repair"
              className="flex h-12 items-center border border-neutral-900 px-9 text-[13px] font-medium transition-colors hover:bg-neutral-900 hover:text-white"
            >
              Track repair
            </Link>
          </div>
        </div>
      </section>

      {/* ASSURANCES */}
      <section className="mx-auto mt-16 max-w-[1400px] px-4 md:mt-20 md:px-8">
        <ul className="grid grid-cols-1 gap-6 border-y border-neutral-200 py-8 text-center sm:grid-cols-3">
          {[
            ["Free delivery", "On orders over R500"],
            ["90-day warranty", "On every product"],
            ["30-day returns", "Simple and fast"],
          ].map(([title, desc]) => (
            <li key={title}>
              <p className="text-[13px] font-medium">{title}</p>
              <p className="mt-1 text-xs text-neutral-500">{desc}</p>
            </li>
          ))}
        </ul>
      </section>

      <AiChat />
    </div>
  );
}
