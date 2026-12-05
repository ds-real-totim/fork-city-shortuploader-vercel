"use client";
import { useEffect, useRef } from "react";
import { Archive, File, FileCode2, FileSpreadsheet, FileText, Film, Image as ImageIcon, Music, FileType2, AlertTriangle } from "lucide-react";
import { categoryOf, type Category } from "@/lib/files";

const ICONS: Record<Category, typeof File> = {
  image: ImageIcon, video: Film, audio: Music, pdf: FileType2, document: FileText,
  sheet: FileSpreadsheet, code: FileCode2, archive: Archive, other: File,
};

export function FileIcon({ name, size = 20 }: { name: string; size?: number }) {
  const cat = categoryOf(name);
  const Icon = ICONS[cat];
  return <span className={`file-icon cat-${cat}`}><Icon size={size} /></span>;
}

export function PageHeader({ title, subtitle, children }: { title: string; subtitle?: string; children?: React.ReactNode }) {
  return (
    <header className="page-header">
      <div><h1>{title}</h1>{subtitle && <p>{subtitle}</p>}</div>
      {children && <div className="actions">{children}</div>}
    </header>
  );
}

export function EmptyState({ icon: Icon = AlertTriangle, title, text, children }: { icon?: typeof File; title: string; text: string; children?: React.ReactNode }) {
  return (
    <div className="empty">
      <span className="empty-icon"><Icon size={28} /></span>
      <h3>{title}</h3><p>{text}</p>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

/** Native <dialog> gives focus trapping and Escape handling for free. */
export function Dialog({ onClose, className = "", label, children }: { onClose: () => void; className?: string; label: string; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => { const d = ref.current; if (d && !d.open) d.showModal(); }, []);
  return (
    <dialog ref={ref} className={`dialog ${className}`} aria-label={label} onClose={onClose}
      onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="dialog-body">{children}</div>
    </dialog>
  );
}
