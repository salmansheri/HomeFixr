import type { VerificationStatus } from "@/lib/api";

import { Badge, type Tone } from "../ui";

export const STATUSES: { value: VerificationStatus; label: string }[] = [
  { value: "PENDING", label: "Waiting for review" },
  { value: "APPROVED", label: "Approved" },
  { value: "REJECTED", label: "Rejected" },
];

const styles: Record<VerificationStatus, Tone> = {
  PENDING: "warning",
  APPROVED: "success",
  REJECTED: "danger",
};

const short: Record<VerificationStatus, string> = { PENDING: "Pending", APPROVED: "Approved", REJECTED: "Rejected" };

export function StatusBadge({ status }: { status: VerificationStatus }) {
  return (
    <Badge tone={styles[status]}>{short[status]}</Badge>
  );
}
