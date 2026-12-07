import { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "../../components/PageHeader";

export const metadata: Metadata = {
  title: "About Us",
  description: "Learn about Black Frog Labs — premium mobile accessories and expert device repairs based in Lydenburg, South Africa.",
};

const STORE_LAT = -25.087737;
const STORE_LNG = 30.416009;

const STATS = [
  { value: "4,000+", label: "Devices repaired" },
  { value: "4.8/5", label: "Average rating" },
  { value: "90-day", label: "Warranty, every order" },
  { value: "1–3 day", label: "Nationwide delivery" },
];

const VALUES = [
  { title: "Quality first", desc: "Every product is tested by the same technicians who repair thousands of devices a year." },
  { title: "People over process", desc: "Real support from real people — before, during, and after your order." },
  { title: "Built to last", desc: "We stock accessories we'd genuinely recommend to our repair customers." },
  { title: "Standing behind it", desc: "90-day warranty on every product, no fine print games." },
];

export default function AboutPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Our story"
        title="From repair bench to online store"
        description="Black Frog Labs started as a mobile device repair shop in Lydenburg — and grew into a store stocked with the same accessories we trust our customers' devices with."
      />

      <section className="mx-auto max-w-3xl px-4 py-14 md:py-20">
        <h2 className="font-display mb-5 text-2xl md:text-3xl">Built on the repair bench</h2>
        <div className="space-y-4 text-[15px] leading-relaxed text-neutral-600">
          <p>
            After years of replacing cheap chargers and cables that failed within weeks, our technicians started
            stocking the parts and accessories they&apos;d actually trust with their own devices — and customers kept
            asking where to buy them.
          </p>
          <p>
            That demand became Black Frog Labs&apos; online store: chargers, cables, cases, power banks and audio
            gear, chosen with the same standard we apply to every repair that comes across our bench.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-[1100px] px-4 md:px-8">
        <dl className="grid grid-cols-2 border-y border-neutral-200 md:grid-cols-4">
          {STATS.map((s, i) => (
            <div
              key={s.label}
              className={`py-8 text-center ${i % 2 === 1 ? "border-l border-neutral-200" : ""} ${
                i > 1 ? "border-t border-neutral-200 md:border-t-0" : ""
              } ${i > 0 ? "md:border-l md:border-neutral-200" : ""}`}
            >
              <dd className="font-display text-2xl md:text-3xl">{s.value}</dd>
              <dt className="mt-1 text-xs text-neutral-500">{s.label}</dt>
            </div>
          ))}
        </dl>
      </section>

      <section className="mx-auto max-w-[1100px] px-4 py-16 md:px-8 md:py-24">
        <h2 className="font-display mb-10 text-center text-2xl md:text-3xl">What we stand for</h2>
        <div className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
          {VALUES.map(({ title, desc }) => (
            <div key={title} className="border-t border-neutral-200 pt-5">
              <h3 className="mb-1.5 text-[15px] font-medium">{title}</h3>
              <p className="text-sm leading-relaxed text-neutral-500">{desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-[1100px] px-4 md:px-8">
        <div className="grid gap-8 md:grid-cols-[1fr_1.4fr] md:gap-12">
          <div>
            <p className="label mb-3">Visit us</p>
            <h2 className="font-display mb-4 text-2xl md:text-3xl">Lydenburg, Mpumalanga</h2>
            <p className="mb-6 text-[15px] leading-relaxed text-neutral-600">
              Drop by for in-person repairs, or shop online and we&apos;ll bring it to you.
            </p>
            <p className="mb-6 text-sm text-neutral-500">
              Mon–Sat, 09:00–17:00
              <br />
              +27 66 374 3513
            </p>
            <div className="flex flex-wrap gap-3">
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${STORE_LAT},${STORE_LNG}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-12 items-center bg-neutral-900 px-8 text-[13px] font-medium text-white transition-colors hover:bg-neutral-700"
              >
                Get directions
              </a>
              <Link
                href="/contact"
                className="flex h-12 items-center border border-neutral-900 px-8 text-[13px] font-medium transition-colors hover:bg-neutral-900 hover:text-white"
              >
                Contact us
              </Link>
            </div>
          </div>
          <div className="h-[300px] overflow-hidden border border-neutral-200 md:h-[360px]">
            <iframe
              title="Store location"
              src={`https://www.google.com/maps?q=${STORE_LAT},${STORE_LNG}&z=16&output=embed`}
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
            />
          </div>
        </div>
      </section>
    </div>
  );
}
