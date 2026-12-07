"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Landmark,
  Wallet,
  Banknote,
  AlertCircle,
  ShieldCheck,
  Lock,
  ChevronLeft,
  CheckCircle2,
  Loader2,
  Copy,
  Check,
  Upload,
  FileText,
  X,
  Info,
} from "lucide-react";

import { useCart } from "../../context/CartContext";
import { useAuth } from "../../context/AuthContext";
import { formatPrice } from "../../lib/products";
import { ProductVisual } from "../../components/ProductVisual";
import { saveOrder, generateOrderId } from "../../lib/orders";
import { Address } from "../../lib/types";

const PROVINCES = [
  "Eastern Cape",
  "Free State",
  "Gauteng",
  "KwaZulu-Natal",
  "Limpopo",
  "Mpumalanga",
  "Northern Cape",
  "North West",
  "Western Cape",
];

type PaymentMethod = "bank" | "eft" | "cod";

const API_URL =
  process.env.NEXT_PUBLIC_ISDEVELOPMENT === "true"
    ? "http://localhost:5041"
    : "https://api.blackfroglabs.co.za";

const BANK_DETAILS = {
  bankName: "Capitec Business",
  accountHolder: "Black Frog Labs (Pty) Ltd",
  accountNumber: "1052942750",
  accountType: "Business Account",
  // Optional: add your branch code here and it will be shown automatically.
  branchCode: "",
};

const PROOF_MAX_BYTES = 5 * 1024 * 1024; // 5 MB
const PROOF_ACCEPTED_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];
const PROOF_ACCEPTED_EXTENSIONS = ["pdf", "jpg", "jpeg", "png", "webp"];
const PROOF_ACCEPT_ATTR =
  ".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp";

const inputClass =
  "w-full min-w-0 rounded-none border border-gray-200 bg-white px-4 py-3.5 text-sm outline-none transition-all focus:border-black focus:ring-2 focus:ring-black/5 read-only:cursor-not-allowed read-only:bg-gray-100 read-only:text-gray-500";

const buttonClass =
  "flex min-h-12 items-center justify-center rounded-none px-5 py-3 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-60";

