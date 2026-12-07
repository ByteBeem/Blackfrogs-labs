"use client";

import Link from "next/link";
import { Minus, Plus } from "lucide-react";
import { useCart } from "../../context/CartContext";
import { formatPrice } from "../../lib/products";
import { ProductVisual } from "../../components/ProductVisual";

export default function CartPage() {
  const { items, updateQuantity, removeItem, subtotal, shipping, tax, total, freeShippingRemaining } = useCart();

  if (items.length === 0) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="font-display text-2xl md:text-3xl">Your cart is empty</h1>
        <Link
          href="/shop"
          className="mt-2 bg-neutral-900 px-10 py-3.5 text-[13px] font-medium text-white transition-colors hover:bg-neutral-700"
        >
          Continue shopping
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-[1100px] px-4 pb-8 pt-10 md:px-8 md:pt-14">
      <div className="mb-8 flex items-baseline justify-between">
        <h1 className="font-display text-3xl md:text-4xl">Cart</h1>
        <Link href="/shop" className="text-[13px] underline underline-offset-4 hover:opacity-60">
          Continue shopping
        </Link>
      </div>

      <div className="grid gap-10 lg:grid-cols-[1fr_340px] lg:gap-16">
        <div className="border-t border-neutral-200">
          {items.map(({ product, quantity }) => (
            <div key={product.id} className="flex gap-4 border-b border-neutral-200 py-6 md:gap-6">
              <Link href={`/shop/${product.slug}`} className="shrink-0">
                {product.image ? (
                  <img src={product.image} alt={product.name} className="h-28 w-24 object-cover md:h-36 md:w-28" />
                ) : (
                  <ProductVisual className="h-28 w-24 md:h-36 md:w-28" iconSize={28} />
                )}
              </Link>

              <div className="flex min-w-0 flex-1 flex-col">
                <div className="flex items-start justify-between gap-4">
                  <div className="min-w-0">
                    <Link href={`/shop/${product.slug}`} className="text-[14px] leading-snug hover:underline">
                      {product.name}
                    </Link>
                    <p className="mt-1 text-[13px] text-neutral-500">{formatPrice(product.price)}</p>
                  </div>
                  <span className="hidden shrink-0 text-[14px] sm:block">
                    {formatPrice(product.price * quantity)}
                  </span>
                </div>

                <div className="mt-auto flex items-center justify-between pt-4">
                  <div className="flex items-center border border-neutral-300">
                    <button
                      onClick={() => updateQuantity(product.id, quantity - 1)}
                      className="flex h-9 w-9 items-center justify-center hover:bg-neutral-100"
                      aria-label="Decrease quantity"
                    >
                      <Minus size={13} />
                    </button>
                    <span className="w-8 text-center text-sm tabular-nums">{quantity}</span>
                    <button
                      onClick={() => updateQuantity(product.id, quantity + 1)}
                      className="flex h-9 w-9 items-center justify-center hover:bg-neutral-100"
                      aria-label="Increase quantity"
                    >
                      <Plus size={13} />
                    </button>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-[14px] sm:hidden">{formatPrice(product.price * quantity)}</span>
                    <button
                      onClick={() => removeItem(product.id)}
                      className="text-xs text-neutral-500 underline underline-offset-4 hover:text-black"
                    >
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary */}
        <aside className="lg:sticky lg:top-24 lg:self-start">
          <h2 className="label mb-5">Order summary</h2>

          <p className="mb-5 text-xs text-neutral-500">
            {freeShippingRemaining > 0 ? (
              <>
                Add <span className="font-medium text-neutral-900">{formatPrice(freeShippingRemaining)}</span> for
                free delivery.
              </>
            ) : (
              <span className="font-medium text-neutral-900">You&apos;ve unlocked free delivery.</span>
            )}
          </p>

          <dl className="space-y-3 text-[14px]">
            <div className="flex justify-between">
              <dt className="text-neutral-600">Subtotal</dt>
              <dd>{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-neutral-600">Shipping</dt>
              <dd>{shipping === 0 ? "Free" : formatPrice(shipping)}</dd>
            </div>
            {tax > 0 && (
              <div className="flex justify-between">
                <dt className="text-neutral-600">Tax</dt>
                <dd>{formatPrice(tax)}</dd>
              </div>
            )}
          </dl>

          <div className="mt-5 flex items-baseline justify-between border-t border-neutral-200 pt-5">
            <span className="text-[15px]">Total</span>
            <span className="text-xl font-medium">{formatPrice(total)}</span>
          </div>

          <Link
            href="/checkout"
            className="mt-6 flex h-12 items-center justify-center bg-neutral-900 text-[13px] font-medium text-white transition-colors hover:bg-neutral-700"
          >
            Check out
          </Link>
        </aside>
      </div>
    </div>
  );
}
