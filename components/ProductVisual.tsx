import { Package } from "lucide-react";

/**
 * Product thumbnail. Shows the product photo when there is one, otherwise a
 * neutral placeholder. Used by checkout and other places that show a product
 * in a small square.
 */
export function ProductVisual({
  product,
  className = "",
  iconSize = 32,
}: {
  product?: { image?: string; name?: string } | unknown;
  className?: string;
  iconSize?: number;
}) {
  const p = product as { image?: string; name?: string } | undefined;

  if (p?.image) {
    return <img src={p.image} alt={p.name ?? ""} className={`object-cover ${className}`} />;
  }

  return (
    <div
      className={`flex items-center justify-center bg-neutral-100 text-neutral-300 ${className}`}
      aria-hidden="true"
    >
      <Package size={iconSize} strokeWidth={1.2} />
    </div>
  );
}