export default function CheckoutPage() {
  const router = useRouter();

  const { items, subtotal, shipping, tax, total, clearCart } = useCart();
  const { user, isLoading: authLoading } = useAuth();

  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [isPlacingOrder, setIsPlacingOrder] = useState(false);
  const [placingOrderMessage, setPlacingOrderMessage] = useState("");
  const [orderError, setOrderError] = useState<string | null>(null);
  const [serverOrderId, setServerOrderId] = useState<string | null>(null);

  const [paymentReference, setPaymentReference] = useState("");
  const [proofFile, setProofFile] = useState<File | null>(null);
  const [proofError, setProofError] = useState<string | null>(null);

  const [email, setEmail] = useState("");
  const [address, setAddress] = useState<Address>({
    fullName: "",
    line1: "",
    city: "",
    province: "Mpumalanga",
    postalCode: "",
    country: "South Africa",
    phone: "",
  });

  const [paymentMethod, setPaymentMethod] =
    useState<PaymentMethod>("bank");

  // Authentication protection.
  useEffect(() => {
    if (authLoading) return;

    if (!user) {
      router.replace(
        `/login?redirectTo=${encodeURIComponent("/checkout")}`
      );
    }
  }, [user, authLoading, router]);

  // Populate profile details once authentication has completed.
  useEffect(() => {
    if (!user) return;

    setEmail(user.email || "");

    setAddress((previous) => ({
      ...previous,
      fullName: user.fullName || previous.fullName,
    }));
  }, [user]);

  // Generate a stable payment reference for bank transfers (client-side only).
  useEffect(() => {
    setPaymentReference((previous) => previous || generateOrderId());
  }, []);

  // Redirect to cart if there are no products.
  useEffect(() => {
    if (authLoading || !user || isPlacingOrder) return;

    if (items.length === 0) {
      router.replace("/cart");
    }
  }, [items.length, authLoading, user, isPlacingOrder, router]);

  const updateAddress = (field: keyof Address, value: string) => {
    setServerOrderId(null);
    setAddress((previous) => ({
      ...previous,
      [field]: value,
    }));
  };

  const nextStep = (next: 1 | 2 | 3) => {
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleShippingSubmit = (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();
    nextStep(2);
  };

  const handlePaymentSubmit = (
    e: React.FormEvent<HTMLFormElement>
  ) => {
    e.preventDefault();

    if (paymentMethod === "bank" && !proofFile) {
      setProofError(
        "Please upload your proof of payment before continuing."
      );
      document
        .getElementById("proof-of-payment-section")
        ?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }

    nextStep(3);
  };

  const handleProofSelect = (file: File) => {
    const validationError = validateProofFile(file);
    if (validationError) {
      setProofError(validationError);
      return;
    }
    setProofError(null);
    setOrderError(null);
    setProofFile(file);
  };

  const handleProofRemove = () => {
    setProofFile(null);
    setProofError(null);
  };

  const createServerOrder = async (
    method: "EFT" | "BankTransfer"
  ): Promise<string> => {
    const orderResponse = await fetch(`${API_URL}/api/orders`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        email,
        ShippingCity: address.city,
        ShippingLine1: address.line1,
        ShippingProvince: address.province,
        ShippingPostalCode: address.postalCode,
        ShippingCountry: address.country,
        ShippingPhone: address.phone,

        items: items.map(({ product, quantity }) => ({
          productId: product.id,
          quantity,
        })),
        subtotal,
        shipping,
        tax,
        total,
        paymentMethod: method,
        paymentReference,
      }),
    });
    const orderResult: unknown = await orderResponse.json().catch(() => null);

    if (!orderResponse.ok) {
      throw new Error(
        getResponseError(orderResult, "We couldn't create your order.")
      );
    }

    const returnedOrderId = isRecord(orderResult)
      ? orderResult.id ??
        orderResult.orderId ??
        (isRecord(orderResult.order) ? orderResult.order.id : null)
      : null;
    if (
      (typeof returnedOrderId !== "string" &&
        typeof returnedOrderId !== "number") ||
      String(returnedOrderId).trim() === ""
    ) {
      throw new Error(
        "The server created the order but didn't return an order ID."
      );
    }

    return String(returnedOrderId);
  };

  const handlePlaceOrder = async () => {
    if (isPlacingOrder) return;

    setIsPlacingOrder(true);
    setOrderError(null);
    setPlacingOrderMessage("");

    const order = {
      id: generateOrderId(),
      date: new Date().toISOString(),
      items,
      subtotal,
      shipping,
      tax,
      total,
      address,
      paymentMethod:
        paymentMethod === "bank"
          ? "Bank Transfer"
          : paymentMethod === "eft"
            ? "Instant EFT"
            : "Cash on Collection",
      status: "Processing" as const,
      email,
    };

    if (paymentMethod === "bank" || paymentMethod === "eft") {
      try {
        let orderId = serverOrderId;
        const isRetry = Boolean(orderId);

        if (!orderId) {
          setPlacingOrderMessage("Creating your order...");
          orderId = await createServerOrder(
            paymentMethod === "bank" ? "BankTransfer" : "EFT"
          );
          setServerOrderId(orderId);
        }

        // BANK TRANSFER: upload proof of payment, then go to success page.
        if (paymentMethod === "bank") {
          if (!proofFile) {
            throw new Error(
              "Please upload your proof of payment before placing your order."
            );
          }

          setPlacingOrderMessage(
            isRetry
              ? "Retrying proof of payment upload..."
              : "Uploading your proof of payment..."
          );
          await uploadProofOfPayment(orderId, proofFile, paymentReference);

          saveOrder({ ...order, id: orderId });
          clearCart();
          router.push(
            `/checkout/success?order=${encodeURIComponent(orderId)}`
          );
          return;
        }

        // INSTANT EFT: request a payment redirect.
        setPlacingOrderMessage(
          isRetry
            ? "Retrying your secure EFT payment..."
            : "Preparing your secure EFT payment..."
        );
        const paymentResponse = await fetch(
          `${API_URL}/api/orders/${encodeURIComponent(orderId)}/payment`,
          {
            method: "POST",
            credentials: "include",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ paymentMethod: "EFT" }),
          }
        );
        const paymentResult: unknown = await paymentResponse
          .json()
          .catch(() => null);

        if (!paymentResponse.ok) {
          throw new Error(
            getResponseError(
              paymentResult,
              "Your order was created, but we couldn't start the EFT payment."
            )
          );
        }

        const redirectUrl = isRecord(paymentResult)
          ? paymentResult.redirectUrl ?? paymentResult.redirecturl
          : null;
        if (typeof redirectUrl !== "string" || redirectUrl.trim() === "") {
          throw new Error(
            "The server didn't return an EFT payment redirect URL."
          );
        }

        const destination = new URL(redirectUrl);
        if (
          destination.protocol !== "http:" &&
          destination.protocol !== "https:"
        ) {
          throw new Error("The server returned an invalid EFT payment URL.");
        }

        saveOrder({ ...order, id: orderId });
        clearCart();
        window.location.assign(destination.toString());
      } catch (error) {
        setOrderError(
          error instanceof Error
            ? error.message
            : "We couldn't place your order. Please try again."
        );
        setIsPlacingOrder(false);
        setPlacingOrderMessage("");
      }
      return;
    }

    window.setTimeout(() => {
      saveOrder(order);
      clearCart();
      router.push(`/checkout/success?order=${order.id}`);
    }, 1200);
  };

  // Wait for authentication before rendering checkout.
  if (authLoading || !user || items.length === 0) {
    return (
      <main className="flex min-h-[70vh] items-center justify-center px-4">
        <div className="flex flex-col items-center gap-3 text-center">
          <Loader2 className="h-8 w-8 animate-spin text-gray-500" />
          <p className="text-sm text-gray-500">
            Preparing your checkout...
          </p>
        </div>
      </main>
    );
  }

  const steps = [
    { n: 1, label: "Shipping" },
    { n: 2, label: "Payment" },
    { n: 3, label: "Review" },
  ];

  const usesServerOrder =
    paymentMethod === "bank" || paymentMethod === "eft";

  return (
    <main className="min-h-screen bg-white">
      <div className="mx-auto w-full max-w-7xl px-3 pb-16 pt-10 sm:px-6 sm:pt-10 lg:px-8 lg:pb-24">

        {/* Back navigation */}
        <Link
          href="/cart"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-semibold text-gray-500 transition-colors hover:text-black sm:mb-8"
        >
          <ChevronLeft size={17} />
          Back to Cart
        </Link>

        {/* Page heading */}
        <div className="mb-7 sm:mb-10">
          <h1 className="font-display text-2xl font-medium tracking-tight sm:text-3xl">
            Checkout
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Complete your details to place your order.
          </p>
        </div>

        {/* Responsive step indicator */}
        <div className="mb-8 flex w-full items-center justify-between sm:mb-10 sm:justify-start sm:gap-4">
          {steps.map((s, i) => (
            <div
              key={s.n}
              className="flex min-w-0 flex-1 items-center gap-2 sm:flex-none sm:gap-3"
            >
              <div className="flex shrink-0 items-center gap-2">
                <div
                  className={`flex h-8 w-8 items-center justify-center rounded-full text-xs font-medium transition-colors sm:h-9 sm:w-9 sm:text-sm ${
                    step >= s.n
                      ? "bg-black text-white"
                      : "bg-gray-100 text-gray-400"
                  }`}
                >
                  {step > s.n ? (
                    <CheckCircle2 size={17} />
                  ) : (
                    s.n
                  )}
                </div>

                <span
                  className={`hidden text-sm font-semibold sm:block ${
                    step >= s.n
                      ? "text-black"
                      : "text-gray-400"
                  }`}
                >
                  {s.label}
                </span>
              </div>

              {i < steps.length - 1 && (
                <div className="mx-1 h-px min-w-3 flex-1 bg-gray-200 sm:mx-3 sm:w-12 sm:flex-none md:w-20" />
              )}
            </div>
          ))}
        </div>

        {/* Main checkout layout */}
        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-3 lg:gap-10">

          {/* Checkout form */}
          <div className="min-w-0 lg:col-span-2">

            {/* STEP 1: SHIPPING */}
            {step === 1 && (
              <form
                onSubmit={handleShippingSubmit}
                className="space-y-6 animate-fadeIn"
              >
                <div className="mb-6">
                  <h2 className="text-xl font-medium sm:text-2xl">
                    Shipping Information
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Where should we deliver your order?
                  </p>
                </div>

                {/* Account details */}
                <div className="rounded-none border border-gray-200 bg-gray-50/70 p-4 sm:p-5">
                  <div className="mb-4 flex items-center gap-2">
                    <Lock size={15} className="text-gray-500" />
                    <h3 className="text-sm font-medium">
                      Account Information
                    </h3>
                    <span className="ml-auto rounded-none bg-gray-200 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-gray-600">
                      Verified profile
                    </span>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Email Address">
                      <input
                        type="email"
                        value={email}
                        readOnly
                        className={inputClass}
                        aria-readonly="true"
                      />
                    </Field>

                    <Field label="Full Name">
                      <input
                        type="text"
                        value={address.fullName}
                        readOnly
                        className={inputClass}
                        aria-readonly="true"
                      />
                    </Field>
                  </div>

                  <p className="mt-3 text-xs leading-relaxed text-gray-400">
                    These details come from your account and cannot be
                    changed during checkout.
                  </p>
                </div>

                {/* Delivery information */}
                <div className="space-y-5">
                  <div>
                    <h3 className="text-base font-medium">
                      Delivery Address
                    </h3>
                    <p className="mt-1 text-xs text-gray-500">
                      Enter the address where you would like to receive
                      your order.
                    </p>
                  </div>

                  <Field label="Phone Number">
                    <input
                      type="tel"
                      required
                      autoComplete="tel"
                      value={address.phone}
                      onChange={(e) =>
                        updateAddress("phone", e.target.value)
                      }
                      className={inputClass}
                      placeholder="082 000 0000"
                    />
                  </Field>

                  <Field label="Street Address">
                    <input
                      type="text"
                      required
                      autoComplete="street-address"
                      value={address.line1}
                      onChange={(e) =>
                        updateAddress("line1", e.target.value)
                      }
                      className={inputClass}
                      placeholder="12 Main Street"
                    />
                  </Field>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="City">
                      <input
                        type="text"
                        required
                        autoComplete="address-level2"
                        value={address.city}
                        onChange={(e) =>
                          updateAddress("city", e.target.value)
                        }
                        className={inputClass}
                        placeholder="Lydenburg"
                      />
                    </Field>

                    <Field label="Province">
                      <select
                        value={address.province}
                        onChange={(e) =>
                          updateAddress("province", e.target.value)
                        }
                        className={inputClass}
                        required
                      >
                        {PROVINCES.map((province) => (
                          <option key={province} value={province}>
                            {province}
                          </option>
                        ))}
                      </select>
                    </Field>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Field label="Postal Code">
                      <input
                        type="text"
                        required
                        autoComplete="postal-code"
                        value={address.postalCode}
                        onChange={(e) =>
                          updateAddress("postalCode", e.target.value)
                        }
                        className={inputClass}
                        placeholder="1120"
                      />
                    </Field>

                    <Field label="Country">
                      <input
                        type="text"
                        value={address.country}
                        readOnly
                        className={inputClass}
                      />
                    </Field>
                  </div>
                </div>

                <button
                  type="submit"
                  className={`${buttonClass} w-full rounded-none bg-black text-white hover:bg-gray-800`}
                >
                  Continue to Payment
                </button>
              </form>
            )}

            {/* STEP 2: PAYMENT */}
            {step === 2 && (
              <form
                onSubmit={handlePaymentSubmit}
                className="space-y-6 animate-fadeIn"
                noValidate
              >
                <div>
                  <h2 className="text-xl font-medium sm:text-2xl">
                    Payment Method
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Choose how you would like to pay.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {[
                    { id: "bank", label: "Bank Transfer", icon: Landmark },
                    { id: "eft", label: "Instant EFT", icon: Wallet },
                    { id: "cod", label: "Cash on Collection", icon: Banknote },
                  ].map(({ id, label, icon: Icon }) => (
                    <button
                      type="button"
                      key={id}
                      disabled={isPlacingOrder}
                      onClick={() => {
                        if (id !== paymentMethod) {
                          setServerOrderId(null);
                          setOrderError(null);
                        }
                        setPaymentMethod(id as PaymentMethod);
                      }}
                      aria-pressed={paymentMethod === id}
                      className={`flex min-h-20 items-center gap-4 rounded-none border p-4 text-left transition-all sm:min-h-32 sm:flex-col sm:justify-center sm:gap-3 sm:text-center ${
                        paymentMethod === id
                          ? "border-black bg-black text-white"
                          : "border-gray-200 bg-white hover:border-gray-400"
                      }`}
                    >
                      <Icon size={22} className="shrink-0" />
                      <span className="text-sm font-medium">{label}</span>
                      {paymentMethod === id && (
                        <CheckCircle2
                          size={17}
                          className="ml-auto shrink-0 sm:ml-0"
                        />
                      )}
                    </button>
                  ))}
                </div>

                {paymentMethod === "bank" && (
                  <div className="space-y-5">
                    <BankTransferDetails
                      amount={total}
                      reference={paymentReference}
                    />
                    <ProofOfPaymentUpload
                      file={proofFile}
                      error={proofError}
                      disabled={isPlacingOrder}
                      onSelect={handleProofSelect}
                      onRemove={handleProofRemove}
                    />
                  </div>
                )}

                {paymentMethod === "eft" && (
                  <div className="rounded-none border border-gray-200 bg-gray-50 p-5 text-sm leading-relaxed text-gray-600 sm:p-6">
                    <h3 className="font-medium text-gray-900">
                      Secure Instant EFT
                    </h3>
                    <p className="mt-2">
                      When you place your order, we&apos;ll create it securely
                      and request a payment link from our server. You&apos;ll
                      then be redirected to complete payment with your bank.
                    </p>
                  </div>
                )}

                {paymentMethod === "cod" && (
                  <div className="rounded-none border border-gray-200 bg-gray-50 p-5 text-sm leading-relaxed text-gray-600 sm:p-6">
                    Pay in cash when your order is delivered or
                    collected. A valid ID may be required at handover.
                  </div>
                )}

                <div className="flex flex-col-reverse gap-3 sm:flex-row">
                  <button
                    type="button"
                    onClick={() => nextStep(1)}
                    className={`${buttonClass} w-full border border-gray-200 hover:border-black sm:w-1/3`}
                  >
                    Back
                  </button>

                  <button
                    type="submit"
                    className={`${buttonClass} w-full bg-black text-white hover:bg-gray-800 sm:flex-1`}
                  >
                    Review Order
                  </button>
                </div>
              </form>
            )}

            {/* STEP 3: REVIEW */}
            {step === 3 && (
              <div className="space-y-5 animate-fadeIn">
                <div>
                  <h2 className="text-xl font-medium sm:text-2xl">
                    Review &amp; Place Order
                  </h2>
                  <p className="mt-1 text-sm text-gray-500">
                    Check your details before confirming.
                  </p>
                </div>

                {/* Shipping review */}
                <ReviewCard
                  title="Shipping Information"
                  onEdit={() => nextStep(1)}
                  disabled={isPlacingOrder}
                >
                  <p className="break-words text-sm leading-7 text-gray-600">
                    {address.fullName}
                    <br />
                    {address.line1}
                    <br />
                    {address.city}, {address.province}
                    <br />
                    {address.postalCode}, {address.country}
                    <br />
                    {address.phone}
                    <br />
                    {email}
                  </p>
                </ReviewCard>

                {/* Payment review */}
                <ReviewCard
                  title="Payment Method"
                  onEdit={() => nextStep(2)}
                  disabled={isPlacingOrder}
                >
                  {paymentMethod === "bank" ? (
                    <div className="space-y-2 text-sm text-gray-600">
                      <p>
                        Bank Transfer to{" "}
                        <span className="font-semibold text-gray-900">
                          {BANK_DETAILS.bankName}
                        </span>
                      </p>
                      <p>
                        Reference:{" "}
                        <span className="font-mono font-semibold tracking-wide text-gray-900">
                          {paymentReference}
                        </span>
                      </p>
                      {proofFile ? (
                        <p className="flex min-w-0 items-center gap-1.5 text-green-700">
                          <CheckCircle2 size={14} className="shrink-0" />
                          <span className="truncate">
                            Proof of payment: {proofFile.name}
                          </span>
                        </p>
                      ) : (
                        <p className="flex items-center gap-1.5 text-red-600">
                          <AlertCircle size={14} className="shrink-0" />
                          Proof of payment missing
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-600">
                      {paymentMethod === "eft"
                        ? "Instant EFT"
                        : "Cash on Collection"}
                    </p>
                  )}
                </ReviewCard>

                {/* Products */}
                <div className="overflow-hidden rounded-none border border-gray-200">
                  <div className="border-b border-gray-100 p-4 sm:p-5">
                    <h3 className="font-medium">Your Items</h3>
                  </div>

                  <div className="divide-y divide-gray-100">
                    {items.map(({ product, quantity }) => (
                      <div
                        key={product.id}
                        className="flex min-w-0 items-center gap-3 p-3 sm:gap-4 sm:p-4"
                      >
                        <ProductVisual
                          product={product}
                          className="h-14 w-14 shrink-0 rounded-none sm:h-16 sm:w-16"
                          iconSize={20}
                        />

                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-semibold">
                            {product.name}
                          </p>
                          <p className="mt-1 text-xs text-gray-400">
                            Quantity: {quantity}
                          </p>
                        </div>

                        <span className="shrink-0 text-sm font-medium">
                          {formatPrice(product.price * quantity)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {usesServerOrder && isPlacingOrder && (
                  <div
                    className="flex items-center gap-3 rounded-none border border-blue-100 bg-blue-50 p-4 text-sm text-blue-900"
                    role="status"
                    aria-live="polite"
                  >
                    <Loader2 size={18} className="shrink-0 animate-spin" />
                    <span>{placingOrderMessage}</span>
                  </div>
                )}

                {usesServerOrder && orderError && (
                  <div
                    className="flex items-start gap-2 rounded-none border border-red-200 bg-red-50 p-4 text-sm text-red-700"
                    role="alert"
                  >
                    <AlertCircle size={18} className="mt-0.5 shrink-0" />
                    <span>{orderError}</span>
                  </div>
                )}

                <button
                  onClick={handlePlaceOrder}
                  disabled={
                    isPlacingOrder ||
                    (paymentMethod === "bank" && !proofFile)
                  }
                  className={`${buttonClass} w-full gap-2 rounded-none bg-black text-white hover:bg-gray-800`}
                >
                  {isPlacingOrder ? (
                    <>
                      <Loader2 size={17} className="animate-spin" />
                      {placingOrderMessage || "Placing Order..."}
                    </>
                  ) : (
                    `Place Order — ${formatPrice(total)}`
                  )}
                </button>

                <p className="flex flex-wrap items-center justify-center gap-1.5 text-center text-xs leading-relaxed text-gray-400">
                  <ShieldCheck size={14} className="shrink-0" />
                  By placing your order you agree to our
                  <Link
                    href="/policies/terms-of-service"
                    className="font-semibold underline underline-offset-2"
                  >
                    Terms of Service
                  </Link>.
                </p>
              </div>
            )}
          </div>

          {/* ORDER SUMMARY */}
          <aside className="min-w-0 lg:col-span-1">
            <div className="overflow-hidden rounded-none border border-gray-200 bg-white lg:sticky lg:top-28">
              <div className="border-b border-gray-100 p-4 sm:p-6">
                <h2 className="text-lg font-medium">Order Summary</h2>
                <p className="mt-1 text-xs text-gray-500">
                  {items.length} {items.length === 1 ? "product" : "products"} in your cart
                </p>
              </div>

              <div className="max-h-72 divide-y divide-gray-100 overflow-y-auto px-4 sm:px-6">
                {items.map(({ product, quantity }) => (
                  <div
                    key={product.id}
                    className="flex min-w-0 items-center gap-3 py-4"
                  >
                    <ProductVisual
                      product={product}
                      className="h-12 w-12 shrink-0 rounded-none"
                      iconSize={16}
                    />

                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold">
                        {product.name}
                      </p>
                      <p className="mt-1 text-[11px] text-gray-400">
                        Qty {quantity}
                      </p>
                    </div>

                    <span className="shrink-0 text-xs font-medium">
                      {formatPrice(product.price * quantity)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-3 border-t border-gray-200 p-4 sm:p-6">
                <SummaryRow
                  label="Subtotal"
                  value={formatPrice(subtotal)}
                />

                <SummaryRow
                  label="Shipping"
                  value={
                    shipping === 0
                      ? "Free"
                      : formatPrice(shipping)
                  }
                />

                <div className="flex items-center justify-between border-t border-gray-200 pt-4">
                  <span className="font-medium">Total</span>
                  <span className="text-xl font-semibold sm:text-2xl">
                    {formatPrice(total)}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2 border-t border-gray-100 bg-gray-50 px-4 py-3 sm:px-6">
                <Lock size={13} className="shrink-0 text-gray-400" />
                <p className="text-[11px] text-gray-500">
                  Secure checkout experience
                </p>
              </div>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}

/* -------------------------------------------------------------------------- */
/*                               Bank Transfer                                */
/* -------------------------------------------------------------------------- */

function BankTransferDetails({
  amount,
  reference,
}: {
  amount: number;
  reference: string;
}) {
  const instructions = [
    "Transfer the exact amount shown to the account below.",
    "Use your payment reference so we can match your payment.",
    "Upload your proof of payment below to complete your order.",
  ];

  return (
    <div className="overflow-hidden rounded-none border border-gray-200">
      {/* Header */}
      <div className="flex flex-col gap-4 bg-black p-5 text-white sm:flex-row sm:items-center sm:justify-between sm:p-6">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-none bg-white/10">
            <Landmark size={20} />
          </div>
          <div className="min-w-0">
            <p className="text-[11px] font-medium uppercase tracking-widest text-white/60">
              Bank Transfer
            </p>
            <h3 className="truncate text-base font-medium sm:text-lg">
              {BANK_DETAILS.bankName}
            </h3>
          </div>
        </div>

        <div className="flex items-end justify-between gap-3 border-t border-white/10 pt-4 sm:block sm:border-0 sm:pt-0 sm:text-right">
          <p className="text-[11px] font-medium uppercase tracking-widest text-white/60">
            Amount to pay
          </p>
          <p className="text-2xl font-semibold leading-tight sm:text-3xl">
            {formatPrice(amount)}
          </p>
        </div>
      </div>

      {/* Details */}
      <div className="space-y-5 bg-gray-50/70 p-4 sm:p-6">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <CopyableDetail
            label="Account holder"
            value={BANK_DETAILS.accountHolder}
          />
          <CopyableDetail
            label="Bank"
            value={BANK_DETAILS.bankName}
            copyable={false}
          />
          <CopyableDetail
            label="Account number"
            value={BANK_DETAILS.accountNumber}
            mono
          />
          <CopyableDetail
            label="Account type"
            value={BANK_DETAILS.accountType}
            copyable={false}
          />
          {BANK_DETAILS.branchCode && (
            <CopyableDetail
              label="Branch code"
              value={BANK_DETAILS.branchCode}
              mono
            />
          )}
          <CopyableDetail
            label="Amount"
            value={formatPrice(amount)}
            copyValue={amount.toFixed(2)}
          />
          <CopyableDetail
            label="Payment reference"
            value={reference || "—"}
            mono
            highlight
            className="sm:col-span-2"
          />
        </div>

        {/* How it works */}
        <ol className="grid grid-cols-1 gap-3 md:grid-cols-3">
          {instructions.map((text, index) => (
            <li
              key={text}
              className="flex items-start gap-3 rounded-none border border-gray-100 bg-white p-3 text-xs leading-relaxed text-gray-600"
            >
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-black text-[11px] font-medium text-white">
                {index + 1}
              </span>
              <span className="pt-0.5">{text}</span>
            </li>
          ))}
        </ol>

        <p className="flex items-start gap-2 text-xs leading-relaxed text-gray-500">
          <Info size={14} className="mt-0.5 shrink-0" />
          Your order is processed once the payment reflects in our
          account. Transfers from other banks can take 1–2 business days
          unless sent as an immediate payment.
        </p>
      </div>
    </div>
  );
}

function CopyableDetail({
  label,
  value,
  copyValue,
  copyable = true,
  mono = false,
  highlight = false,
  className = "",
}: {
  label: string;
  value: string;
  copyValue?: string;
  copyable?: boolean;
  mono?: boolean;
  highlight?: boolean;
  className?: string;
}) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timer);
  }, [copied]);

  const textToCopy = copyValue ?? value;
  const canCopy = copyable && textToCopy.trim() !== "" && textToCopy !== "—";

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(textToCopy);
      setCopied(true);
    } catch {
      // Clipboard unavailable — the value remains selectable.
    }
  };

  return (
    <div
      className={`flex min-w-0 items-center justify-between gap-3 rounded-none border bg-white px-4 py-3 ${
        highlight ? "border-black ring-2 ring-black/5" : "border-gray-200"
      } ${className}`}
    >
      <div className="min-w-0">
        <p className="text-[11px] font-medium uppercase tracking-wide text-gray-400">
          {label}
        </p>
        <p
          className={`mt-0.5 break-words font-medium text-gray-900 ${
            highlight ? "text-base sm:text-lg" : "text-sm"
          } ${mono ? "font-mono tracking-wider" : ""}`}
        >
          {value}
        </p>
        {highlight && (
          <p className="mt-1 text-[11px] text-gray-500">
            Use this exact reference when you make the transfer.
          </p>
        )}
      </div>

      {canCopy && (
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? `${label} copied` : `Copy ${label.toLowerCase()}`}
          className={`flex h-9 shrink-0 items-center gap-1.5 rounded-none border px-2.5 text-xs font-medium transition-colors sm:px-3 ${
            copied
              ? "border-green-200 bg-green-50 text-green-700"
              : "border-gray-200 text-gray-600 hover:border-black hover:text-black"
          }`}
        >
          {copied ? <Check size={14} /> : <Copy size={14} />}
          <span className="hidden sm:inline">
            {copied ? "Copied" : "Copy"}
          </span>
        </button>
      )}
    </div>
  );
}

function ProofOfPaymentUpload({
  file,
  error,
  disabled,
  onSelect,
  onRemove,
}: {
  file: File | null;
  error: string | null;
  disabled: boolean;
  onSelect: (file: File) => void;
  onRemove: () => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!file || !file.type.startsWith("image/")) {
      setPreviewUrl(null);
      return;
    }
    const url = URL.createObjectURL(file);
    setPreviewUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [file]);

  const handleFiles = (files: FileList | null) => {
    const selected = files?.[0];
    if (selected) onSelect(selected);
  };

  return (
    <div
      id="proof-of-payment-section"
      className="space-y-4 rounded-none border border-gray-200 p-4 sm:p-6"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="font-medium">Proof of Payment</h3>
          <p className="mt-1 text-xs leading-relaxed text-gray-500">
            Once you&apos;ve made the transfer, upload the confirmation
            from your banking app.
          </p>
        </div>
        <span className="shrink-0 rounded-none bg-gray-100 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-gray-600">
          Required
        </span>
      </div>

      <input
        ref={inputRef}
        id="proof-of-payment"
        type="file"
        accept={PROOF_ACCEPT_ATTR}
        disabled={disabled}
        className="peer sr-only"
        aria-describedby="proof-of-payment-hint"
        aria-invalid={Boolean(error)}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {file ? (
        <div className="flex min-w-0 items-center gap-3 rounded-none border border-green-200 bg-green-50/50 p-3 sm:gap-4 sm:p-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-none border border-gray-200 bg-white sm:h-14 sm:w-14">
            {previewUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={previewUrl}
                alt="Proof of payment preview"
                className="h-full w-full object-cover"
              />
            ) : (
              <FileText size={22} className="text-gray-500" />
            )}
          </div>

          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-gray-900">
              {file.name}
            </p>
            <p className="mt-1 flex items-center gap-1 text-xs text-green-700">
              <CheckCircle2 size={13} className="shrink-0" />
              <span className="truncate">
                Ready · {formatFileSize(file.size)}
              </span>
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              disabled={disabled}
              className="flex h-9 items-center rounded-none border border-gray-200 bg-white px-3 text-xs font-medium text-gray-700 transition-colors hover:border-black hover:text-black disabled:cursor-not-allowed disabled:opacity-60"
            >
              Replace
            </button>
            <button
              type="button"
              onClick={onRemove}
              disabled={disabled}
              aria-label="Remove proof of payment"
              className="flex h-9 w-9 items-center justify-center rounded-none border border-gray-200 bg-white text-gray-500 transition-colors hover:border-red-300 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      ) : (
        <label
          htmlFor="proof-of-payment"
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled) setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            if (!disabled) handleFiles(e.dataTransfer.files);
          }}
          className={`flex cursor-pointer flex-col items-center justify-center gap-3 rounded-none border border-dashed px-4 py-8 text-center transition-all peer-focus-visible:border-black peer-focus-visible:ring-2 peer-focus-visible:ring-black/10 sm:py-10 ${
            isDragging
              ? "border-black bg-gray-50"
              : error
                ? "border-red-300 bg-red-50/40"
                : "border-gray-200 hover:border-gray-400 hover:bg-gray-50"
          } ${disabled ? "pointer-events-none opacity-60" : ""}`}
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-black text-white">
            <Upload size={20} />
          </span>
          <span className="text-sm text-gray-700">
            <span className="font-medium text-black">Tap to upload</span>
            <span className="hidden sm:inline"> or drag and drop</span>
          </span>
          <span className="text-xs text-gray-400">
            PDF, JPG, PNG or WEBP · max {formatFileSize(PROOF_MAX_BYTES)}
          </span>
        </label>
      )}

      {error && (
        <p
          className="flex items-start gap-2 text-xs font-semibold text-red-600"
          role="alert"
        >
          <AlertCircle size={14} className="mt-0.5 shrink-0" />
          {error}
        </p>
      )}

      <p
        id="proof-of-payment-hint"
        className="flex items-start gap-2 text-xs leading-relaxed text-gray-400"
      >
        <Lock size={13} className="mt-0.5 shrink-0" />
        Make sure the amount, date and your payment reference are clearly
        visible.
      </p>
    </div>
  );
}

