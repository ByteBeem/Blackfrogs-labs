export function PageHeader({
  eyebrow,
  title,
  description,
}: {
  eyebrow?: string;
  title: string;
  description?: string;
}) {
  return (
    <section className="border-b border-neutral-200 px-4 pb-10 pt-14 md:pb-14 md:pt-20">
      <div className="mx-auto max-w-3xl text-center">
        {eyebrow && <p className="label mb-4">{eyebrow}</p>}
        <h1 className="font-display text-balance text-3xl md:text-[40px] md:leading-[1.1]">{title}</h1>
        {description && (
          <p className="mx-auto mt-4 max-w-xl text-[15px] leading-relaxed text-neutral-500">
            {description}
          </p>
        )}
      </div>
    </section>
  );
}
