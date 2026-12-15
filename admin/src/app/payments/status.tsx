import type { LedgerType, PaymentMethod, PaymentStatus } from "@/lib/api";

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

const STYLE: Record<PaymentStatus, string> = {
  DUE: "bg-warning-soft text-warning-soft-ink ring-warning-soft-line",
  PAID: "bg-success-soft text-success-soft-ink ring-success-soft-line",
  PARTIALLY_REFUNDED: "bg-surface-muted text-ink ring-line-strong",
  REFUNDED: "bg-surface-muted text-ink-muted ring-line-strong",
};

export function PaymentBadge({ status }: { status: PaymentStatus }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STYLE[status]}`}>
      {LABEL[status]}
    </span>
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