async function uploadProofOfPayment(
  orderId: string,
  file: File,
  paymentReference: string
) {
  const formData = new FormData();
  formData.append("file", file);
  formData.append("paymentReference", paymentReference);

  const response = await fetch(
    `${API_URL}/api/orders/${encodeURIComponent(orderId)}/proof-of-payment`,
    {
      method: "POST",
      credentials: "include",
      body: formData, // Browser sets the multipart boundary automatically.
    }
  );

  if (!response.ok) {
    const result: unknown = await response.json().catch(() => null);
    throw new Error(
      getResponseError(
        result,
        "Your order was created, but we couldn't upload your proof of payment. Please try again."
      )
    );
  }
}

function validateProofFile(file: File): string | null {
  const extension = file.name.split(".").pop()?.toLowerCase() ?? "";
  const typeAllowed =
    PROOF_ACCEPTED_TYPES.includes(file.type) ||
    PROOF_ACCEPTED_EXTENSIONS.includes(extension);

  if (!typeAllowed) {
    return "Please upload a PDF, JPG, PNG or WEBP file.";
  }
  if (file.size === 0) {
    return "That file appears to be empty. Please choose another one.";
  }
  if (file.size > PROOF_MAX_BYTES) {
    return `That file is too large. The maximum size is ${formatFileSize(
      PROOF_MAX_BYTES
    )}.`;
  }
  return null;
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(bytes % (1024 * 1024) === 0 ? 0 : 1)} MB`;
}

/* -------------------------------------------------------------------------- */
/*                                  Helpers                                   */
/* -------------------------------------------------------------------------- */

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function getResponseError(value: unknown, fallback: string): string {
  if (!isRecord(value)) return fallback;
  if (typeof value.error === "string") return value.error;
  if (typeof value.title === "string") return value.title;
  if (typeof value.message === "string") return value.message;
  return fallback;
}

function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block min-w-0">
      <span className="mb-2 block text-xs font-medium text-gray-600">
        {label}
      </span>
      {children}
    </label>
  );
}

function SummaryRow({
  label,
  value,
}: {
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="text-gray-500">{label}</span>
      <span className="text-right font-semibold text-gray-900">
        {value}
      </span>
    </div>
  );
}

function ReviewCard({
  title,
  onEdit,
  disabled = false,
  children,
}: {
  title: string;
  onEdit: () => void;
  disabled?: boolean;
  children: React.ReactNode;
}) {
  return (
    <div className="rounded-none border border-gray-200 p-4 sm:p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-sm font-medium">{title}</h3>
        <button
          type="button"
          onClick={onEdit}
          disabled={disabled}
          className="shrink-0 text-xs font-medium underline underline-offset-2 hover:text-gray-500"
        >
          Edit
        </button>
      </div>
      {children}
    </div>
  );
}