import { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "../../components/PageHeader";

export const metadata: Metadata = {
  title: "Repair Services",
  description: "Professional mobile device repairs in Lydenburg — screen repair, battery replacement, charging port repair, and water damage treatment.",
};

const SERVICES = [
  {
    title: "Screen repair",
    description: "High-quality OLED & LCD replacements with precision calibration.",
    features: ["Same-day service", "OEM-quality parts", "Touch sensitivity test", "Colour accuracy guaranteed"],
    price: "From R450",
  },
  {
    title: "Battery replacement",
    description: "Premium batteries for extended device longevity and performance.",
    features: ["90-day warranty", "Capacity testing", "Safe disposal", "Battery health diagnostics"],
    price: "From R350",
  },
  {
    title: "Charging port repair",
    description: "Restore fast, stable charging and data transfer.",
    features: ["USB-C & Lightning", "Fast turnaround", "Connection testing", "Charging optimisation"],
    price: "From R300",
  },
  {
    title: "Water damage treatment",
    description: "Advanced liquid damage diagnostics and recovery.",
    features: ["Ultrasonic cleaning", "Component-level repair", "Data recovery options", "Prevention advice"],
    price: "From R500",
  },
];

const PAYMENT_METHODS = ["Visa / Mastercard", "Instant EFT", "Cash"];

export default function ServicesPage() {
  return (
    <div>
      <PageHeader
        eyebrow="Repairs"
        title="Professional repair services"
        description="Precision, speed, and reliability — the same standard we apply to every accessory we sell."
      />

      <section className="mx-auto max-w-4xl px-4 py-12 md:py-16">
        <div className="border-t border-neutral-200">
          {SERVICES.map(({ title, description, features, price }) => (
            <div
              key={title}
              className="grid gap-5 border-b border-neutral-200 py-8 md:grid-cols-[1.2fr_1fr_auto] md:items-start md:gap-10"
            >
              <div>
                <h3 className="text-[17px] font-medium">{title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-neutral-500">{description}</p>
              </div>
              <ul className="space-y-1.5 text-sm text-neutral-600">
                {features.map((f) => (
                  <li key={f}>{f}</li>
                ))}
              </ul>
              <div className="flex items-center justify-between gap-6 md:flex-col md:items-end md:gap-4">
                <p className="text-[15px]">{price}</p>
                <Link
                  href="/book-repair"
                  className="flex h-10 items-center bg-neutral-900 px-6 text-[13px] font-medium text-white transition-colors hover:bg-neutral-700"
                >
                  Book now
                </Link>
              </div>
            </div>
          ))}
        </div>

        <p className="mt-10 text-center text-sm text-neutral-500">
          We accept {PAYMENT_METHODS.join(", ")}.{" "}
          <Link href="/track-repair" className="text-black underline underline-offset-4">
            Track an existing repair
          </Link>
        </p>
      </section>
    </div>
  );
}
