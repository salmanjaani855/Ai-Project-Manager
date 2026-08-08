"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import styles from "./Sidebar.module.css";

const NAV = [
  { href: "/dashboard", label: "Dashboard", icon: "/assets/icon-dashboard.svg", match: "dashboard" },
  { href: "/projects", label: "Projects", icon: "/assets/icon-projects.svg", match: "projects" },
  { href: "/projects", label: "Team / Clients", icon: "/assets/icon-members.svg", match: null },
  { href: "/schedule", label: "Calendar", icon: "/assets/icon-calendar-star.svg", match: "schedule" },
  { href: "/settings", label: "Settings", icon: "/assets/icon-settings.svg", match: "settings" },
];

function isActive(pathname, match) {
  if (!match) return false;
  return pathname === `/${match}` || pathname.startsWith(`/${match}/`);
}

export default function Sidebar({ onLogout, logoutPending }) {
  const pathname = usePathname();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function handleLogout() {
    if (onLogout) {
      onLogout();
      return;
    }
    setBusy(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      setBusy(false);
    }
  }

  return (
    <aside className={styles.sidebar} aria-label="Main navigation">
      <Link href="/dashboard" className={styles.logo} aria-label="DBM home">
        APM.
      </Link>

      <nav className={styles.rail} aria-label="Sidebar">
        {NAV.map((item) => {
          const active = isActive(pathname, item.match);
          return (
            <Link
              key={item.label}
              href={item.href}
              className={`${styles.navBtn} ${active ? styles.navBtnActive : ""}`}
              aria-label={item.label}
              title={item.label}
              aria-current={active ? "page" : undefined}
            >
              <img src={item.icon} alt="" width={24} height={24} />
            </Link>
          );
        })}
      </nav>

      <button
        type="button"
        className={styles.logout}
        onClick={handleLogout}
        disabled={busy || logoutPending}
        aria-label="Log out"
        title="Log out"
      >
        <img src="/assets/icon-logout.svg" alt="" width={22} height={22}  />
      </button>
    </aside>
  );
}
