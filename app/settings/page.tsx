"use client";
import { Check, LogOut } from "lucide-react";
import { useApp } from "@/components/providers";
import { PageHeader } from "@/components/ui";
import { formatBytes } from "@/lib/files";
import { THEMES } from "@/lib/themes";

export default function SettingsPage() {
  const { theme, setTheme, profileName, setProfileName, session, signOut, files } = useApp();
  const used = files?.reduce((n, f) => n + f.size, 0) ?? 0;
  return (
    <>
      <PageHeader title="Settings" subtitle="Appearance, profile and workspace information." />
      <section className="card">
        <div className="card-head"><div><h2>Theme</h2><p>Applied instantly and remembered on this device.</p></div></div>
        <div className="themes" role="radiogroup" aria-label="Theme">
          {THEMES.map((t) => (
            <button key={t.id} role="radio" aria-checked={theme === t.id} className={`theme-option ${theme === t.id ? "active" : ""}`} onClick={() => setTheme(t.id)}>
              <span className="swatch" style={{ background: t.swatch[0] }}>
                <i style={{ background: t.swatch[1] }} /><b style={{ background: t.swatch[2] }} />
              </span>
              <span>{t.label}{theme === t.id && <Check size={16} />}</span>
            </button>
          ))}
        </div>
      </section>
      <section className="card">
        <div className="card-head"><div><h2>Profile</h2><p>Your display name is saved in this browser.</p></div></div>
        <label className="field narrow"><span>Display name</span><input className="input" maxLength={40} placeholder="Admin" value={profileName} onChange={(e) => setProfileName(e.target.value)} /></label>
        {session?.passwordRequired
          ? <button className="btn" onClick={() => void signOut()}><LogOut size={16} />Sign out</button>
          : <p className="note">No password is set, so sign-in is off (development only).</p>}
      </section>
      <section className="card">
        <div className="card-head"><h2>Workspace</h2></div>
        <dl>
          <div><dt>Storage</dt><dd>{session?.storageConfigured ? "Vercel Blob connected" : "Not connected"}</dd></div>
          <div><dt>Used</dt><dd>{files ? `${formatBytes(used)} in ${files.length} files` : "—"}</dd></div>
          <div><dt>Allowance</dt><dd>{session?.quotaBytes ? formatBytes(session.quotaBytes) : "Not configured"}</dd></div>
          <div><dt>Max file size</dt><dd>{formatBytes(session?.maxUploadBytes ?? 0)}</dd></div>
        </dl>
      </section>
    </>
  );
}
