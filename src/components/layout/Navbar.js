"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import styles from "./Navbar.module.css";

const TABS = [
  { href: "/dashboard", label: "Dashboard", match: "dashboard" },
  { href: "/new-project", label: "New Project", match: "new-project" },
  { href: "/help", label: "Help", match: "help" },
];

export default function Navbar({ userName, onLogout, logoutPending }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const menuRef = useRef(null);

  useEffect(() => {
    function onDocClick(event) {
      if (!menuRef.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  async function handleLogout() {
    setOpen(false);
    if (onLogout) {
      onLogout();
      return;
    }
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      // keep menu usable
    }
  }

  return (
    <header className={styles.navbar}>
      <nav className={styles.tabs} aria-label="Primary">
        {TABS.map((tab) => {
          const active =
            tab.match &&
            (pathname === `/${tab.match}` || pathname.startsWith(`/${tab.match}/`));
          return (
            <Link
              key={tab.label}
              href={tab.href}
              className={`${styles.tab} ${active ? styles.tabActive : ""}`}
              aria-current={active ? "page" : undefined}
            >
              {tab.label}
            </Link>
          );
        })}
      </nav>

      <div className={styles.right}>
        {/* <button type="button" className={styles.bell} aria-label="Notifications">
          <img src="/assets/icon-bell.svg" alt="" width={20} height={20} />
        </button> */}

        <div className={styles.profile} ref={menuRef}>
          <div className={styles.avatarWell}>
            <img src="/assets/avatar-01.png" alt="" width={56} height={56} />
          </div>
          <button
            type="button"
            className={styles.namePill}
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-haspopup="menu"
          >
            <span>{userName || "Account"}</span>
            {/* <img
              className={styles.chevron}
              // src="/assets/icon-chevron.svg"
              alt=""
              width={12}
              height={8}
            /> */}
          </button>
          {open ? (
            <div className={styles.menu} role="menu">
              <button type="button" role="menuitem" onClick={() => router.push("/settings")}>
                Settings
              </button>
              <button
                type="button"
                role="menuitem"
                onClick={handleLogout}
                disabled={logoutPending}
              
                
              >
                {logoutPending ? "Logging out…" : "Log out"}
              </button>
            </div>
          ) : null}
        </div>
      </div>
    </header>
  );
}
