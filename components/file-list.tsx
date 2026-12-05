"use client";
import Link from "next/link";
import { Copy, Download, Eye, Info } from "lucide-react";
import { CATEGORY_LABEL, categoryOf, displayName, formatBytes, formatDate, type StoredFile } from "@/lib/files";
import { useCopyLink, Thumb, viewerHref } from "./file-actions";
import { FileIcon } from "./ui";

type Props = { files: StoredFile[]; layout: "grid" | "list"; onDetails: (f: StoredFile) => void };

export function FileList({ files, layout, onDetails }: Props) {
  const copy = useCopyLink();
  return (
    <ul className={layout === "grid" ? "file-grid" : "rows card"}>
      {files.map((f) => {
        const name = displayName(f.name);
        const meta = `${CATEGORY_LABEL[categoryOf(f.name)]} · ${formatBytes(f.size)}`;
        const actions = (
          <div className="file-actions">
            <Link className="icon-btn sm" href={viewerHref(f.id)} aria-label={`Open ${name}`} title="Open"><Eye size={16} /></Link>
            <button className="icon-btn sm" onClick={() => void copy(f.id)} aria-label={`Copy link to ${name}`} title="Copy link"><Copy size={16} /></button>
            <a className="icon-btn sm" href={`/f/${f.id}?download=1`} aria-label={`Download ${name}`} title="Download"><Download size={16} /></a>
            <button className="icon-btn sm" onClick={() => onDetails(f)} aria-label={`Details for ${name}`} title="Details and delete"><Info size={16} /></button>
          </div>
        );
        return layout === "grid" ? (
          <li key={f.id} className="file-card">
            <button className="thumb" onClick={() => onDetails(f)} aria-label={`Show ${name}`}><Thumb file={f} /></button>
            <div className="file-meta"><strong className="truncate" title={name}>{name}</strong><small>{meta}</small></div>
            {actions}
          </li>
        ) : (
          <li key={f.id} className="file-row">
            <FileIcon name={f.name} />
            <button className="grow text-btn" onClick={() => onDetails(f)}><strong className="truncate">{name}</strong><small>{meta}</small></button>
            <small className="date">{formatDate(f.uploadedAt)}</small>
            {actions}
          </li>
        );
      })}
    </ul>
  );
}
