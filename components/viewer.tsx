"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { ArrowLeft, ArrowRight, Download, ExternalLink, FileQuestion, Globe, Loader2, RotateCw, ShieldAlert } from "lucide-react";
import { displayName, previewKind } from "@/lib/files";
import { SHARE_PATH, normalizeAddress } from "@/lib/viewer";
import { api, useApp } from "./providers";
import { EmptyState } from "./ui";

type Check = { status: "ok" | "blocked" | "unknown" | "checking"; reason?: string };

export function Viewer() {
  const { files, notify } = useApp();
  const router = useRouter();
  const requested = useSearchParams().get("url");
  const [nav, setNav] = useState<{ stack: string[]; index: number }>({ stack: [], index: -1 });
  const [input, setInput] = useState("");
  const [nonce, setNonce] = useState(0);
  const [check, setCheck] = useState<Check>({ status: "ok" });
  const [forced, setForced] = useState(false);
  const [loading, setLoading] = useState(false);
  const run = useRef(0);
  const current = nav.stack[nav.index] ?? "";

  const ownHosts = useCallback(() => (files ?? []).slice(0, 1).map((f) => new URL(f.url).host), [files]);

  const go = useCallback((raw: string) => {
    const url = normalizeAddress(raw, window.location.origin, ownHosts());
    if (!url) { notify("error", "Enter a valid web address (http or https)."); return; }
    setNav((n) => n.stack[n.index] === url ? n : { stack: [...n.stack.slice(0, n.index + 1), url], index: n.index + 1 });
    setInput(url);
    setNonce((x) => x + 1);
  }, [notify, ownHosts]);

  // Open ?url= once, then drop it so later navigation isn't overridden.
  useEffect(() => {
    if (!requested) return;
    go(requested);
    router.replace("/viewer", { scroll: false });
  }, [requested, go, router]);

  const shareId = current ? SHARE_PATH.exec(new URL(current).pathname)?.[1] : undefined;
  const isShare = Boolean(shareId) && new URL(current).origin === window.location.origin;
  const file = isShare ? files?.find((f) => f.id === shareId) : undefined;
  const kind = file ? previewKind(file.name) : null;

  useEffect(() => {
    if (!current) return;
    const id = ++run.current;
    setForced(false); setLoading(true);
    if (isShare) { setCheck({ status: "ok" }); return; }
    if (window.location.protocol === "https:" && current.startsWith("http:")) {
      setCheck({ status: "blocked", reason: "Browsers block insecure http pages inside a secure site." });
      return;
    }
    setCheck({ status: "checking" });
    api<Check>(`/api/viewer/check?url=${encodeURIComponent(current)}`)
      .catch((): Check => ({ status: "unknown", reason: "Embedding could not be checked." }))
      .then((result) => { if (run.current === id) setCheck(result); });
  }, [current, nonce, isShare]);

  const move = (delta: number) => {
    const index = nav.index + delta;
    setNav({ ...nav, index }); setInput(nav.stack[index]); setNonce((x) => x + 1);
  };
  const done = () => setLoading(false);

  function content() {
    if (!current) return (
      <EmptyState icon={Globe} title="Open a page" text="Type or paste an address above, or open one of your files.">
        {["example.com", "en.wikipedia.org"].map((s) => <button key={s} className="btn" onClick={() => go(s)}>{s}</button>)}
      </EmptyState>
    );
    if (check.status === "checking" || (isShare && !files)) return <div className="viewer-loading"><Loader2 className="spin" size={28} /></div>;
    if (check.status === "blocked" && !forced) return (
      <EmptyState icon={ShieldAlert} title="This page can’t be embedded" text={`${check.reason} Open it in its own tab instead.`}>
        <a className="btn primary" href={current} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} />Open in new tab</a>
        <button className="btn" onClick={() => { setForced(true); setLoading(true); }}>Try anyway</button>
      </EmptyState>
    );
    if (isShare && !file) return <EmptyState icon={FileQuestion} title="File not found" text="It may have been deleted. Refresh the file list and try again." />;
    const key = `${current}#${nonce}`;
    if (file) {
      if (!kind) return (
        <EmptyState icon={FileQuestion} title="No preview for this file" text="Download it to open it on your device.">
          <a className="btn primary" href={`/f/${file.id}?download=1`}><Download size={16} />Download</a>
        </EmptyState>
      );
      const label = displayName(file.name);
      // eslint-disable-next-line @next/next/no-img-element
      if (kind === "image") return <div className="media" key={key}><img src={file.url} alt={label} onLoad={done} onError={done} /></div>;
      if (kind === "video") return <div className="media" key={key}><video src={file.url} controls onLoadedData={done} onError={done} /></div>;
      if (kind === "audio") return <div className="media" key={key}><audio src={file.url} controls onLoadedData={done} onError={done} /></div>;
      // Files live on the Blob domain (a separate origin). No sandbox: browsers refuse to show PDFs inside one.
      return <iframe key={key} src={file.url} title={label} onLoad={done} />;
    }
    return <iframe key={key} src={current} title="Embedded page" onLoad={done}
      sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-downloads" referrerPolicy="strict-origin-when-cross-origin" />;
  }

  const showingFrame = current && check.status !== "checking" && (check.status !== "blocked" || forced) && (!isShare || Boolean(kind));

  return (
    <div className="viewer">
      <h1 className="sr-only">Page viewer</h1>
      <form className="viewer-bar card" onSubmit={(e) => { e.preventDefault(); go(input); }}>
        <div className="nav-buttons">
          <button type="button" className="icon-btn" aria-label="Back" title="Back (addresses you entered)" disabled={nav.index <= 0} onClick={() => move(-1)}><ArrowLeft size={18} /></button>
          <button type="button" className="icon-btn" aria-label="Forward" title="Forward" disabled={nav.index >= nav.stack.length - 1} onClick={() => move(1)}><ArrowRight size={18} /></button>
          <button type="button" className="icon-btn" aria-label="Refresh" title="Refresh" disabled={!current} onClick={() => setNonce((x) => x + 1)}><RotateCw size={17} /></button>
        </div>
        <label className="search url"><Globe size={18} /><input value={input} onChange={(e) => setInput(e.target.value)} onFocus={(e) => e.target.select()} placeholder="Enter a web address" aria-label="Page address" autoComplete="url" spellCheck={false} inputMode="url" /></label>
        <button className="btn primary" disabled={!input.trim()}>Go</button>
        {current
          ? <a className="icon-btn" href={current} target="_blank" rel="noopener noreferrer" aria-label="Open in new tab" title="Open in new tab"><ExternalLink size={18} /></a>
          : <button type="button" className="icon-btn" disabled aria-label="Open in new tab"><ExternalLink size={18} /></button>}
      </form>
      {file && <p className="viewer-title">Viewing <strong>{displayName(file.name)}</strong></p>}
      {showingFrame && check.status === "unknown" && <div className="banner">{check.reason} The page may stay blank; use “Open in new tab” if so.</div>}
      {showingFrame && !isShare && check.status === "ok" && <p className="hint">Blank page? Some sites block embedding in ways that can’t be detected. Use “Open in new tab”. Back and forward cover addresses entered here, not clicks inside the page.</p>}
      <div className="stage card">
        {showingFrame && loading && <div className="load-bar" />}
        {content()}
      </div>
    </div>
  );
}
