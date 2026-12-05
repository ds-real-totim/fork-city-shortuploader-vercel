"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Files, Globe, LayoutDashboard, Loader2, Lock, LogOut, Menu, Settings, UploadCloud, X, Palette } from "lucide-react";
import { formatBytes } from "@/lib/files";
import { THEMES } from "@/lib/themes";
import { api, useApp } from "./providers";

const NAV = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/files", label: "Files", icon: Files },
  { href: "/upload", label: "Upload", icon: UploadCloud },
  { href: "/viewer", label: "Page viewer", icon: Globe },
  { href: "/settings", label: "Settings", icon: Settings },
];

const Logo = () => (
  <Link href="/" className="logo">
    <span className="logo-mark"><Files size={17} /></span>PageManager
  </Link>
);

export function AppShell({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const { session, sessionError, refreshSession, files, uploads, profileName, signOut, theme, setTheme } = useApp();
  const [open, setOpen] = useState(false);
  useEffect(() => setOpen(false), [path]);
  useEffect(() => {
    const esc = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    window.addEventListener("keydown", esc);
    return () => window.removeEventListener("keydown", esc);
  }, []);

  if (!session) {
    return (
      <div className="center-screen">
        {sessionError
          ? <div className="auth-card"><h1>Can’t reach PageManager</h1><p>The server did not respond.</p><button className="btn primary" onClick={() => void refreshSession()}>Try again</button></div>
          : <Loader2 className="spin" size={28} aria-label="Loading" />}
      </div>
    );
  }
  if (!session.authenticated) return <SignIn />;

  const used = files?.reduce((n, f) => n + f.size, 0) ?? 0;
  const pending = uploads.filter((u) => u.status === "queued" || u.status === "uploading").length;
  const name = profileName.trim() || "Admin";
  const next = THEMES[(THEMES.findIndex((t) => t.id === theme) + 1) % THEMES.length];

  return (
    <div className="shell">
      <a href="#main" className="skip">Skip to content</a>
      <div className="mobile-bar">
        <button className="icon-btn" aria-label="Open menu" aria-expanded={open} onClick={() => setOpen(true)}><Menu size={20} /></button>
        <Logo />
      </div>
      {open && <div className="scrim" onClick={() => setOpen(false)} />}
      <aside className={`sidebar ${open ? "open" : ""}`}>
        <div className="sidebar-top"><Logo /><button className="icon-btn close" aria-label="Close menu" onClick={() => setOpen(false)}><X size={18} /></button></div>
        <nav aria-label="Main">
          {NAV.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className={path === href ? "active" : ""} aria-current={path === href ? "page" : undefined}>
              <Icon size={18} /><span>{label}</span>
              {href === "/upload" && pending > 0 && <em>{pending}</em>}
            </Link>
          ))}
        </nav>
        <div className="sidebar-bottom">
          <div className="usage">
            <div><span>Storage used</span><strong>{files ? formatBytes(used) : "—"}</strong></div>
            {session.quotaBytes && <><progress max={session.quotaBytes} value={used} /><small>of {formatBytes(session.quotaBytes)}</small></>}
          </div>
          <button className="theme-cycle" onClick={() => setTheme(next.id)} title={`Switch to ${next.label}`}>
            <Palette size={16} /><span>Theme: {THEMES.find((t) => t.id === theme)?.label}</span>
          </button>
          <div className="profile">
            <Link href="/settings" className="avatar" aria-label="Profile settings">{[...name][0].toUpperCase()}</Link>
            <div><strong>{name}</strong><small>{session.passwordRequired ? "Signed in" : "Local development"}</small></div>
            {session.passwordRequired && <button className="icon-btn" aria-label="Sign out" title="Sign out" onClick={() => void signOut()}><LogOut size={17} /></button>}
          </div>
        </div>
      </aside>
      <main id="main" key={path}>
        {!session.storageConfigured && <div className="banner">Storage isn’t connected. Add <code>BLOB_READ_WRITE_TOKEN</code> to your environment and restart or redeploy.</div>}
        {children}
      </main>
    </div>
  );
}

function SignIn() {
  const { session, refreshSession } = useApp();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true); setError("");
    try {
      await api("/api/session", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ password }) });
      await refreshSession();
    } catch (err) { setError((err as Error).message); }
    setBusy(false);
  }

  return (
    <div className="center-screen">
      <form className="auth-card" onSubmit={submit}>
        <span className="empty-icon"><Lock size={24} /></span>
        {session?.lockedOut ? (
          <>
            <h1>Setup required</h1>
            <p>Set the <code>PAGEMANAGER_PASSWORD</code> environment variable and redeploy. PageManager stays locked until then.</p>
          </>
        ) : (
          <>
            <h1>Welcome back</h1>
            <p>Sign in to your PageManager workspace.</p>
            <input className="input" type="password" autoFocus autoComplete="current-password" placeholder="Password" aria-label="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn primary" disabled={busy || !password}>{busy && <Loader2 className="spin" size={16} />}Sign in</button>
          </>
        )}
      </form>
    </div>
  );
}
