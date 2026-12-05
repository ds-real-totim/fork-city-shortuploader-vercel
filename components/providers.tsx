"use client";
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { upload } from "@vercel/blob/client";
import { CheckCircle2, AlertCircle, X } from "lucide-react";
import { displayName, formatBytes, sanitizeName, type StoredFile } from "@/lib/files";
import { THEMES, THEME_KEY, type ThemeId } from "@/lib/themes";

export type Session = {
  authenticated: boolean; passwordRequired: boolean; lockedOut: boolean;
  storageConfigured?: boolean; maxUploadBytes?: number; quotaBytes?: number | null;
};
export type Upload = { key: number; name: string; size: number; percent: number; status: "queued" | "uploading" | "done" | "error"; error?: string };
type Toast = { id: number; kind: "success" | "error"; message: string };

type Ctx = {
  theme: ThemeId; setTheme: (t: ThemeId) => void;
  profileName: string; setProfileName: (n: string) => void;
  session: Session | null; sessionError: boolean; refreshSession: () => Promise<void>; signOut: () => Promise<void>;
  files: StoredFile[] | null; filesError: string; truncated: boolean; refreshFiles: () => Promise<void>;
  deleteFiles: (ids: string[]) => Promise<boolean>;
  uploads: Upload[]; addUploads: (files: File[]) => void; cancelUpload: (key: number) => void; clearUploads: () => void;
  notify: (kind: Toast["kind"], message: string) => void;
};

const AppContext = createContext<Ctx | null>(null);
export const useApp = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside Providers");
  return ctx;
};

export async function api<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init).catch(() => { throw new Error("Network error. Check your connection."); });
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error ?? `Request failed (${res.status}).`);
  return data as T;
}

const store = {
  get: (k: string) => { try { return localStorage.getItem(k); } catch { return null; } },
  set: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { /* storage unavailable */ } },
};

const randomId = () => Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, "0")).join("");
const CONCURRENCY = 3;

