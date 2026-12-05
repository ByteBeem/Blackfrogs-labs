"use client";

// app/payment/success/page.tsx
// PayFast sends the customer here after paying: /payment/success?orderId=<id>
// This page is display only. The order is confirmed by PayFast's server-to-server
// notification, so even if this page fails the payment is not affected.
// It checks the order (cookie auth) and waits up to ~30s for the confirmation.

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ApiError,
  fetchMyOrder,
  formatDate,
  getStepIndex,
} from "../../../lib/ordersApi";
import type { ApiOrder } from "../../../lib/ordersApi";

const POLL_INTERVAL_MS = 3000;
const MAX_ATTEMPTS = 10;

type Phase = "loading" | "confirming" | "paid" | "unconfirmed" | "unknown";

const money = new Intl.NumberFormat("en-ZA", {
  style: "currency",
  currency: "ZAR",
});

// Confirmed, Processing, Shipped, Delivered... all mean the payment was received.
const isPaid = (status: string) => getStepIndex(status) >= 1;

const COPY: Record<Phase, { title: string; message: string }> = {
  loading: {
    title: "Checking your payment",
    message: "One moment while we look up your order.",
  },
  confirming: {
    title: "Confirming your payment",
    message:
      "We're waiting for confirmation from PayFast. This usually takes a few seconds.",
  },
  paid: {
    title: "Payment successful",
    message:
      "Thank you. We've received your payment and your order is now being processed.",
  },
  unconfirmed: {
    title: "Payment received",
    message:
      "Your bank is still confirming the payment. Your order will update automatically, so you can safely track it now.",
  },
  unknown: {
    title: "Payment submitted",
    message:
      "We couldn't load your order details right now. You can follow your order from your account.",
  },
};

function StatusIcon({ phase }: { phase: Phase }) {
  if (phase === "loading" || phase === "confirming") {
    return (
      <div
        className="mx-auto h-16 w-16 animate-spin rounded-full border-2 border-neutral-300 border-t-black"
        aria-hidden="true"
      />
    );
  }

  const filled = phase === "paid";

  return (
    <div
      className={`mx-auto flex h-16 w-16 items-center justify-center rounded-full border-2 border-black ${
        filled ? "bg-black text-white" : "bg-white text-black"
      }`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 24 24"
        className="h-8 w-8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M5 12.5l4.5 4.5L19 7.5" />
      </svg>
    </div>
  );
}

function Row({
  label,
  value,
  strong = false,
}: {
  label: string;
  value: string;
  strong?: boolean;
}) {
  return (
    <div className="flex items-baseline justify-between gap-6">
      <dt className="text-neutral-500">{label}</dt>
      <dd className={strong ? "text-base font-semibold" : "font-medium"}>
        {value}
      </dd>
    </div>
  );
}

function SuccessContent() {
  const router = useRouter();
  const orderId = useSearchParams().get("orderId");
  const [order, setOrder] = useState<ApiOrder | null>(null);
  const [phase, setPhase] = useState<Phase>(orderId ? "loading" : "unknown");

  useEffect(() => {
    if (!orderId) return;

    let cancelled = false;
    let attempts = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const check = async () => {
      attempts += 1;

      try {
        const data = await fetchMyOrder(orderId);
        if (cancelled) return;

        setOrder(data);

        if (isPaid(data.status)) {
          setPhase("paid");
          return;
        }

        setPhase("confirming");
      } catch (e) {
        if (cancelled) return;

        if (e instanceof ApiError && e.status === 401) {
          router.replace("/login");
          return;
        }

        setPhase("unknown");
        return;
      }

      if (attempts >= MAX_ATTEMPTS) {
        setPhase("unconfirmed");
        return;
      }

      timer = setTimeout(check, POLL_INTERVAL_MS);
    };

    void check();

    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [orderId, router]);

  const { title, message } = COPY[phase];

  const trackHref = orderId
    ? `/account/orders?id=${encodeURIComponent(orderId)}`
    : "/account/orders";

  return (
    <main className="flex min-h-screen items-center justify-center bg-white px-4 py-16 text-black">
      <div className="w-full max-w-md border border-black">
        <section
          className="px-8 pb-8 pt-10 text-center"
          role="status"
          aria-live="polite"
        >
          <StatusIcon phase={phase} />
          <p className="mt-6 text-xs uppercase tracking-[0.2em] text-neutral-500">
            Order confirmation
          </p>
          <h1 className="mt-2 text-3xl font-semibold tracking-tight">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-neutral-600">
            {message}
          </p>
        </section>

        {order && (
          <dl className="space-y-3 border-t border-black px-8 py-6 text-sm">
            <Row label="Order number" value={order.orderNumber} />
            <Row label="Date" value={formatDate(order.createdAt)} />
            <Row label="Payment method" value={order.paymentMethod} />
            <Row
              label="Status"
              value={
                order.status.toLowerCase() === "pending"
                  ? "Awaiting confirmation"
                  : order.status
              }
            />
            <div className="border-t border-neutral-200 pt-3">
              <Row label="Total" value={money.format(order.total)} strong />
            </div>
          </dl>
        )}

        <div className="flex flex-col gap-3 border-t border-black p-6 sm:flex-row">
          <Link
            href={trackHref}
            className="flex-1 border border-black bg-black px-5 py-3 text-center text-sm font-medium text-white transition-colors hover:bg-white hover:text-black focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
          >
            Track order
          </Link>
          <Link
            href="/"
            className="flex-1 border border-black bg-white px-5 py-3 text-center text-sm font-medium text-black transition-colors hover:bg-black hover:text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
          >
            Continue shopping
          </Link>
        </div>
      </div>
    </main>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense fallback={null}>
      <SuccessContent />
    </Suspense>
  );
}