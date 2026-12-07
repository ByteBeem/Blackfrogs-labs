import Link from "next/link";
import { Instagram, Facebook } from "lucide-react";

const LINKS = [
  { label: "Shop", href: "/shop" },
  { label: "Repairs", href: "/services" },
  { label: "Track repair", href: "/track-repair" },
  { label: "About", href: "/about" },
  { label: "Contact", href: "/contact" },
  { label: "FAQ", href: "/faq" },
  { label: "Wishlist", href: "/wishlist" },
];

const POLICIES = [
  { label: "Shipping", href: "/policies/shipping-policy" },
  { label: "Returns", href: "/policies/refund-policy" },
  { label: "Terms", href: "/policies/terms-of-service" },
  { label: "Privacy", href: "/policies/privacy-policy" },
  { label: "Disclaimer", href: "/policies/disclaimer" },
];

export default function Footer() {
  return (
    <footer className="mt-24 border-t border-neutral-200">
      <div className="mx-auto max-w-[1400px] px-4 py-12 md:px-8">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <p className="text-[13px] font-semibold uppercase tracking-[0.22em]">Black Frog Labs</p>
            <p className="mt-4 max-w-xs text-[13px] leading-relaxed text-neutral-500">
              Mobile accessories and expert device repairs. Lydenburg, Mpumalanga — shipping across South Africa.
            </p>
            <div className="mt-5 flex items-center gap-1 -ml-2">
              <a
                href="https://www.instagram.com/blackfroglabs"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Instagram"
                className="flex h-10 w-10 items-center justify-center transition-opacity hover:opacity-60"
              >
                <Instagram size={18} strokeWidth={1.5} />
              </a>
              <a
                href="https://www.facebook.com/p/Black-FROG-Labs-61573402086912"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Facebook"
                className="flex h-10 w-10 items-center justify-center transition-opacity hover:opacity-60"
              >
                <Facebook size={18} strokeWidth={1.5} />
              </a>
            </div>
          </div>

          <FooterList title="Store" links={LINKS} />
          <FooterList title="Policies" links={POLICIES} />
        </div>

        <div className="mt-12 flex flex-col gap-2 border-t border-neutral-200 pt-6 text-xs text-neutral-500 md:flex-row md:items-center md:justify-between">
          <p>© {new Date().getFullYear()} Black Frog Labs</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            <a href="tel:+27663743513" className="hover:text-black">+27 66 374 3513</a>
            <a href="mailto:info@blackfroglabs.co.za" className="hover:text-black">info@blackfroglabs.co.za</a>
            <span>Mon–Sat, 09:00–17:00</span>
          </p>
        </div>
      </div>
    </footer>
  );
}

function FooterList({
  title,
  links,
}: {
  title: string;
  links: { label: string; href: string }[];
}) {
  return (
    <div>
      <h4 className="label mb-4">{title}</h4>
      <ul className="space-y-2.5">
        {links.map((l) => (
          <li key={l.label}>
            <Link href={l.href} className="text-[13px] text-neutral-700 transition-colors hover:text-black">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
