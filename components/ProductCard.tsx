"use client";

import Link from "next/link";
import { Heart } from "lucide-react";
import { Product } from "../lib/types";
import { formatPrice } from "../lib/products";
import { ProductVisual } from "./ProductVisual";
import { useCart } from "../context/CartContext";
import { useToast } from "../context/ToastContext";

export function ProductCard({ product }: { product: Product }) {
  const { addItem, isWishlisted, toggleWishlist } = useCart();
  const { showToast } = useToast();
  const wishlisted = isWishlisted(product.id);

  const handleAdd = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!product.inStock) return;

    // addItem opens the cart drawer, which confirms the addition.
    addItem(product, 1);
  };

  const handleWishlist = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    toggleWishlist(product.id);
    showToast(wishlisted ? "Removed from your wishlist." : "Saved to your wishlist.", "info");
  };

  const onSale = !!product.compareAtPrice && product.compareAtPrice > product.price;

  return (
    <Link href={`/shop/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden bg-neutral-100">
        {product.image ? (
          <img
            src={product.image}
            alt={product.name}
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <ProductVisual className="h-full w-full" iconSize={40} />
        )}

        {!product.inStock && (
          <span className="absolute left-3 top-3 bg-white px-2 py-1 text-[10px] font-medium uppercase tracking-[0.12em]">
            Sold out
          </span>
        )}
        {product.inStock && onSale && (
          <span className="absolute left-3 top-3 bg-neutral-900 px-2 py-1 text-[10px] font-medium uppercase tracking-[0.12em] text-white">
            Sale
          </span>
        )}

        <button
          onClick={handleWishlist}
          aria-label={wishlisted ? "Remove from wishlist" : "Add to wishlist"}
          className="absolute right-1.5 top-1.5 flex h-10 w-10 items-center justify-center opacity-100 transition-opacity md:opacity-0 md:group-hover:opacity-100 focus-visible:opacity-100"
        >
          <Heart
            size={18}
            strokeWidth={1.5}
            className={wishlisted ? "fill-neutral-900 text-neutral-900" : "text-neutral-900"}
          />
        </button>

        {product.inStock && (
          <button
            onClick={handleAdd}
            className="absolute inset-x-3 bottom-3 hidden h-10 translate-y-2 items-center justify-center bg-white text-[12px] font-medium opacity-0 transition-all duration-300 hover:bg-neutral-900 hover:text-white group-hover:translate-y-0 group-hover:opacity-100 md:flex"
          >
            Quick add
          </button>
        )}
      </div>

      <div className="mt-3 space-y-1">
        <h3 className="line-clamp-2 text-[13px] leading-snug">{product.name}</h3>
        <p className="flex items-baseline gap-2 text-[13px]">
          <span className={onSale ? "" : "text-neutral-600"}>{formatPrice(product.price)}</span>
          {onSale && (
            <span className="text-xs text-neutral-400 line-through">
              {formatPrice(product.compareAtPrice!)}
            </span>
          )}
        </p>
      </div>
    </Link>
  );
}
