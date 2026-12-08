import { OrderStatus } from "./types";

export const KERALA_DISTRICTS = [
  "Thiruvananthapuram",
  "Kollam",
  "Pathanamthitta",
  "Alappuzha",
  "Kottayam",
  "Idukki",
  "Ernakulam",
  "Thrissur",
  "Palakkad",
  "Malappuram",
  "Kozhikode",
  "Wayanad",
  "Kannur",
  "Kasaragod",
] as const;

export const ORDER_STATUS_FLOW: OrderStatus[] = [
  "PENDING WHATSAPP CONFIRMATION",
  "ORDER CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "OUT FOR DELIVERY",
  "DELIVERED",
];

export const ALL_ORDER_STATUSES: OrderStatus[] = [
  "PENDING WHATSAPP CONFIRMATION",
  "ORDER CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "OUT FOR DELIVERY",
  "DELIVERED",
  "CANCELLATION REQUESTED",
  "CANCELLED",
  "REJECTED",
];

export function formatINR(amount: number | string | null | undefined): string {
  const num = Number(amount ?? 0);
  return `₹${num.toLocaleString("en-IN", {
    maximumFractionDigits: 0,
  })}`;
}

export function getDiscountPercentage(
  originalPrice: number,
  discountedPrice: number
): number {
  if (!originalPrice || originalPrice <= discountedPrice) return 0;
  return Math.round(((originalPrice - discountedPrice) / originalPrice) * 100);
}

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function sanitizePhone(phone: string): string {
  return phone.replace(/[^\d]/g, "");
}

export function buildWhatsAppUrl(
  businessNumber: string,
  message: string
): string {
  const clean = sanitizePhone(businessNumber);
  const formatted = clean.length === 10 ? `91${clean}` : clean;
  return `https://wa.me/${formatted}?text=${encodeURIComponent(message)}`;
}
