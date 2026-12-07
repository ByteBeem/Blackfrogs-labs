"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ProductCard } from "../../components/ProductCard";
import {
  fetchProducts,
  fetchCategories,
  toCardProduct,
  ApiProductListItem,
} from "../../lib/api";

const SORT_OPTIONS = [
  { value: "featured", label: "Featured" },
  { value: "price-asc", label: "Price, low to high" },
  { value: "price-desc", label: "Price, high to low" },
  { value: "rating", label: "Top rated" },
  { value: "newest", label: "Newest" },
];

function ShopContent() {
  const searchParams = useSearchParams();
  const router = useRouter();

  const [activeCategory, setActiveCategory] = useState(searchParams.get("category") || "All");
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [sortBy, setSortBy] = useState("featured");
  const [retryKey, setRetryKey] = useState(0);

  const [categories, setCategories] = useState<string[]>([]);
  const [products, setProducts] = useState<ApiProductListItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setActiveCategory(searchParams.get("category") || "All");
    setQuery(searchParams.get("q") || "");
  }, [searchParams]);

  useEffect(() => {
    fetchCategories()
      .then((cats) => setCategories(["All", ...cats]))
      .catch(() => setCategories(["All"]));
  }, []);

  useEffect(() => {
    let cancelled = false;
    setIsLoading(true);
    setError(null);

    fetchProducts({
      category: activeCategory,
      query,
      sortBy,
      pageSize: 60,
    })
      .then((result) => {
        if (cancelled) return;
        setProducts(result.items);
        setTotalCount(result.totalCount);
      })
      .catch(() => {
        if (cancelled) return;
        setError("We couldn't load products right now. Please try again.");
        setProducts([]);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeCategory, query, sortBy, retryKey]);

  const updateCategory = (cat: string) => {
    setActiveCategory(cat);
    const params = new URLSearchParams(searchParams.toString());
    if (cat === "All") params.delete("category");
    else params.set("category", cat);
    const qs = params.toString();
    router.push(qs ? `/shop?${qs}` : "/shop");
  };

  const clearSearch = () => {
    setQuery("");
    const params = new URLSearchParams(searchParams.toString());
    params.delete("q");
    const qs = params.toString();
    router.push(qs ? `/shop?${qs}` : "/shop");
  };

  const cardProducts = useMemo(() => products.map(toCardProduct), [products]);

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-8 pt-10 md:px-8 md:pt-14">
      <header className="mb-8 text-center md:mb-10">
        <h1 className="font-display text-3xl md:text-4xl">
          {activeCategory === "All" ? "Shop" : activeCategory}
        </h1>
        {query && (
          <p className="mt-3 text-sm text-neutral-500">
            Results for &ldquo;{query}&rdquo;{" "}
            <button onClick={clearSearch} className="ml-1 underline underline-offset-4 hover:text-black">
              Clear
            </button>
          </p>
        )}
      </header>

      {/* Toolbar */}
      <div className="mb-8 flex flex-col gap-4 border-y border-neutral-200 py-3 md:flex-row md:items-center md:justify-between">
        <div className="-mx-4 flex gap-x-6 overflow-x-auto px-4 md:mx-0 md:flex-wrap md:px-0 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          {categories.map((cat) => (
            <button
              key={cat}
              onClick={() => updateCategory(cat)}
              className={`shrink-0 whitespace-nowrap py-1 text-[13px] transition-colors ${
                activeCategory === cat
                  ? "font-medium text-black underline underline-offset-[10px] decoration-1"
                  : "text-neutral-500 hover:text-black"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between gap-4 md:justify-end">
          <span className="text-xs text-neutral-500">
            {isLoading ? "Loading…" : `${totalCount} product${totalCount !== 1 ? "s" : ""}`}
          </span>
          <label className="flex items-center gap-2 text-[13px]">
            <span className="sr-only">Sort by</span>
            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="cursor-pointer border-0 bg-transparent py-1 pr-1 text-[13px] outline-none"
            >
              {SORT_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i}>
              <div className="aspect-[4/5] animate-pulse bg-neutral-100" />
              <div className="mt-3 h-3 w-3/4 animate-pulse bg-neutral-100" />
              <div className="mt-2 h-3 w-1/3 animate-pulse bg-neutral-100" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div className="flex flex-col items-center gap-4 py-24 text-center">
          <p className="text-[15px]">{error}</p>
          <button
            onClick={() => setRetryKey((k) => k + 1)}
            className="border border-neutral-900 px-8 py-3 text-[13px] transition-colors hover:bg-neutral-900 hover:text-white"
          >
            Try again
          </button>
        </div>
      ) : cardProducts.length === 0 ? (
        <div className="flex flex-col items-center gap-3 py-24 text-center">
          <p className="text-[15px]">
            {totalCount === 0 && activeCategory === "All" && !query ? "No products yet" : "No products found"}
          </p>
          <p className="max-w-xs text-sm text-neutral-500">
            {totalCount === 0 && activeCategory === "All" && !query
              ? "Check back soon — new stock is on the way."
              : "Try a different search or browse all products."}
          </p>
          {(query || activeCategory !== "All") && (
            <button
              onClick={() => {
                setQuery("");
                router.push("/shop");
              }}
              className="mt-2 border border-neutral-900 px-8 py-3 text-[13px] transition-colors hover:bg-neutral-900 hover:text-white"
            >
              View all products
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-3 md:gap-x-5 md:gap-y-10 lg:grid-cols-4">
          {cardProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}

export default function ShopPage() {
  return (
    <Suspense fallback={<div className="py-24 text-center text-sm text-neutral-400">Loading…</div>}>
      <ShopContent />
    </Suspense>
  );
}
