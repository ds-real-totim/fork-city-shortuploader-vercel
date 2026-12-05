"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Copy, Download, ExternalLink, Eye, Trash2, X } from "lucide-react";
import { CATEGORY_LABEL, categoryOf, displayName, formatBytes, type StoredFile } from "@/lib/files";
import { useApp } from "./providers";
import { Dialog, FileIcon } from "./ui";

export const shareLink = (id: string) => `${window.location.origin}/f/${id}`;
export const viewerHref = (id: string) => `/viewer?url=${encodeURIComponent(`/f/${id}`)}`;

export function useCopyLink() {
  const { notify } = useApp();
  return async (id: string) => {
    try { await navigator.clipboard.writeText(shareLink(id)); notify("success", "Link copied"); }
    catch { notify("error", "Clipboard unavailable. Copy the link from file details."); }
  };
}

export function Thumb({ file }: { file: StoredFile }) {
  const [broken, setBroken] = useState(false);
  if (categoryOf(file.name) !== "image" || broken) return <FileIcon name={file.name} size={30} />;
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={file.url} alt="" loading="lazy" onError={() => setBroken(true)} />;
}

export function FileDetails({ file, onClose }: { file: StoredFile; onClose: () => void }) {
  const { deleteFiles } = useApp();
  const copy = useCopyLink();
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  useEffect(() => setLink(shareLink(file.id)), [file.id]);

  return (
    <Dialog onClose={onClose} className="drawer" label="File details">
      <div className="card-head"><h2>Details</h2><button className="icon-btn" aria-label="Close" onClick={onClose}><X size={18} /></button></div>
      <div className="preview"><Thumb file={file} /></div>
      <h3 className="break">{displayName(file.name)}</h3>
      <dl>
        <div><dt>Type</dt><dd>{CATEGORY_LABEL[categoryOf(file.name)]}</dd></div>
        <div><dt>Size</dt><dd>{formatBytes(file.size)}</dd></div>
        <div><dt>Uploaded</dt><dd>{new Date(file.uploadedAt).toLocaleString()}</dd></div>
      </dl>
      <label className="field"><span>Share link (anyone with it can view)</span>
        <input className="input" readOnly value={link} onFocus={(e) => e.target.select()} /></label>
      <div className="grid-2">
        <Link className="btn primary" href={viewerHref(file.id)} onClick={onClose}><Eye size={16} />Open</Link>
        <a className="btn" href={`/f/${file.id}`} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} />New tab</a>
        <button className="btn" onClick={() => void copy(file.id)}><Copy size={16} />Copy link</button>
        <a className="btn" href={`/f/${file.id}?download=1`}><Download size={16} />Download</a>
      </div>
      {confirm ? (
        <div className="confirm">
          <p>Delete this file permanently? Shared links will stop working.</p>
          <div className="grid-2">
            <button className="btn" onClick={() => setConfirm(false)}>Cancel</button>
            <button className="btn danger solid" disabled={busy} onClick={async () => { setBusy(true); if (await deleteFiles([file.id])) onClose(); else setBusy(false); }}>{busy ? "Deleting…" : "Delete"}</button>
          </div>
        </div>
      ) : <button className="btn danger" onClick={() => setConfirm(true)}><Trash2 size={16} />Delete file</button>}
    </Dialog>
  );
}
