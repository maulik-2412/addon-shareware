"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { CalendarDays, LayoutDashboard, LogOut, Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { apiRequest } from "@/lib/client";

type Org = { name: string };

export default function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [organization, setOrganization] = useState<Org | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    apiRequest<{ organization: (Org & { id: string }) | null }>("/api/auth/me")
      .then(({ organization: current }) => {
        if (!current) router.replace("/login");
        else setOrganization(current);
      })
      .catch(() => router.replace("/login"))
      .finally(() => setChecking(false));
  }, [router]);

  async function logout() {
    await apiRequest("/api/auth/logout", { method: "POST" });
    router.replace("/");
    router.refresh();
  }

  const active = pathname === "/dashboard" ? "dashboard" : pathname.includes("/new") ? "create" : "events";
  if (checking || !organization) {
    return <main className="app-shell"><div className="app-main"><p className="muted-hint">Getting your workspace ready…</p></div></main>;
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/dashboard"><span className="brand-mark"><CalendarDays size={16} /></span>gather<span className="brand-period">.</span></Link>
        <p className="sidebar-label">WORKSPACE</p>
        <Link className={`sidebar-link ${active === "dashboard" ? "active" : ""}`} href="/dashboard"><LayoutDashboard />Overview</Link>
        <Link className={`sidebar-link ${active === "events" ? "active" : ""}`} href="/dashboard#events"><CalendarDays />My events</Link>
        <Link className={`sidebar-link ${active === "create" ? "active" : ""}`} href="/events/new"><Plus />Create an event</Link>
        <div className="sidebar-spacer" />
        <button className="sidebar-link" onClick={logout}><LogOut />Log out</button>
        <div className="sidebar-org"><span className="org-avatar">{organization.name.slice(0, 1).toUpperCase()}</span><div><strong>{organization.name}</strong><small>Organization workspace</small></div></div>
        <nav className="mobile-sidebar-head" aria-label="Workspace navigation">
          <Link className={active === "dashboard" ? "active" : ""} href="/dashboard" aria-label="Overview"><LayoutDashboard /></Link>
          <Link className={active === "events" ? "active" : ""} href="/dashboard#events" aria-label="Events"><CalendarDays /></Link>
          <Link className={active === "create" ? "active" : ""} href="/events/new" aria-label="Create event"><Plus /></Link>
          <button className="icon-button" onClick={logout} aria-label="Log out"><LogOut size={15} /></button>
        </nav>
      </aside>
      <main className="app-main">
        <div className="app-topbar"><div className="breadcrumbs">Workspace <span style={{ padding: "0 7px" }}>/</span> <strong>{active === "create" ? "Create event" : active === "events" && pathname.includes("/events/") ? "Event management" : "Overview"}</strong></div><div className="topbar-actions"><Link href="/events/new" className="button-primary" style={{ display: "inline-flex", alignItems: "center", gap: 7 }}><Plus size={14} /> New event</Link></div></div>
        {children}
      </main>
    </div>
  );
}
