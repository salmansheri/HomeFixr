import type { KbTopic, TicketCategory, TicketSource, TicketStatus } from "@/lib/api";

export const TICKET_FILTERS: { value: string; label: string; statuses: TicketStatus[] }[] = [
  { value: "open", label: "Needs action", statuses: ["OPEN", "ASSIGNED"] },
  { value: "unassigned", label: "Unassigned", statuses: ["OPEN"] },
  { value: "resolved", label: "Resolved", statuses: ["RESOLVED"] },
  { value: "all", label: "All", statuses: [] },
];

export const CATEGORY_LABEL: Record<TicketCategory, string> = {
  COMPLAINT: "Complaint",
  DISPUTE: "Payment dispute",
  SAFETY: "Safety",
  OTHER: "Other",
};

export const SOURCE_LABEL: Record<TicketSource, string> = {
  CHATBOT: "From the assistant",
  REPORT: "Reported in the app",
  SOS: "SOS",
};

export const TOPIC_LABEL: Record<KbTopic, string> = {
  BOOKING: "Booking",
  CANCELLATION: "Cancellation",
  PAYMENT: "Payment",
  REFUND: "Refund",
  PRICING: "Pricing",
  ACCOUNT: "Account",
  SAFETY: "Safety",
  WORKER: "Workers",
};

const STATUS_LABEL: Record<TicketStatus, string> = { OPEN: "Unassigned", ASSIGNED: "Assigned", RESOLVED: "Resolved" };
const STATUS_STYLE: Record<TicketStatus, string> = {
  OPEN: "bg-warning-soft text-warning-soft-ink ring-warning-soft-line",
  ASSIGNED: "bg-surface-muted text-ink ring-line-strong",
  RESOLVED: "bg-success-soft text-success-soft-ink ring-success-soft-line",
};

export function TicketBadge({ status }: { status: TicketStatus }) {
  return (
    <span className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${STATUS_STYLE[status]}`}>
      {STATUS_LABEL[status]}
    </span>
  );
}

/** Safety and SOS tickets stand out in the inbox. */
export function CategoryText({ category, source }: { category: TicketCategory; source: TicketSource }) {
  const urgent = source === "SOS" || category === "SAFETY";
  return (
    <span className={urgent ? "font-medium text-danger" : undefined}>
      {source === "SOS" ? "SOS" : CATEGORY_LABEL[category]}
    </span>
  );
}
