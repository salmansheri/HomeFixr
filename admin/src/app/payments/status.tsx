import type { LedgerType, PaymentMethod, PaymentStatus } from "@/lib/api";

import { Badge, type Tone } from "../ui";

export const PAYMENT_FILTERS: { value: string; label: string; statuses: PaymentStatus[] }[] = [
  { value: "all", label: "All", statuses: [] },
  { value: "paid", label: "Paid", statuses: ["PAID"] },
  { value: "due", label: "Awaiting payment", statuses: ["DUE"] },
  { value: "refunded", label: "Refunded", statuses: ["PARTIALLY_REFUNDED", "REFUNDED"] },
];

const LABEL: Record<PaymentStatus, string> = {
  DUE: "Awaiting payment",
  PAID: "Paid",
  PARTIALLY_REFUNDED: "Part refunded",
  REFUNDED: "Refunded",
};

const STYLE: Record<PaymentStatus, Tone> = {
  DUE: "warning",
  PAID: "success",
  PARTIALLY_REFUNDED: "neutral",
  REFUNDED: "neutral",
};

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <Badge tone={STYLE[status]}>{LABEL[status]}</Badge>
  );
}

export function methodLabel(method: PaymentMethod) {
  return method === "CASH" ? "Cash" : "Online";
}

export const LEDGER_LABEL: Record<LedgerType, string> = {
  EARNING: "Online payment",
  COMMISSION: "Commission on cash job",
  REFUND: "Refund (worker’s share)",
  PAYOUT: "Payout to worker",
  SETTLEMENT: "Settlement from worker",
};
