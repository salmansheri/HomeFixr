export function formatPhone(e164: string): string {
  const d = e164.replace(/^\+91/, "");
  return d.length === 10 ? `+91 ${d.slice(0, 5)} ${d.slice(5)}` : e164;
}

const dateTime = new Intl.DateTimeFormat("en-IN", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Kolkata" });

export function formatDateTime(iso: string): string {
  return dateTime.format(new Date(iso));
}

const inr = new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 });

/** 199 → "₹199", 249.5 → "₹249.50" */
export function formatInr(amount: number): string {
  return inr.format(amount).replace(/\.00$/, "");
}
