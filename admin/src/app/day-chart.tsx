import type { Dashboard } from "@/lib/api";
import { formatInr } from "@/lib/format";

type Day = Dashboard["last14Days"][number];

const SERIES = [
  { key: "booked", label: "Booked", color: "bg-accent" },
  { key: "completed", label: "Completed", color: "bg-chart-2" },
] as const;

function dayLabel(date: string, options: Intl.DateTimeFormatOptions) {
  return new Date(`${date}T00:00:00`).toLocaleDateString("en-IN", options);
}

/** A round axis top whose half is a whole number: 4, 10, 20, 40, 100, … */
function axisTop(max: number) {
  if (max <= 4) return 4;
  const p = 10 ** Math.floor(Math.log10(max));
  return [1, 2, 4, 10].map((m) => m * p).find((v) => v >= max)!;
}

/** Bookings per day as paired columns. Hidden from screen readers: the table below it has every value. */
export function DayChart({ days }: { days: Day[] }) {
  const top = axisTop(Math.max(...days.map((d) => Math.max(d.booked, d.completed))));
  return (
    <div aria-hidden="true">
      <div className="mb-4 flex gap-4 text-xs text-ink-muted">
        {SERIES.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className={`size-2.5 rounded-sm ${s.color}`} />
            {s.label}
          </span>
        ))}
      </div>
      <div className="relative h-48 pl-8">
        {[top, top / 2, 0].map((tick) => (
          <div key={tick} className="absolute inset-x-0 flex h-0 items-center gap-2" style={{ bottom: `${(tick / top) * 100}%` }}>
            <span className="w-6 text-right text-xs text-ink-subtle tabular-nums">{tick}</span>
            <span className="h-px flex-1 bg-line" />
          </div>
        ))}
        <div className="relative flex h-full">
          {days.map((d, i) => (
            <div key={d.date} className="group relative flex flex-1 items-end justify-center gap-0.5 rounded-t hover:bg-surface-muted/60">
              {SERIES.map((s) => (
                <span key={s.key} className={`w-[30%] max-w-3 rounded-t ${s.color}`} style={{ height: `${(d[s.key] / top) * 100}%` }} />
              ))}
              <div
                className={`pointer-events-none absolute top-0 z-10 hidden w-36 rounded-lg border border-line bg-surface p-2.5 text-xs shadow-lg shadow-black/10 group-hover:block ${i < days.length / 2 ? "left-full" : "right-full"}`}>
                <p className="mb-1 font-medium">{dayLabel(d.date, { weekday: "short", day: "numeric", month: "short" })}</p>
                {[
                  ["Booked", d.booked],
                  ["Completed", d.completed],
                  ["Collected", formatInr(d.collected)],
                ].map(([label, value]) => (
                  <p key={label} className="flex justify-between text-ink-muted">
                    {label} <span className="text-ink tabular-nums">{value}</span>
                  </p>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-2 flex pl-8 text-center text-xs text-ink-subtle tabular-nums">
        {days.map((d, i) => (
          <span key={d.date} className={`flex-1 ${i % 2 ? "" : "max-sm:invisible"}`}>
            {dayLabel(d.date, { day: "numeric" })}
          </span>
        ))}
      </div>
    </div>
  );
}

export function DayTable({ days }: { days: Day[] }) {
  return (
    <details className="mt-5 border-t border-line-subtle pt-4 text-sm">
      <summary className="w-fit cursor-pointer rounded font-medium text-ink-muted hover:text-ink">View as table</summary>
      <div className="mt-3 overflow-x-auto">
        <table className="w-full text-left">
          <thead className="text-xs text-ink-subtle">
            <tr>
              <th className="py-2 pr-4 font-medium">Day</th>
              <th className="py-2 pr-4 text-right font-medium">Booked</th>
              <th className="py-2 pr-4 text-right font-medium">Completed</th>
              <th className="py-2 text-right font-medium">Collected</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-line-subtle">
            {days.toReversed().map((d) => (
              <tr key={d.date}>
                <td className="py-2 pr-4 whitespace-nowrap">
                  {dayLabel(d.date, { weekday: "short", day: "numeric", month: "short" })}
                </td>
                <td className="py-2 pr-4 text-right tabular-nums">{d.booked}</td>
                <td className="py-2 pr-4 text-right tabular-nums">{d.completed}</td>
                <td className="py-2 text-right tabular-nums">{formatInr(d.collected)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </details>
  );
}
