import type { ThemeColor } from '@/constants/theme';

import type { BookingStatus } from './hooks';

type StatusCopy = { label: string; tone: ThemeColor };

const STATUS: Record<BookingStatus, StatusCopy> = {
  REQUESTED: { label: 'Finding a worker', tone: 'primary' },
  ACCEPTED: { label: 'Worker assigned', tone: 'primary' },
  ON_THE_WAY: { label: 'On the way', tone: 'primary' },
  IN_PROGRESS: { label: 'Work in progress', tone: 'primary' },
  COMPLETED: { label: 'Completed', tone: 'success' },
  CANCELLED: { label: 'Cancelled', tone: 'textSecondary' },
};

export function statusLabel(status: BookingStatus): string {
  return STATUS[status].label;
}

export function statusTone(status: BookingStatus): ThemeColor {
  return STATUS[status].tone;
}

/** Worker-facing wording for the same states. */
export function jobStatusLabel(status: BookingStatus): string {
  switch (status) {
    case 'ACCEPTED':
      return 'Accepted';
    case 'ON_THE_WAY':
      return 'On your way';
    case 'IN_PROGRESS':
      return 'Working';
    default:
      return statusLabel(status);
  }
}

const dayFormat = new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
const timeFormat = new Intl.DateTimeFormat('en-IN', { hour: 'numeric', minute: '2-digit', hour12: true });

function isSameDay(a: Date, b: Date) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}

/** "Today", "Tomorrow" or "Mon, 15 Dec". */
export function dayLabel(date: Date, now = new Date()): string {
  if (isSameDay(date, now)) return 'Today';
  const tomorrow = new Date(now);
  tomorrow.setDate(now.getDate() + 1);
  if (isSameDay(date, tomorrow)) return 'Tomorrow';
  return dayFormat.format(date);
}

/** "10:00 am" */
export function timeLabel(date: Date): string {
  return timeFormat.format(date).replace(/\s?([AP]M)$/i, (_, m: string) => ` ${m.toLowerCase()}`);
}

/** "10 am – 12 pm" for a slot. */
export function slotRange(start: string, end: string): string {
  const short = (d: Date) => timeLabel(d).replace(':00', '');
  return `${short(new Date(start))} – ${short(new Date(end))}`;
}

/** When the visit happens: "As soon as possible" or "Tomorrow, 10 am – 12 pm". */
export function whenLabel(scheduledFor: string | null, slotHours = 2): string {
  if (!scheduledFor) return 'As soon as possible';
  const start = new Date(scheduledFor);
  const end = new Date(start.getTime() + slotHours * 3_600_000);
  return `${dayLabel(start)}, ${slotRange(start.toISOString(), end.toISOString())}`;
}

/** Short time-ago for list rows: "Just now", "12 min ago", "Today, 4:05 pm", "Mon, 15 Dec". */
export function createdLabel(iso: string, now = new Date()): string {
  const date = new Date(iso);
  const minutes = Math.round((now.getTime() - date.getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (isSameDay(date, now)) return `Today, ${timeLabel(date)}`;
  return dayFormat.format(date);
}

/** "0:42" */
export function countdown(msLeft: number): string {
  const total = Math.max(0, Math.ceil(msLeft / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}
