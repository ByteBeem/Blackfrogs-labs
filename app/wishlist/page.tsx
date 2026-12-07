"use client";

import Link from "next/link";
import { useCart } from "../../context/CartContext";
import { PRODUCTS } from "../../lib/products";
import { ProductCard } from "../../components/ProductCard";

export default function WishlistPage() {
  const { wishlist } = useCart();
  const products = PRODUCTS.filter((p) => wishlist.includes(p.id));

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-8 pt-10 md:px-8 md:pt-14">
      <h1 className="font-display mb-10 text-center text-3xl md:text-4xl">Wishlist</h1>

      {products.length === 0 ? (
        <div className="flex flex-col items-center gap-4 py-16 text-center">
          <p className="text-[15px]">Nothing saved yet</p>
          <p className="max-w-xs text-sm text-neutral-500">
            Tap the heart on any product to save it here for later.
          </p>
          <Link
            href="/shop"
            className="mt-2 border border-neutral-900 px-8 py-3 text-[13px] transition-colors hover:bg-neutral-900 hover:text-white"
          >
            Browse the shop
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-5 md:gap-y-10">
          {products.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
