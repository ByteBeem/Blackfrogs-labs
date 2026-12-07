// components/OrderTracker.tsx
import { Check } from "lucide-react";
import { TRACK_STEPS, getStepIndex } from "../lib/ordersApi";

export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();

  const dot =
    s.includes("deliver") || s.includes("complete")
      ? "bg-green-600"
      : s.includes("cancel") || s.includes("refund") || s.includes("fail")
      ? "bg-red-600"
      : s.includes("ship") || s.includes("transit")
      ? "bg-blue-600"
      : s === "pending"
      ? "bg-amber-500"
      : "bg-neutral-900";

  return (
    <span className="inline-flex shrink-0 items-center gap-2 text-[11px] font-medium uppercase tracking-[0.1em]">
      <span className={`h-1.5 w-1.5 rounded-full ${dot}`} aria-hidden="true" />
      {s === "pending" ? "Awaiting payment" : status}
    </span>
  );
}

/** Slim 5-segment progress bar for cards. */
export function OrderProgress({
  status,
  className = "",
}: {
  status: string;
  className?: string;
}) {
  const current = getStepIndex(status);
  const cancelled = current === -1;

  return (
    <span
      className={`flex gap-1 ${className}`}
      role="progressbar"
      aria-label="Order progress"
      aria-valuemin={0}
      aria-valuemax={TRACK_STEPS.length}
      aria-valuenow={cancelled ? 0 : current + 1}
    >
      {TRACK_STEPS.map((step, i) => (
        <span
          key={step.label}
          className={`h-0.5 flex-1 ${
            cancelled ? "bg-red-200" : i <= current ? "bg-neutral-900" : "bg-neutral-200"
          }`}
        />
      ))}
    </span>
  );
}

/** Full timeline: vertical on phones, horizontal from md up. */
export function OrderTracker({ status }: { status: string }) {
  const current = getStepIndex(status);
  const last = TRACK_STEPS.length - 1;

  return (
    <ol className="flex flex-col md:flex-row">
      {TRACK_STEPS.map((step, i) => {
        const done = i < current || current === last;
        const active = i === current && !done;
        const lineDone = i < current;

        return (
          <li
            key={step.label}
            className="relative flex gap-4 pb-7 last:pb-0 md:flex-1 md:flex-col md:items-center md:gap-3 md:pb-0 md:text-center"
          >
            {i < last && (
              <>
                {/* vertical connector (mobile) */}
                <span
                  aria-hidden="true"
                  className={`absolute bottom-0 left-4 top-8 w-px -translate-x-1/2 md:hidden ${
                    lineDone ? "bg-neutral-900" : "bg-neutral-200"
                  }`}
                />
                {/* horizontal connector (md+) */}
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 top-4 hidden h-px w-full -translate-y-1/2 md:block ${
                    lineDone ? "bg-neutral-900" : "bg-neutral-200"
                  }`}
                />
              </>
            )}

            <span
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border ${
                done
                  ? "border-neutral-900 bg-neutral-900 text-white"
                  : active
                  ? "border-neutral-900 bg-white"
                  : "border-neutral-200 bg-white"
              }`}
            >
              {done ? (
                <Check size={14} strokeWidth={2.5} />
              ) : active ? (
                <span className="h-2 w-2 animate-pulse rounded-full bg-neutral-900" />
              ) : null}
            </span>

            <div className="min-w-0 pt-1 md:px-2 md:pt-0">
              <p className={`text-[13px] font-medium ${done || active ? "text-black" : "text-neutral-500"}`}>
                {step.label}
              </p>
              <p className={`text-xs ${done || active ? "text-neutral-500" : "text-neutral-400"}`}>
                {step.hint}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
