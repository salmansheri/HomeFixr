import type { Actor, BookingStatus } from "@/lib/api";

import { Badge, type Tone } from "../ui";

/** The list's filter tabs. "Open" is everything not finished. */
export const FILTERS: { value: string; label: string; statuses: BookingStatus[] }[] = [
  { value: "open", label: "Open", statuses: ["REQUESTED", "ACCEPTED", "ON_THE_WAY", "IN_PROGRESS"] },
  { value: "requested", label: "Finding a worker", statuses: ["REQUESTED"] },
  { value: "completed", label: "Completed", statuses: ["COMPLETED"] },
  { value: "cancelled", label: "Cancelled", statuses: ["CANCELLED"] },
  { value: "all", label: "All", statuses: [] },
];

const LABEL: Record<BookingStatus, string> = {
  REQUESTED: "Finding a worker",
  ACCEPTED: "Accepted",
  ON_THE_WAY: "On the way",
  IN_PROGRESS: "In progress",
  COMPLETED: "Completed",
  CANCELLED: "Cancelled",
};

const STYLE: Record<BookingStatus, Tone> = {
  REQUESTED: "warning",
  ACCEPTED: "info",
  ON_THE_WAY: "info",
  IN_PROGRESS: "info",
  COMPLETED: "success",
  CANCELLED: "danger",
};

export function bookingStatusLabel(status: BookingStatus) {
  return LABEL[status];
}

export function BookingBadge({ status }: { status: BookingStatus }) {
  return (
    <Badge tone={STYLE[status]}>{LABEL[status]}</Badge>
  );
}

export function actorLabel(actor: Actor) {
  return { CUSTOMER: "Customer", WORKER: "Worker", ADMIN: "HomeFixr admin", SYSTEM: "Dispatch" }[actor];
}

const slotTime = new Intl.DateTimeFormat("en-IN", {
  weekday: "short",
  day: "numeric",
  month: "short",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Kolkata",
});

/** "As soon as possible" or "Mon, 15 Dec, 10:00 am" (IST). */
export function whenLabel(scheduledFor: string | null) {
  return scheduledFor ? slotTime.format(new Date(scheduledFor)) : "As soon as possible";
}
