"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon } from "./Icon";

const TABS = [
  { href: "/", n: "Beranda", i: "home" },
  { href: "/lapor", n: "Lapor", i: "edit" },
  { href: "/titip-rumah", n: "Titip Rumah", i: "lock" },
  { href: "/jadwal", n: "Jadwal & Log", i: "cal" },
];

export function BottomNav({ badge = 0 }: { badge?: number }) {
  const path = usePathname();
  return (
    <nav className="tabs" aria-label="Menu utama">
      <ul>
        {TABS.map((t) => {
          const aktif =
            t.href === "/"
              ? path === "/" || path.startsWith("/ketua-rt")
              : path.startsWith(t.href);
          return (
            <li key={t.href}>
              <Link href={t.href} aria-current={aktif ? "page" : undefined} className="tabLink">
                <Icon n={t.i} />
                <span>{t.n}</span>
                {t.href === "/lapor" && badge > 0 && (
                  <span className="badge" aria-label={`${badge} laporan baru`}>
                    {badge > 99 ? "99+" : badge}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
