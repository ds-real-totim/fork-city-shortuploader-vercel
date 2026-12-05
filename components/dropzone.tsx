"use client";
import { useEffect, useRef, useState } from "react";
import { AlertCircle, CheckCircle2, UploadCloud, X } from "lucide-react";
import { displayName, formatBytes } from "@/lib/files";
import { useApp } from "./providers";
import { FileIcon } from "./ui";

export function Dropzone({ compact = false }: { compact?: boolean }) {
  const { addUploads, session } = useApp();
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const disabled = !session?.storageConfigured;

  // Stop the browser from navigating away when a file misses the drop target.
  useEffect(() => {
    const block = (e: DragEvent) => { if (e.dataTransfer?.types.includes("Files")) e.preventDefault(); };
    window.addEventListener("dragover", block);
    window.addEventListener("drop", block);
    return () => { window.removeEventListener("dragover", block); window.removeEventListener("drop", block); };
  }, []);

  return (
    <div
      className={`dropzone ${over ? "over" : ""} ${compact ? "compact" : ""}`}
      onDragOver={(e) => { e.preventDefault(); if (!disabled) setOver(true); }}
      onDragLeave={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false); }}
      onDrop={(e) => {
        e.preventDefault(); setOver(false);
        if (!disabled && e.dataTransfer.files.length) addUploads(Array.from(e.dataTransfer.files));
      }}
    >
      <span className="empty-icon"><UploadCloud size={26} /></span>
      <div>
        <h3>{over ? "Release to upload" : "Drag and drop files here"}</h3>
        <p>Any file type, up to {formatBytes(session?.maxUploadBytes ?? 0)} each</p>
      </div>
      <button className="btn primary" disabled={disabled} onClick={() => input.current?.click()}>Browse files</button>
      <input ref={input} type="file" multiple hidden onChange={(e) => { if (e.target.files?.length) addUploads(Array.from(e.target.files)); e.target.value = ""; }} />
    </div>
  );
}

export function UploadQueue() {
  const { uploads, cancelUpload, clearUploads } = useApp();
  if (!uploads.length) return null;
  const finished = uploads.some((u) => u.status === "done" || u.status === "error");
  return (
    <section className="card">
      <div className="card-head"><h2>Uploads</h2>{finished && <button className="btn ghost sm" onClick={clearUploads}>Clear finished</button>}</div>
      <ul className="rows">
        {uploads.map((u) => (
          <li key={u.key} className="upload-row">
            <FileIcon name={u.name} />
            <div className="grow">
              <div className="line"><strong className="truncate">{displayName(u.name)}</strong>
                <small>{u.status === "uploading" ? `${Math.round(u.percent)}%` : u.status === "queued" ? "Waiting" : u.status === "done" ? "Complete" : "Failed"}</small></div>
              {u.status === "error" ? <small className="error">{u.error}</small> : <progress max={100} value={u.percent} aria-label="Upload progress" />}
              <small>{formatBytes(u.size)}</small>
            </div>
            {u.status === "done" ? <CheckCircle2 className="ok" size={19} /> : u.status === "error" ? <AlertCircle className="error" size={19} /> : null}
            {u.status !== "done" && <button className="icon-btn sm" aria-label={u.status === "error" ? "Remove" : "Cancel upload"} onClick={() => cancelUpload(u.key)}><X size={15} /></button>}
          </li>
        ))}
      </ul>
    </section>
  );
}