export function Providers({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeId>("dark");
  const [profileName, setProfileState] = useState("");
  const [session, setSession] = useState<Session | null>(null);
  const [sessionError, setSessionError] = useState(false);
  const [files, setFiles] = useState<StoredFile[] | null>(null);
  const [filesError, setFilesError] = useState("");
  const [truncated, setTruncated] = useState(false);
  const [uploads, setUploads] = useState<Upload[]>([]);
  const [toasts, setToasts] = useState<Toast[]>([]);
  const jobs = useRef(new Map<number, { file: File; abort: AbortController }>());
  const queue = useRef<number[]>([]);
  const active = useRef(0);
  const counter = useRef(0);

  const notify = useCallback((kind: Toast["kind"], message: string) => {
    const id = ++counter.current;
    setToasts((t) => [...t.slice(-3), { id, kind, message }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), kind === "error" ? 7000 : 3500);
  }, []);

  useEffect(() => {
    const saved = document.documentElement.dataset.theme as ThemeId;
    if (THEMES.some((t) => t.id === saved)) setThemeState(saved);
    setProfileState(store.get("pm.profile") ?? "");
    const sync = (e: StorageEvent) => {
      if (e.key === THEME_KEY && THEMES.some((t) => t.id === e.newValue)) {
        document.documentElement.dataset.theme = e.newValue!;
        setThemeState(e.newValue as ThemeId);
      }
    };
    window.addEventListener("storage", sync);
    return () => window.removeEventListener("storage", sync);
  }, []);

  const setTheme = useCallback((t: ThemeId) => {
    const root = document.documentElement;
    root.classList.add("theme-switching");
    root.dataset.theme = t;
    setTimeout(() => root.classList.remove("theme-switching"), 400);
    store.set(THEME_KEY, t);
    setThemeState(t);
  }, []);
  const setProfileName = useCallback((n: string) => { setProfileState(n); store.set("pm.profile", n); }, []);

  const refreshSession = useCallback(async () => {
    try { setSession(await api<Session>("/api/session")); setSessionError(false); }
    catch { setSessionError(true); }
  }, []);
  useEffect(() => { void refreshSession(); }, [refreshSession]);

  const refreshFiles = useCallback(async () => {
    try {
      const data = await api<{ files: StoredFile[]; truncated: boolean }>("/api/storage/files");
      setFiles(data.files); setTruncated(data.truncated); setFilesError("");
    } catch (e) {
      setFilesError((e as Error).message);
      void refreshSession(); // the session may have expired
    }
  }, [refreshSession]);

  const ready = Boolean(session?.authenticated && session.storageConfigured);
  useEffect(() => { if (ready) void refreshFiles(); }, [ready, refreshFiles]);

  const signOut = useCallback(async () => {
    try {
      await api("/api/session", { method: "DELETE" });
      jobs.current.forEach((j) => j.abort.abort());
      queue.current = []; setUploads([]); setFiles(null);
      await refreshSession();
    } catch (e) { notify("error", (e as Error).message); }
  }, [notify, refreshSession]);

  const deleteFiles = useCallback(async (ids: string[]) => {
    try {
      await api("/api/storage/files", { method: "DELETE", headers: { "content-type": "application/json" }, body: JSON.stringify({ ids }) });
      setFiles((f) => f?.filter((x) => !ids.includes(x.id)) ?? null);
      notify("success", ids.length === 1 ? "File deleted" : `${ids.length} files deleted`);
      return true;
    } catch (e) { notify("error", (e as Error).message); return false; }
  }, [notify]);

  const patch = (key: number, p: Partial<Upload>) => setUploads((u) => u.map((x) => (x.key === key ? { ...x, ...p } : x)));

  const pump = useCallback(() => {
    while (active.current < CONCURRENCY && queue.current.length) {
      const key = queue.current.shift()!;
      const job = jobs.current.get(key);
      if (!job) continue;
      active.current++;
      patch(key, { status: "uploading" });
      const name = sanitizeName(job.file.name);
      upload(`files/${randomId()}/${name}`, job.file, {
        access: "public",
        handleUploadUrl: "/api/storage/upload",
        multipart: job.file.size > 8 * 1024 * 1024,
        abortSignal: job.abort.signal,
        onUploadProgress: ({ percentage }) => patch(key, { percent: Math.min(99, percentage) }),
      }).then(() => {
        patch(key, { status: "done", percent: 100 });
        notify("success", `Uploaded “${displayName(name)}”`);
        void refreshFiles();
      }).catch(() => {
        if (job.abort.signal.aborted) return;
        patch(key, { status: "error", error: "Upload failed. Check your connection and storage setup." });
        notify("error", `Could not upload “${displayName(name)}”`);
      }).finally(() => { jobs.current.delete(key); active.current--; pump(); });
    }
  }, [notify, refreshFiles]);

  const addUploads = useCallback((list: File[]) => {
    const max = session?.maxUploadBytes ?? 0;
    const added = list.map((file): Upload => {
      const key = ++counter.current;
      const base = { key, name: sanitizeName(file.name), size: file.size, percent: 0 };
      if (file.size > max) {
        notify("error", `“${displayName(base.name)}” is larger than ${formatBytes(max)}`);
        return { ...base, status: "error", error: `Exceeds the ${formatBytes(max)} limit.` };
      }
      jobs.current.set(key, { file, abort: new AbortController() });
      queue.current.push(key);
      return { ...base, status: "queued" };
    });
    setUploads((u) => [...added, ...u]);
    pump();
  }, [session?.maxUploadBytes, notify, pump]);

  const cancelUpload = useCallback((key: number) => {
    jobs.current.get(key)?.abort.abort();
    if (queue.current.includes(key)) { queue.current = queue.current.filter((k) => k !== key); jobs.current.delete(key); }
    setUploads((u) => u.filter((x) => x.key !== key));
  }, []);
  const clearUploads = useCallback(() => setUploads((u) => u.filter((x) => x.status === "queued" || x.status === "uploading")), []);

  const busy = uploads.some((u) => u.status === "queued" || u.status === "uploading");
  useEffect(() => {
    if (!busy) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [busy]);

  const value = useMemo<Ctx>(() => ({
    theme, setTheme, profileName, setProfileName, session, sessionError, refreshSession, signOut,
    files, filesError, truncated, refreshFiles, deleteFiles, uploads, addUploads, cancelUpload, clearUploads, notify,
  }), [theme, setTheme, profileName, setProfileName, session, sessionError, refreshSession, signOut,
    files, filesError, truncated, refreshFiles, deleteFiles, uploads, addUploads, cancelUpload, clearUploads, notify]);

  return (
    <AppContext.Provider value={value}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast ${t.kind}`} role={t.kind === "error" ? "alert" : "status"}>
            {t.kind === "success" ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
            <span>{t.message}</span>
            <button className="icon-btn sm" aria-label="Dismiss" onClick={() => setToasts((x) => x.filter((y) => y.id !== t.id))}><X size={14} /></button>
          </div>
        ))}
      </div>
    </AppContext.Provider>
  );
}
