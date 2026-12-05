// lib/ordersApi.ts
// One place for talking to the orders API and for order-tracking logic.

export const API_URL = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5041";

/* ------------------------------ types ------------------------------ */

export type ApiOrderItem = {
  productId: string;
  productName: string;
  sku?: string;
  quantity: number;
  unitPrice: number;
};

export type ApiOrder = {
  id: string;
  orderNumber: string;
  status: string;
  items: ApiOrderItem[];
  subtotal: number;
  shipping: number;
  tax: number;
  total: number;
  paymentMethod: string;
  shippingAddress: {
    line1: string;
    city: string;
    province: string;
    postalCode: string;
    country: string;
    phone: string;
  };
  createdAt: string;
  updatedAt: string;
};

export type ApiOrderList = {
  items: ApiOrder[];
  page: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
};

export class ApiError extends Error {
  status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/* ------------------------------ requests ------------------------------ */

// Auth is cookie based: the browser sends the session cookie with every call.
// (The API's CORS policy must allow credentials from this origin.)
async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = {};
  if (init.body) headers["Content-Type"] = "application/json";

  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers,
    credentials: "include",
    cache: "no-store",
  });

  if (!response.ok) {
    let message = `Request failed (${response.status}).`;
    try {
      const body = await response.json();
      if (body?.message) message = body.message;
    } catch {
      // keep default message
    }
    throw new ApiError(response.status, message);
  }

  return (await response.json()) as T;
}

export const fetchMyOrders = (page = 1, pageSize = 10) =>
  request<ApiOrderList>(`/api/orders/my?page=${page}&pageSize=${pageSize}`);

export const fetchMyOrder = (id: string) =>
  request<ApiOrder>(`/api/orders/${encodeURIComponent(id)}`);

/** Starts (or restarts) PayFast payment and returns the URL to send the customer to. */
export async function startOrderPayment(id: string): Promise<string> {
  const { redirectUrl } = await request<{ redirectUrl: string }>(
    `/api/orders/${encodeURIComponent(id)}/payment`,
    { method: "POST", body: JSON.stringify({ paymentMethod: "EFT" }) }
  );
  return redirectUrl;
}

/* ------------------------------ tracking ------------------------------ */

export const TRACK_STEPS = [
  { label: "Order placed", hint: "We have received your order." },
  { label: "Payment confirmed", hint: "Your payment has been received." },
  { label: "Preparing", hint: "Your items are being packed." },
  { label: "Shipped", hint: "Your order is on its way." },
  { label: "Delivered", hint: "Delivered. Enjoy!" },
];

/** 0-4 = position in TRACK_STEPS, -1 = cancelled / failed. */
export function getStepIndex(status: string): number {
  const s = status.toLowerCase();
  if (s.includes("cancel") || s.includes("refund") || s.includes("fail")) return -1;
  if (s.includes("deliver") || s.includes("complete")) return 4;
  if (s.includes("ship") || s.includes("transit") || s.includes("dispatch")) return 3;
  if (s.includes("process") || s.includes("prepar") || s.includes("pack")) return 2;
  if (s.includes("confirm") || s.includes("paid")) return 1;
  return 0;
}

export const isPending = (status: string) => status.toLowerCase() === "pending";

/* ------------------------------ formatting ------------------------------ */

// The API can return UTC timestamps without a "Z"; treat them as UTC.
function toDate(iso: string): Date {
  return new Date(/([zZ]|[+-]\d{2}:?\d{2})$/.test(iso) ? iso : `${iso}Z`);
}

export const formatDate = (iso: string) =>
  toDate(iso).toLocaleDateString("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

export const itemCount = (order: ApiOrder) =>
  order.items.reduce((total, item) => total + item.quantity, 0);