// components/OrderTracker.tsx
import { Check } from "lucide-react";
import { TRACK_STEPS, getStepIndex } from "../lib/ordersApi";

export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();

  const style =
    s.includes("deliver") || s.includes("complete")
      ? "bg-green-100 text-green-700"
      : s.includes("cancel") || s.includes("refund") || s.includes("fail")
      ? "bg-red-100 text-red-700"
      : s.includes("ship") || s.includes("transit")
      ? "bg-blue-100 text-blue-700"
      : s === "pending"
      ? "bg-amber-100 text-amber-700"
      : "bg-black text-white";

  return (
    <span className={`inline-block shrink-0 rounded-full px-3 py-1 text-xs font-bold ${style}`}>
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
      className={`flex gap-1.5 ${className}`}
      role="progressbar"
      aria-label="Order progress"
      aria-valuemin={0}
      aria-valuemax={TRACK_STEPS.length}
      aria-valuenow={cancelled ? 0 : current + 1}
    >
      {TRACK_STEPS.map((step, i) => (
        <span
          key={step.label}
          className={`h-1.5 flex-1 rounded-full ${
            cancelled ? "bg-red-200" : i <= current ? "bg-black" : "bg-gray-200"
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
                    lineDone ? "bg-black" : "bg-gray-200"
                  }`}
                />
                {/* horizontal connector (md+) */}
                <span
                  aria-hidden="true"
                  className={`absolute left-1/2 top-4 hidden h-px w-full -translate-y-1/2 md:block ${
                    lineDone ? "bg-black" : "bg-gray-200"
                  }`}
                />
              </>
            )}

            <span
              className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 ${
                done
                  ? "border-black bg-black text-white"
                  : active
                  ? "border-black bg-white"
                  : "border-gray-200 bg-white"
              }`}
            >
              {done ? (
                <Check size={15} strokeWidth={3} />
              ) : active ? (
                <span className="h-2.5 w-2.5 animate-pulse rounded-full bg-black" />
              ) : null}
            </span>

            <div className="min-w-0 pt-1 md:px-2 md:pt-0">
              <p className={`text-sm font-bold ${done || active ? "text-black" : "text-gray-500"}`}>
                {step.label}
              </p>
              <p className={`text-xs ${done || active ? "text-gray-500" : "text-gray-400"}`}>
                {step.hint}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}