"use client";

import Link from "next/link";
import { X, Minus, Plus } from "lucide-react";
import { useCart } from "../context/CartContext";
import { formatPrice } from "../lib/products";
import { ProductVisual } from "./ProductVisual";

export default function CartDrawer() {
  const {
    isDrawerOpen,
    closeDrawer,
    items,
    updateQuantity,
    removeItem,
    subtotal,
    freeShippingRemaining,
  } = useCart();

  if (!isDrawerOpen) return null;

  return (
    <div className="fixed inset-0 z-[60]" role="dialog" aria-modal="true" aria-label="Cart">
      <div className="absolute inset-0 animate-fadeIn bg-black/40" onClick={closeDrawer} />

      <div className="absolute right-0 top-0 flex h-full w-full max-w-[420px] animate-slideInRight flex-col bg-white">
        <div className="flex h-16 items-center justify-between border-b border-neutral-200 px-5">
          <h2 className="text-[15px] font-medium">Cart</h2>
          <button
            onClick={closeDrawer}
            aria-label="Close cart"
            className="-mr-2 flex h-10 w-10 items-center justify-center hover:opacity-60"
          >
            <X size={20} strokeWidth={1.5} />
          </button>
        </div>

        {items.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 px-6 text-center">
            <p className="text-[15px]">Your cart is empty</p>
            <Link
              href="/shop"
              onClick={closeDrawer}
              className="border border-neutral-900 px-8 py-3 text-[13px] transition-colors hover:bg-neutral-900 hover:text-white"
            >
              Continue shopping
            </Link>
          </div>
        ) : (
          <>
            <div className="border-b border-neutral-100 px-5 py-3 text-xs text-neutral-500">
              {freeShippingRemaining > 0 ? (
                <>
                  Add <span className="font-medium text-neutral-900">{formatPrice(freeShippingRemaining)}</span> for
                  free delivery
                </>
              ) : (
                <span className="font-medium text-neutral-900">Free delivery unlocked</span>
              )}
            </div>

            <div className="flex-1 overflow-y-auto px-5">
              {items.map(({ product, quantity }) => (
                <div key={product.id} className="flex gap-4 border-b border-neutral-100 py-5">
                  <Link href={`/shop/${product.slug}`} onClick={closeDrawer} className="shrink-0">
                    {product.image ? (
                      <img src={product.image} alt={product.name} className="h-24 w-20 object-cover" />
                    ) : (
                      <ProductVisual className="h-24 w-20" iconSize={22} />
                    )}
                  </Link>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <Link
                      href={`/shop/${product.slug}`}
                      onClick={closeDrawer}
                      className="line-clamp-2 text-[13px] leading-snug hover:underline"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-1 text-[13px] text-neutral-500">{formatPrice(product.price)}</p>
                    <div className="mt-auto flex items-center justify-between pt-3">
                      <div className="flex items-center border border-neutral-300">
                        <button
                          onClick={() => updateQuantity(product.id, quantity - 1)}
                          className="flex h-8 w-8 items-center justify-center hover:bg-neutral-100"
                          aria-label="Decrease quantity"
                        >
                          <Minus size={12} />
                        </button>
                        <span className="w-7 text-center text-xs tabular-nums">{quantity}</span>
                        <button
                          onClick={() => updateQuantity(product.id, quantity + 1)}
                          className="flex h-8 w-8 items-center justify-center hover:bg-neutral-100"
                          aria-label="Increase quantity"
                        >
                          <Plus size={12} />
                        </button>
                      </div>
                      <button
                        onClick={() => removeItem(product.id)}
                        className="text-xs text-neutral-500 underline underline-offset-4 hover:text-black"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            <div className="space-y-3 border-t border-neutral-200 px-5 py-5">
              <div className="flex items-center justify-between text-[15px]">
                <span>Subtotal</span>
                <span className="font-medium">{formatPrice(subtotal)}</span>
              </div>
              <p className="text-xs text-neutral-500">Shipping calculated at checkout.</p>
              <Link
                href="/checkout"
                onClick={closeDrawer}
                className="flex h-12 items-center justify-center bg-neutral-900 text-[13px] font-medium text-white transition-colors hover:bg-neutral-700"
              >
                Check out
              </Link>
              <Link
                href="/cart"
                onClick={closeDrawer}
                className="block text-center text-xs text-neutral-600 underline underline-offset-4 hover:text-black"
              >
                View cart
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
