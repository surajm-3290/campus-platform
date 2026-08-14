"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";

type NavItem = { code: string; label: string; href: string; roles: string[] };

const NAV_ITEMS: NavItem[] = [
  {
    code: "HM",
    label: "Home",
    href: "/dashboard",
    roles: ["STUDENT", "FACULTY", "COORDINATOR", "ADMIN"],
  },
  {
    code: "AT",
    label: "Attendance",
    href: "/dashboard/attendance",
    roles: ["STUDENT", "FACULTY", "ADMIN"],
  },
  {
    code: "AS",
    label: "Assignments",
    href: "/dashboard/assignments",
    roles: ["STUDENT", "FACULTY", "ADMIN"],
  },
  {
    code: "EV",
    label: "Events",
    href: "/dashboard/events",
    roles: ["STUDENT", "COORDINATOR", "ADMIN"],
  },
  {
    code: "CL",
    label: "Clubs",
    href: "/dashboard/clubs",
    roles: ["STUDENT", "COORDINATOR", "ADMIN"],
  },
  {
    code: "PL",
    label: "Placements",
    href: "/dashboard/placements",
    roles: ["STUDENT", "COORDINATOR", "ADMIN"],
  },
  {
    code: "NO",
    label: "Notices",
    href: "/dashboard/notices",
    roles: ["STUDENT", "FACULTY", "COORDINATOR", "ADMIN"],
  },
  {
    code: "AD",
    label: "Admin",
    href: "/dashboard/admin",
    roles: ["ADMIN"],
  },
];

export default function Nav() {
  const pathname = usePathname();
  const { data: session } = useSession();
  const role = session?.user?.role as string | undefined;

  const items = NAV_ITEMS.filter((i) => !role || i.roles.includes(role));

  const isActive = (item: NavItem): boolean => {
    if (item.href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(item.href);
  };

  return (
    <aside className="w-56 shrink-0 border-r border-[var(--line)] flex flex-col">
      <div className="px-5 py-5 border-b border-[var(--line)]">
        <span className="stamp">CAMPUS</span>
      </div>

      <nav className="flex-1 py-3">
        {items.map((item) => {

          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-5 py-2.5 text-sm ${
                isActive(item)
                  ? "bg-[var(--stamp-soft)] text-[var(--stamp)] font-medium"
                  : "text-[var(--ink-soft)] hover:bg-[var(--paper-raised)]"
              }`}
            >
              <span className="font-mono-label text-[10px] w-6">{item.code}</span>
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="px-5 py-4 border-t border-[var(--line)]">
        <p className="text-sm font-medium truncate">{session?.user?.name}</p>
        <p className="text-xs text-[var(--ink-soft)] truncate">{role}</p>
        <button
          onClick={() => signOut({ callbackUrl: "/" })}
          className="text-xs text-[var(--danger)] mt-2 hover:underline"
        >
          Sign out
        </button>
      </div>
    </aside>
  );
}
