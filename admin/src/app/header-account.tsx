import { cookies } from "next/headers";
import Link from "next/link";

import { getMe } from "@/lib/api";
import { formatPhone } from "@/lib/format";
import { ACCESS_COOKIE } from "@/lib/session-cookies";

import { signOutAction } from "./actions";

/** Nav and account menu; renders nothing when signed out (login page). */
export async function HeaderAccount() {
  if (!(await cookies()).has(ACCESS_COOKIE)) return null;
  const me = await getMe().catch(() => null);
  if (!me) return null;
  return (
    <div className="flex flex-1 items-center justify-between gap-6">
      <nav className="flex gap-5 text-sm">
        <Link href="/" className="text-ink-muted hover:text-ink">
          Dashboard
        </Link>
        <Link href="/bookings" className="text-ink-muted hover:text-ink">
          Bookings
        </Link>
        <Link href="/payments" className="text-ink-muted hover:text-ink">
          Payments
        </Link>
        <Link href="/payouts" className="text-ink-muted hover:text-ink">
          Payouts
        </Link>
        <Link href="/support" className="text-ink-muted hover:text-ink">
          Support
        </Link>
        <Link href="/workers" className="text-ink-muted hover:text-ink">
          Workers
        </Link>
        <Link href="/catalog" className="text-ink-muted hover:text-ink">
          Catalog
        </Link>
      </nav>
      <form action={signOutAction} className="flex items-center gap-3 text-sm">
        <span className="text-ink-subtle tabular-nums">{me.fullName ?? formatPhone(me.phone)}</span>
        <button className="font-medium text-ink-muted underline underline-offset-4 hover:text-ink">Sign out</button>
      </form>
    </div>
  );
}
