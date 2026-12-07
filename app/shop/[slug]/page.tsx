"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Heart, Minus, Plus, ChevronDown } from "lucide-react";

import { formatPrice } from "../../../lib/products";
import { ProductVisual } from "../../../components/ProductVisual";
import { StarRating } from "../../../components/StarRating";
import { ProductCard } from "../../../components/ProductCard";
import { useCart } from "../../../context/CartContext";

import {
  fetchProductBySlug,
  fetchRelatedProducts,
  toCardProduct,
  ApiProduct,
  ApiProductListItem,
} from "../../../lib/api";

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();

  const { addItem, isWishlisted, toggleWishlist } = useCart();

  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [related, setRelated] = useState<ApiProductListItem[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    let cancelled = false;

    setIsLoading(true);
    setNotFound(false);
    setProduct(null);
    setRelated([]);
    setActiveImage(0);
    setQuantity(1);

    fetchProductBySlug(params.slug)
      .then(async (p) => {
        if (cancelled) return;

        if (!p) {
          setNotFound(true);
          return;
        }

        setProduct(p);

        try {
          const relatedItems = await fetchRelatedProducts(p.id);

          if (!cancelled) {
            setRelated(relatedItems);
          }
        } catch {
          // Related products are optional.
        }
      })
      .catch(() => {
        if (!cancelled) setNotFound(true);
      })
      .finally(() => {
        if (!cancelled) setIsLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [params.slug]);

  if (isLoading) {
    return (
      <div className="mx-auto grid max-w-[1400px] gap-8 px-4 py-10 md:grid-cols-2 md:gap-14 md:px-8">
        <div className="aspect-square animate-pulse bg-neutral-100" />
        <div className="space-y-4 pt-4">
          <div className="h-3 w-24 animate-pulse bg-neutral-100" />
          <div className="h-8 w-3/4 animate-pulse bg-neutral-100" />
          <div className="h-4 w-28 animate-pulse bg-neutral-100" />
        </div>
      </div>
    );
  }

  if (notFound || !product) {
    return (
      <div className="flex min-h-[55vh] flex-col items-center justify-center gap-4 px-4 text-center">
        <h1 className="font-display text-2xl">Product not found</h1>
        <p className="max-w-sm text-sm text-neutral-500">
          This item may have been removed or the link is incorrect.
        </p>
        <Link
          href="/shop"
          className="mt-2 border border-neutral-900 px-8 py-3 text-[13px] transition-colors hover:bg-neutral-900 hover:text-white"
        >
          Back to shop
        </Link>
      </div>
    );
  }

  const cardProduct = toCardProduct(product);
  const wishlisted = isWishlisted(product.id);
  const relatedProducts = related.map(toCardProduct);

  const images = product.images || [];
  const hasImages = images.length > 0;
  const onSale = !!product.compareAtPrice && product.compareAtPrice > product.price;

  const maxQuantity = Math.max(1, product.stockCount || 1);

  const handleAddToCart = () => {
    if (!product.inStock) return;

    // addItem opens the cart drawer, which confirms the addition.
    addItem(cardProduct, quantity);
  };

  const handleBuyNow = () => {
    if (!product.inStock) return;

    addItem(cardProduct, quantity);
    router.push("/checkout");
  };

  return (
    <div className="mx-auto max-w-[1400px] px-4 pb-8 pt-6 md:px-8 md:pt-10">
      {/* Breadcrumb */}
      <nav className="mb-6 flex flex-wrap items-center gap-2 text-xs text-neutral-500 md:mb-8">
        <Link href="/shop" className="hover:text-black">
          Shop
        </Link>
        <span>/</span>
        <Link href={`/shop?category=${encodeURIComponent(product.category)}`} className="hover:text-black">
          {product.category}
        </Link>
      </nav>

      <section className="grid items-start gap-8 md:grid-cols-2 md:gap-14 lg:gap-20">
        {/* Gallery */}
        <div className="min-w-0 md:sticky md:top-24">
          <div className="relative aspect-square overflow-hidden bg-neutral-100">
            {hasImages ? (
              <img
                src={images[activeImage]?.url || images[0].url}
                alt={product.name}
                className="h-full w-full object-cover"
              />
            ) : (
              <ProductVisual className="h-full w-full" iconSize={64} />
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-3 grid grid-cols-5 gap-3">
              {images.map((image, index) => (
                <button
                  type="button"
                  key={image.url}
                  onClick={() => setActiveImage(index)}
                  aria-label={`View image ${index + 1}`}
                  aria-pressed={activeImage === index}
                  className={`aspect-square overflow-hidden bg-neutral-100 transition-opacity ${
                    activeImage === index ? "ring-1 ring-neutral-900" : "opacity-70 hover:opacity-100"
                  }`}
                >
                  <img src={image.url} alt="" className="h-full w-full object-cover" />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Info */}
        <div className="min-w-0 md:pt-2">
          <p className="label mb-3">{product.category}</p>

          <h1 className="font-display text-balance text-2xl leading-tight md:text-[34px]">{product.name}</h1>

          <div className="mt-4 flex flex-wrap items-baseline gap-3">
            <span className="text-lg">{formatPrice(product.price)}</span>
            {onSale && (
              <span className="text-sm text-neutral-400 line-through">
                {formatPrice(product.compareAtPrice!)}
              </span>
            )}
            {onSale && (
              <span className="bg-neutral-900 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-white">
                Sale
              </span>
            )}
            {!product.inStock && (
              <span className="border border-neutral-300 px-2 py-0.5 text-[10px] font-medium uppercase tracking-[0.12em] text-neutral-500">
                Sold out
              </span>
            )}
          </div>

          {product.reviewCount > 0 && (
            <div className="mt-3">
              <StarRating rating={product.rating} reviewCount={product.reviewCount} />
            </div>
          )}

          <p className="mt-6 text-[15px] leading-relaxed text-neutral-600">{product.shortDescription}</p>

          {/* Quantity */}
          <div className="mt-8">
            <p className="label mb-2">Quantity</p>
            <div className="flex items-center gap-4">
              <div className="flex h-12 items-center border border-neutral-300">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                  aria-label="Decrease quantity"
                  className="flex h-12 w-11 items-center justify-center hover:bg-neutral-100 disabled:opacity-30"
                >
                  <Minus size={14} />
                </button>
                <span className="w-10 text-center text-sm tabular-nums">{quantity}</span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(maxQuantity, q + 1))}
                  disabled={quantity >= maxQuantity || !product.inStock}
                  aria-label="Increase quantity"
                  className="flex h-12 w-11 items-center justify-center hover:bg-neutral-100 disabled:opacity-30"
                >
                  <Plus size={14} />
                </button>
              </div>
              {product.inStock && product.stockCount > 0 && product.stockCount <= 10 && (
                <span className="text-xs text-neutral-500">Only {product.stockCount} left</span>
              )}
            </div>
          </div>

          {/* Actions */}
          <div className="mt-6 space-y-3">
            <button
              type="button"
              onClick={handleAddToCart}
              disabled={!product.inStock}
              className="flex h-12 w-full items-center justify-center border border-neutral-900 text-[13px] font-medium transition-colors hover:bg-neutral-900 hover:text-white disabled:cursor-not-allowed disabled:border-neutral-200 disabled:text-neutral-400 disabled:hover:bg-transparent disabled:hover:text-neutral-400"
            >
              {product.inStock ? "Add to cart" : "Sold out"}
            </button>
            <button
              type="button"
              onClick={handleBuyNow}
              disabled={!product.inStock}
              className="flex h-12 w-full items-center justify-center bg-neutral-900 text-[13px] font-medium text-white transition-colors hover:bg-neutral-700 disabled:hidden"
            >
              Buy it now
            </button>
            <button
              type="button"
              onClick={() => toggleWishlist(product.id)}
              className="flex w-full items-center justify-center gap-2 py-2 text-xs text-neutral-600 hover:text-black"
            >
              <Heart
                size={15}
                strokeWidth={1.5}
                className={wishlisted ? "fill-neutral-900 text-neutral-900" : ""}
              />
              {wishlisted ? "Saved to wishlist" : "Save to wishlist"}
            </button>
          </div>

          {/* Details */}
          <div className="mt-8 border-t border-neutral-200">
            {product.description && (
              <Details title="Description" defaultOpen>
                <p className="whitespace-pre-line">{product.description}</p>
              </Details>
            )}
            {product.features.length > 0 && (
              <Details title="Features">
                <ul className="list-disc space-y-1.5 pl-4">
                  {product.features.map((feature) => (
                    <li key={feature}>{feature}</li>
                  ))}
                </ul>
              </Details>
            )}
            <Details title="Shipping & returns">
              <p>
                Orders placed before 1pm on business days are dispatched the same day, typically arriving in 1–3
                business days across South Africa. Free delivery on orders over R500.
              </p>
              <p className="mt-3 flex gap-4">
                <Link href="/policies/shipping-policy" className="text-black underline underline-offset-4">
                  Shipping policy
                </Link>
                <Link href="/policies/refund-policy" className="text-black underline underline-offset-4">
                  Returns policy
                </Link>
              </p>
            </Details>
            {product.sku && <p className="pt-4 text-xs text-neutral-400">SKU: {product.sku}</p>}
          </div>
        </div>
      </section>

      {/* Related */}
      {relatedProducts.length > 0 && (
        <section className="mt-20 md:mt-28">
          <h2 className="font-display mb-8 text-2xl md:text-3xl">You may also like</h2>
          <div className="grid grid-cols-2 gap-x-3 gap-y-8 md:grid-cols-4 md:gap-x-5">
            {relatedProducts.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}

function Details({
  title,
  children,
  defaultOpen = false,
}: {
  title: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
}) {
  return (
    <details open={defaultOpen} className="group border-b border-neutral-200">
      <summary className="flex cursor-pointer list-none items-center justify-between py-4 text-[14px] [&::-webkit-details-marker]:hidden">
        {title}
        <ChevronDown size={16} strokeWidth={1.5} className="transition-transform group-open:rotate-180" />
      </summary>
      <div className="pb-5 text-sm leading-relaxed text-neutral-600">{children}</div>
    </details>
  );
}
