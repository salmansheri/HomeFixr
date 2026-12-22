import { cookies } from "next/headers";
import Link from "next/link";

import { getMe } from "@/lib/api";
import { formatPhone } from "@/lib/format";
import { ACCESS_COOKIE } from "@/lib/session-cookies";

import { signOutAction } from "./actions";
import { NavLinks } from "./nav-links";
import { ThemeSwitch } from "./theme-switch";

/** Nav and account menu (a top bar on small screens); renders nothing when signed out (login page). */
export async function Sidebar() {
  if (!(await cookies()).has(ACCESS_COOKIE)) return null;
  const me = await getMe().catch(() => null);
  if (!me) return null;
  return (
    <aside className="flex shrink-0 flex-wrap items-center border-b border-line bg-surface md:sticky md:top-0 md:h-dvh md:w-60 md:flex-col md:flex-nowrap md:items-stretch md:overflow-y-auto md:border-r md:border-b-0">
      <Link href="/" className="mx-3 my-3 rounded px-3 font-semibold tracking-tight md:mt-5 md:mb-5">
        HomeFixr <span className="font-normal text-ink-subtle">Admin</span>
      </Link>
      <div className="order-last w-full md:order-none">
        <NavLinks />
      </div>
      <div className="mr-3 ml-auto flex items-center gap-3 text-sm md:mx-0 md:mt-auto md:flex-wrap md:justify-between md:border-t md:border-line md:p-4">
        <span className="hidden w-full truncate font-medium tabular-nums md:block">{me.fullName ?? formatPhone(me.phone)}</span>
        <form action={signOutAction}>
          <button className="rounded font-medium text-ink-muted underline-offset-4 hover:text-ink hover:underline">Sign out</button>
        </form>
        <ThemeSwitch />
      </div>
    </aside>
  );
}
