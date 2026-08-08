"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import styles from "./AppShell.module.css";

export default function AppShell({ children, activeNav }) {
  const router = useRouter();
  const [userName, setUserName] = useState("");
  const [logoutPending, setLogoutPending] = useState(false);

  useEffect(() => {
    let cancelled = false;

    async function loadMe() {
      try {
        const response = await fetch("/api/auth/me");
        if (!response.ok) return;
        const data = await response.json();
        if (!cancelled && data?.user?.name) {
          setUserName(data.user.name);
        }
      } catch {
        // Shell still renders without a name.
      }
    }

    loadMe();
    return () => {
      cancelled = true;
    };
  }, []);

  async function handleLogout() {
    setLogoutPending(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/login");
      router.refresh();
    } catch {
      setLogoutPending(false);
    }
  }

  return (
    <div className={styles.shell} data-active-nav={activeNav || ""}>
      <Sidebar onLogout={handleLogout} logoutPending={logoutPending} />
      <div className={styles.mainColumn}>
        <Navbar
          userName={userName}
          onLogout={handleLogout}
          logoutPending={logoutPending}
        />
        <div className={styles.content}>{children}</div>
      </div>
    </div>
  );
}
