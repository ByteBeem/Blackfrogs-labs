
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  Heart,
  Minus,
  Plus,
  ShoppingBag,
  ShieldCheck,
  Truck,
  RotateCcw,
  ChevronRight,
  CheckCircle2,
  Loader2,
  Star,
  MessageSquare,
  PackageCheck,
} from "lucide-react";

import { formatPrice } from "../../../lib/products";
import { ProductVisual } from "../../../components/ProductVisual";
import { StarRating } from "../../../components/StarRating";
import { ProductCard } from "../../../components/ProductCard";
import { useCart } from "../../../context/CartContext";
import { useToast } from "../../../context/ToastContext";

import {
  fetchProductBySlug,
  fetchRelatedProducts,
  toCardProduct,
  ApiProduct,
  ApiProductListItem,
} from "../../../lib/api";

type Tab = "description" | "features" | "shipping";

type Review = {
  id: string;
  name: string;
  rating: number;
  title: string;
  comment: string;
  date: string;
  verified: boolean;
};

// Temporary display structure until connected to the reviews API.
const EMPTY_REVIEWS: Review[] = [];

export default function ProductDetailPage() {
  const params = useParams<{ slug: string }>();
  const router = useRouter();

  const { addItem, isWishlisted, toggleWishlist } = useCart();
  const { showToast } = useToast();

  const [product, setProduct] = useState<ApiProduct | null>(null);
  const [related, setRelated] = useState<ApiProductListItem[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [tab, setTab] = useState<Tab>("description");

  const [reviews, setReviews] = useState<Review[]>(EMPTY_REVIEWS);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState("");
  const [reviewComment, setReviewComment] = useState("");
  const [showReviewForm, setShowReviewForm] = useState(false);

  useEffect(() => {
    let cancelled = false;

    setIsLoading(true);
    setNotFound(false);
    setProduct(null);
    setRelated([]);
    setActiveImage(0);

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
      <main className="flex min-h-[70vh] items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-gray-400">
          <Loader2 size={30} className="animate-spin" />
          <p className="text-sm font-medium">Loading product...</p>
        </div>
      </main>
    );
  }

  if (notFound || !product) {
    return (
      <main className="flex min-h-[65vh] flex-col items-center justify-center px-4 text-center">
        <PackageCheck size={44} className="mb-5 text-gray-300" />

        <h1 className="mb-2 text-2xl font-bold">
          Product not found
        </h1>

        <p className="mb-7 max-w-sm text-sm leading-relaxed text-gray-500">
          This item may have been removed or the link is incorrect.
        </p>

        <Link
          href="/shop"
          className="rounded-full bg-black px-7 py-3.5 text-sm font-bold text-white transition hover:bg-gray-800"
        >
          Back to Shop
        </Link>
      </main>
    );
  }

  const cardProduct = toCardProduct(product);
  const wishlisted = isWishlisted(product.id);
  const relatedProducts = related.map(toCardProduct);

  const images = product.images || [];
  const hasImages = images.length > 0;

  const averageRating = reviews.length
    ? reviews.reduce((sum, review) => sum + review.rating, 0) /
      reviews.length
    : product.rating;

  const reviewCount = reviews.length || product.reviewCount;

  const maxQuantity = Math.max(1, product.stockCount || 1);

  const handleAddToCart = () => {
    if (!product.inStock) return;

    addItem(cardProduct, quantity);
    showToast(`${quantity} × ${product.name} added to your cart.`);
  };

  const handleBuyNow = () => {
    if (!product.inStock) return;

    addItem(cardProduct, quantity);
    router.push("/checkout");
  };

  const handleSubmitReview = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    // Replace with your authenticated backend review API.
    showToast("Review submission will be available once reviews are connected.");

    setShowReviewForm(false);
    setReviewTitle("");
    setReviewComment("");
    setReviewRating(5);
  };

  const ratingDistribution = [5, 4, 3, 2, 1].map((rating) => ({
    rating,
    count: reviews.filter((review) => review.rating === rating).length,
  }));

  return (
    <main className="bg-white pb-20 pt-24 sm:pt-28">

      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">

        {/* Breadcrumb */}
        <nav className="mb-7 flex flex-wrap items-center gap-2 text-xs text-gray-400 sm:mb-10">
          <Link href="/" className="transition hover:text-black">
            Home
          </Link>

          <ChevronRight size={13} />

          <Link href="/shop" className="transition hover:text-black">
            Shop
          </Link>

          <ChevronRight size={13} />

          <Link
            href={`/shop?category=${encodeURIComponent(product.category)}`}
            className="transition hover:text-black"
          >
            {product.category}
          </Link>

          <ChevronRight size={13} />

          <span className="max-w-[180px] truncate font-semibold text-gray-700">
            {product.name}
          </span>
        </nav>

        {/* PRODUCT SECTION */}
        <section className="grid grid-cols-1 items-start gap-8 lg:grid-cols-2 lg:gap-14 xl:gap-20">

          {/* PRODUCT GALLERY */}
          <div className="min-w-0 lg:sticky lg:top-28">

            <div className="group relative overflow-hidden rounded-2xl border border-gray-100 bg-gray-50 sm:rounded-3xl">

              {hasImages ? (
                <img
                  src={images[activeImage]?.url || images[0].url}
                  alt={product.name}
                  className="aspect-square w-full object-cover transition duration-500 group-hover:scale-[1.02]"
                />
              ) : (
                <ProductVisual
                  product={cardProduct}
                  className="aspect-square w-full"
                  iconSize={90}
                />
              )}

              {product.compareAtPrice && (
                <span className="absolute left-4 top-4 rounded-full bg-black px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white sm:left-6 sm:top-6">
                  Special Offer
                </span>
              )}

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label={
                  wishlisted
                    ? "Remove from wishlist"
                    : "Add to wishlist"
                }
                className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full border border-gray-200 bg-white/95 shadow-sm transition hover:scale-105 sm:right-6 sm:top-6 sm:h-12 sm:w-12"
              >
                <Heart
                  size={19}
                  className={
                    wishlisted
                      ? "fill-black text-black"
                      : "text-gray-600"
                  }
                />
              </button>
            </div>

            {/* Image thumbnails */}
            {images.length > 1 && (
              <div className="mt-4 grid grid-cols-4 gap-3 sm:grid-cols-5">
                {images.map((image, index) => (
                  <button
                    type="button"
                    key={image.url}
                    onClick={() => setActiveImage(index)}
                    aria-label={`View product image ${index + 1}`}
                    aria-pressed={activeImage === index}
                    className={`overflow-hidden rounded-xl border-2 bg-gray-50 transition ${
                      activeImage === index
                        ? "border-black"
                        : "border-transparent hover:border-gray-300"
                    }`}
                  >
                    <img
                      src={image.url}
                      alt={`${product.name} view ${index + 1}`}
                      className="aspect-square w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Trust information */}
            <div className="mt-5 hidden grid-cols-3 gap-3 sm:grid">
              <TrustItem
                icon={Truck}
                title="Fast Delivery"
                description="Across South Africa"
              />

              <TrustItem
                icon={RotateCcw}
                title="Easy Returns"
                description="30-day returns"
              />

              <TrustItem
                icon={ShieldCheck}
                title="Warranty"
                description="90-day coverage"
              />
            </div>
          </div>

          {/* PRODUCT INFORMATION */}
          <div className="min-w-0">

            <p className="mb-3 text-xs font-bold uppercase tracking-[0.2em] text-gray-400">
              {product.category}
            </p>

            <h1 className="font-display text-2xl font-bold leading-tight tracking-tight text-gray-950 sm:text-3xl md:text-4xl xl:text-[42px]">
              {product.name}
            </h1>

            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
              <StarRating
                rating={product.rating}
                reviewCount={product.reviewCount}
                size={16}
              />

              <span className="text-xs text-gray-300">|</span>

              <span className="text-xs text-gray-500">
                SKU: {product.sku}
              </span>
            </div>

            {/* Price */}
            <div className="mt-7 border-b border-gray-100 pb-6">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-3xl font-black tracking-tight text-gray-950 sm:text-4xl">
                  {formatPrice(product.price)}
                </span>

                {product.compareAtPrice && (
                  <>
                    <span className="text-lg text-gray-400 line-through">
                      {formatPrice(product.compareAtPrice)}
                    </span>

                    <span className="rounded-full bg-gray-100 px-3 py-1 text-xs font-bold text-gray-800">
                      Save{" "}
                      {Math.round(
                        100 -
                          (product.price / product.compareAtPrice) * 100
                      )}
                      %
                    </span>
                  </>
                )}
              </div>

              <p className="mt-2 text-xs text-gray-500">
                Price includes VAT. Shipping calculated at checkout.
              </p>
            </div>

            {/* Description */}
            <p className="mt-6 text-sm leading-7 text-gray-600 sm:text-base">
              {product.shortDescription}
            </p>

            {/* Stock */}
            <div className="mt-6">
              {product.inStock ? (
                <div className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-800">
                  <CheckCircle2 size={15} />
                  In stock
                  {product.stockCount > 0 &&
                    ` · ${product.stockCount} available`}
                </div>
              ) : (
                <div className="inline-flex items-center gap-2 rounded-full bg-gray-100 px-3 py-2 text-xs font-semibold text-gray-500">
                  Currently out of stock
                </div>
              )}
            </div>

            {/* Quantity */}
            <div className="mt-7">
              <p className="mb-3 text-xs font-bold uppercase tracking-wider text-gray-500">
                Quantity
              </p>

              <div className="flex flex-wrap items-center gap-4">
                <div className="flex h-12 items-center rounded-full border border-gray-200">
                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.max(1, q - 1))
                    }
                    disabled={quantity <= 1}
                    aria-label="Decrease quantity"
                    className="flex h-12 w-11 items-center justify-center rounded-l-full transition hover:bg-gray-100 disabled:opacity-30"
                  >
                    <Minus size={15} />
                  </button>

                  <span className="w-10 text-center text-sm font-bold tabular-nums">
                    {quantity}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setQuantity((q) => Math.min(maxQuantity, q + 1))
                    }
                    disabled={quantity >= maxQuantity || !product.inStock}
                    aria-label="Increase quantity"
                    className="flex h-12 w-11 items-center justify-center rounded-r-full transition hover:bg-gray-100 disabled:opacity-30"
                  >
                    <Plus size={15} />
                  </button>
                </div>

                <span className="text-xs text-gray-400">
                  {product.inStock
                    ? `Maximum ${maxQuantity} per order`
                    : "Unavailable"}
                </span>
              </div>
            </div>

            {/* Purchase buttons */}
            <div className="mt-7 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <button
                type="button"
                onClick={handleAddToCart}
                disabled={!product.inStock}
                className="flex min-h-14 items-center justify-center gap-2 rounded-full bg-black px-5 py-4 text-sm font-bold text-white transition hover:bg-gray-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ShoppingBag size={18} />
                Add to Cart
              </button>

              <button
                type="button"
                onClick={handleBuyNow}
                disabled={!product.inStock}
                className="flex min-h-14 items-center justify-center rounded-full border-2 border-black px-5 py-4 text-sm font-bold text-black transition hover:bg-black hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
              >
                Buy Now
              </button>
            </div>

            {/* Mobile trust cards */}
            <div className="mt-7 grid grid-cols-3 gap-2 sm:hidden">
              <TrustItem
                icon={Truck}
                title="Delivery"
                description="Nationwide"
              />

              <TrustItem
                icon={RotateCcw}
                title="Returns"
                description="30 days"
              />

              <TrustItem
                icon={ShieldCheck}
                title="Warranty"
                description="90 days"
              />
            </div>

            {/* Product information tabs */}
            <div className="mt-10 border-t border-gray-200 pt-6">

              <div className="flex w-full gap-1 overflow-x-auto border-b border-gray-100">
                {(
                  [
                    "description",
                    "features",
                    "shipping",
                  ] as Tab[]
                ).map((item) => (
                  <button
                    type="button"
                    key={item}
                    onClick={() => setTab(item)}
                    className={`shrink-0 border-b-2 px-3 pb-3 text-xs font-bold capitalize transition sm:px-5 sm:text-sm ${
                      tab === item
                        ? "border-black text-black"
                        : "border-transparent text-gray-400 hover:text-gray-700"
                    }`}
                  >
                    {item}
                  </button>
                ))}
              </div>

              <div className="min-h-32 py-6">
                {tab === "description" && (
                  <p className="whitespace-pre-line text-sm leading-7 text-gray-600">
                    {product.description}
                  </p>
                )}

                {tab === "features" && (
                  product.features.length > 0 ? (
                    <ul className="space-y-3">
                      {product.features.map((feature) => (
                        <li
                          key={feature}
                          className="flex items-start gap-3 text-sm leading-relaxed text-gray-600"
                        >
                          <CheckCircle2
                            size={17}
                            className="mt-0.5 shrink-0 text-black"
                          />
                          {feature}
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="text-sm text-gray-400">
                      No feature details listed for this product.
                    </p>
                  )
                )}

                {tab === "shipping" && (
                  <div className="space-y-4 text-sm leading-7 text-gray-600">
                    <p>
                      Orders placed before 1pm on business days are
                      dispatched the same day via courier, typically
                      arriving in 1–3 business days across South Africa.
                    </p>

                    <p>
                      Free delivery applies automatically to orders
                      over R1,000.
                    </p>

                    <div className="flex flex-wrap gap-4">
                      <Link
                        href="/policies/shipping-policy"
                        className="font-semibold text-black underline underline-offset-4"
                      >
                        Shipping Policy
                      </Link>

                      <Link
                        href="/policies/refund-policy"
                        className="font-semibold text-black underline underline-offset-4"
                      >
                        Refund Policy
                      </Link>
                    </div>
                  </div>
                )}
              </div>
            </div>

          </div>
        </section>

        {/* CUSTOMER REVIEWS */}
        <section
          id="reviews"
          className="mt-20 border-t border-gray-100 pt-14 sm:mt-28 sm:pt-20"
        >
          <div className="mb-9 flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
            <div>
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-gray-400">
                Customer Feedback
              </p>

              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                Customer Reviews
              </h2>

              <p className="mt-2 text-sm text-gray-500">
                See what customers think about this product.
              </p>
            </div>

            <button
              type="button"
              onClick={() => setShowReviewForm(!showReviewForm)}
              className="inline-flex min-h-12 items-center justify-center gap-2 self-start rounded-full bg-black px-6 py-3 text-sm font-bold text-white transition hover:bg-gray-800 sm:self-auto"
            >
              <MessageSquare size={16} />
              Write a Review
            </button>
          </div>

          {/* Review submission form */}
          {showReviewForm && (
            <form
              onSubmit={handleSubmitReview}
              className="mb-10 rounded-2xl border border-gray-200 bg-gray-50 p-5 sm:p-7"
            >
              <h3 className="mb-5 text-lg font-bold">
                Share Your Experience
              </h3>

              <div className="mb-5">
                <label className="mb-2 block text-xs font-bold text-gray-600">
                  Your Rating
                </label>

                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((rating) => (
                    <button
                      type="button"
                      key={rating}
                      onClick={() => setReviewRating(rating)}
                      aria-label={`${rating} stars`}
                      className="p-1"
                    >
                      <Star
                        size={25}
                        className={
                          rating <= reviewRating
                            ? "fill-black text-black"
                            : "text-gray-300"
                        }
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div className="mb-4">
                <label className="mb-2 block text-xs font-bold text-gray-600">
                  Review Title
                </label>

                <input
                  required
                  maxLength={100}
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Summarise your experience"
                  className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-black"
                />
              </div>

              <div className="mb-5">
                <label className="mb-2 block text-xs font-bold text-gray-600">
                  Your Review
                </label>

                <textarea
                  required
                  minLength={10}
                  maxLength={2000}
                  rows={5}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Tell other customers what you liked or disliked..."
                  className="w-full resize-y rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-black"
                />
              </div>

              <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
                <button
                  type="button"
                  onClick={() => setShowReviewForm(false)}
                  className="rounded-full border border-gray-300 px-6 py-3 text-sm font-bold"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  className="rounded-full bg-black px-6 py-3 text-sm font-bold text-white"
                >
                  Submit Review
                </button>
              </div>
            </form>
          )}

          {/* Rating overview */}
          <div className="grid grid-cols-1 gap-7 rounded-2xl border border-gray-200 p-5 sm:p-7 md:grid-cols-2">

            <div className="flex flex-col items-center justify-center border-b border-gray-100 pb-7 text-center md:border-b-0 md:border-r md:pb-0">
              <span className="text-5xl font-black tracking-tight">
                {Number(averageRating || 0).toFixed(1)}
              </span>

              <div className="my-3 flex gap-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <Star
                    key={star}
                    size={19}
                    className={
                      star <= Math.round(averageRating)
                        ? "fill-black text-black"
                        : "text-gray-200"
                    }
                  />
                ))}
              </div>

              <p className="text-xs text-gray-500">
                Based on {reviewCount} reviews
              </p>
            </div>

            <div className="flex flex-col justify-center gap-3">
              {ratingDistribution.map(({ rating, count }) => (
                <div
                  key={rating}
                  className="flex items-center gap-3"
                >
                  <span className="w-8 shrink-0 text-xs font-semibold text-gray-500">
                    {rating} star
                  </span>

                  <div className="h-2 flex-1 overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full bg-black transition-all"
                      style={{
                        width: `${
                          reviews.length
                            ? (count / reviews.length) * 100
                            : 0
                        }%`,
                      }}
                    />
                  </div>

                  <span className="w-6 text-right text-xs text-gray-400">
                    {count}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Review list */}
          <div className="mt-8 space-y-4">
            {reviews.length > 0 ? (
              reviews.map((review) => (
                <article
                  key={review.id}
                  className="rounded-2xl border border-gray-100 p-5 sm:p-6"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <div className="mb-2 flex gap-1">
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            size={14}
                            className={
                              star <= review.rating
                                ? "fill-black text-black"
                                : "text-gray-200"
                            }
                          />
                        ))}
                      </div>

                      <h3 className="font-bold">
                        {review.title}
                      </h3>
                    </div>

                    <span className="text-xs text-gray-400">
                      {review.date}
                    </span>
                  </div>

                  <p className="mt-3 text-sm leading-7 text-gray-600">
                    {review.comment}
                  </p>

                  <div className="mt-5 flex flex-wrap items-center gap-2">
                    <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-100 text-xs font-bold">
                      {review.name.charAt(0).toUpperCase()}
                    </span>

                    <span className="text-xs font-bold">
                      {review.name}
                    </span>

                    {review.verified && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-gray-500">
                        <CheckCircle2 size={12} />
                        Verified Purchase
                      </span>
                    )}
                  </div>
                </article>
              ))
            ) : (
              <div className="rounded-2xl border border-dashed border-gray-200 px-5 py-12 text-center">
                <MessageSquare
                  size={30}
                  className="mx-auto mb-4 text-gray-300"
                />

                <h3 className="font-bold">
                  No customer reviews yet
                </h3>

                <p className="mx-auto mt-2 max-w-sm text-sm leading-relaxed text-gray-500">
                  Be the first to share your experience with this product.
                </p>

                <button
                  type="button"
                  onClick={() => setShowReviewForm(true)}
                  className="mt-5 text-sm font-bold underline underline-offset-4"
                >
                  Write the first review
                </button>
              </div>
            )}
          </div>
        </section>

        {/* RELATED PRODUCTS */}
        {relatedProducts.length > 0 && (
          <section className="mt-20 border-t border-gray-100 pt-14 sm:mt-28 sm:pt-20">
            <div className="mb-8">
              <p className="mb-2 text-xs font-bold uppercase tracking-[0.2em] text-gray-400">
                Discover More
              </p>

              <h2 className="font-display text-2xl font-bold sm:text-3xl">
                You May Also Like
              </h2>
            </div>

            <div className="grid grid-cols-2 gap-3 sm:grid-cols-2 sm:gap-5 lg:grid-cols-4">
              {relatedProducts.map((relatedProduct) => (
                <ProductCard
                  key={relatedProduct.id}
                  product={
                    relatedProduct as Parameters<
                      typeof ProductCard
                    >[0]["product"]
                  }
                />
              ))}
            </div>
          </section>
        )}
      </div>
    </main>
  );
}

function TrustItem({
  icon: Icon,
  title,
  description,
}: {
  icon: typeof Truck;
  title: string;
  description: string;
}) {
  return (
    <div className="flex min-w-0 flex-col items-center justify-center rounded-xl border border-gray-100 bg-gray-50/70 px-2 py-4 text-center">
      <Icon size={19} className="mb-2 text-gray-800" />

      <p className="text-[11px] font-bold text-gray-800">
        {title}
      </p>

      <p className="mt-1 text-[10px] leading-tight text-gray-400">
        {description}
      </p>
    </div>
  );
}
