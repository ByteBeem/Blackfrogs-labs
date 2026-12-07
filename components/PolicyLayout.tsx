import Link from "next/link";
import { PageHeader } from "./PageHeader";

export function PolicyLayout({
  title,
  lastUpdated,
  intro,
  sections,
}: {
  title: string;
  lastUpdated: string;
  intro?: string;
  sections: { heading: string; body: React.ReactNode }[];
}) {
  return (
    <div>
      <PageHeader eyebrow="Policies" title={title} description={`Last updated: ${lastUpdated}`} />
      <div className="mx-auto max-w-2xl px-4 py-12 md:py-16">
        {intro && <p className="mb-10 text-[15px] leading-relaxed text-neutral-600">{intro}</p>}

        <div className="space-y-10">
          {sections.map((s, i) => (
            <div key={i} id={`section-${i + 1}`}>
              <h2 className="mb-3 text-[17px] font-medium">
                {i + 1}. {s.heading}
              </h2>
              <div className="space-y-3 text-[15px] leading-relaxed text-neutral-600">{s.body}</div>
            </div>
          ))}
        </div>

        <div className="mt-14 border-t border-neutral-200 pt-6">
          <p className="text-sm text-neutral-500">
            Questions about this policy? Visit our{" "}
            <Link href="/contact" className="text-black underline underline-offset-4">
              contact page
            </Link>{" "}
            or email{" "}
            <a href="mailto:info@blackfroglabs.co.za" className="text-black underline underline-offset-4">
              info@blackfroglabs.co.za
            </a>
            .
          </p>
        </div>
      </div>
    </div>
  );
}
