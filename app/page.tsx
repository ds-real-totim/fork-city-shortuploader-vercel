"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, FolderOpen, Globe, HardDrive, Files, Image as ImageIcon, UploadCloud, Clock } from "lucide-react";
import { Dropzone, UploadQueue } from "@/components/dropzone";
import { FileDetails } from "@/components/file-actions";
import { FileList } from "@/components/file-list";
import { FilesGate } from "@/components/files-gate";
import { useApp } from "@/components/providers";
import { EmptyState, PageHeader } from "@/components/ui";
import { categoryOf, formatBytes, type Category, type StoredFile } from "@/lib/files";

const BUCKETS: { label: string; cats: Category[]; cls: string }[] = [
  { label: "Images", cats: ["image"], cls: "cat-image" },
  { label: "Media", cats: ["video", "audio"], cls: "cat-video" },
  { label: "Documents", cats: ["pdf", "document", "sheet"], cls: "cat-document" },
  { label: "Code", cats: ["code"], cls: "cat-code" },
  { label: "Archives & other", cats: ["archive", "other"], cls: "cat-archive" },
];

export default function Dashboard() {
  const { profileName, session } = useApp();
  const [selected, setSelected] = useState<StoredFile | null>(null);
  return (
    <>
      <PageHeader title={profileName.trim() ? `Hello, ${profileName.trim()}` : "Dashboard"} subtitle="An overview of your workspace.">
        <Link className="btn" href="/viewer"><Globe size={16} />Page viewer</Link>
        <Link className="btn primary" href="/upload"><UploadCloud size={16} />Upload</Link>
      </PageHeader>
      <FilesGate>{(files) => {
        const total = files.reduce((n, f) => n + f.size, 0);
        const sorted = [...files].sort((a, b) => b.uploadedAt.localeCompare(a.uploadedAt));
        const images = files.filter((f) => categoryOf(f.name) === "image").length;
        const week = files.filter((f) => Date.now() - Date.parse(f.uploadedAt) < 7 * 864e5).length;
        const stats = [
          { label: "Total files", value: String(files.length), icon: Files },
          { label: "Storage used", value: formatBytes(total), icon: HardDrive },
          { label: "Images", value: String(images), icon: ImageIcon },
          { label: "Added this week", value: String(week), icon: Clock },
        ];
        return (
          <>
            <div className="stats">{stats.map(({ label, value, icon: Icon }) => (
              <div className="card stat" key={label}><span className="stat-icon"><Icon size={18} /></span><small>{label}</small><strong>{value}</strong></div>
            ))}</div>
            <div className="split">
              <Dropzone compact />
              <section className="card">
                <div className="card-head"><h2>Storage</h2><small>{session?.quotaBytes ? `${formatBytes(total)} of ${formatBytes(session.quotaBytes)}` : formatBytes(total)}</small></div>
                <div className="bar" role="img" aria-label="Storage by file type">
                  {BUCKETS.map((b) => {
                    const size = files.filter((f) => b.cats.includes(categoryOf(f.name))).reduce((n, f) => n + f.size, 0);
                    return size ? <span key={b.label} className={b.cls} style={{ width: `${(size / Math.max(total, session?.quotaBytes ?? 0)) * 100}%` }} /> : null;
                  })}
                </div>
                <ul className="legend">{BUCKETS.map((b) => {
                  const group = files.filter((f) => b.cats.includes(categoryOf(f.name)));
                  return <li key={b.label}><i className={b.cls} />{b.label}<small>{group.length} · {formatBytes(group.reduce((n, f) => n + f.size, 0))}</small></li>;
                })}</ul>
              </section>
            </div>
            <UploadQueue />
            <div className="section-head"><h2>Recent files</h2>{files.length > 0 && <Link href="/files">View all <ArrowRight size={15} /></Link>}</div>
            {sorted.length ? <FileList files={sorted.slice(0, 8)} layout="grid" onDetails={setSelected} />
              : <EmptyState icon={FolderOpen} title="Nothing here yet" text="Drop a file above and it will show up here." />}
          </>
        );
      }}</FilesGate>
      {selected && <FileDetails file={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
