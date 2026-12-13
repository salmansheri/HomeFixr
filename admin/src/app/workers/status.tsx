import type { VerificationStatus } from "@/lib/api";

export const STATUSES: { value: VerificationStatus; label: string }[] = [
  { value: "PENDING", label: "Waiting for review" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

const styles: Record<VerificationStatus, string> = {
  PENDING: "bg-warning-soft text-warning-soft-ink ring-warning-soft-line",
  APPROVED: "bg-success-soft text-success-soft-ink ring-success-soft-line",
  REJECTED: "bg-danger-soft text-danger-soft-ink ring-danger-soft-line",
};

const short: Record<VerificationStatus, string> = { PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected" };

export function StatusBadge({ status }: { status: VerificationStatus }) {
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ring-1 ring-inset ${styles[status]}`}>
      {short[status]}
    </span>
  );
}
