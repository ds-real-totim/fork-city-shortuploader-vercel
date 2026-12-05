"use client";
import Link from "next/link";
import { useState } from "react";
import { FolderOpen, LayoutGrid, List, RefreshCw, Search, SearchX, UploadCloud } from "lucide-react";
import { FileDetails } from "@/components/file-actions";
import { FileList } from "@/components/file-list";
import { FilesGate } from "@/components/files-gate";
import { useApp } from "@/components/providers";
import { EmptyState, PageHeader } from "@/components/ui";
import { CATEGORY_LABEL, categoryOf, displayName, type Category, type StoredFile } from "@/lib/files";

const SORTS: Record<string, { label: string; fn: (a: StoredFile, b: StoredFile) => number }> = {
  newest: { label: "Newest first", fn: (a, b) => b.uploadedAt.localeCompare(a.uploadedAt) },
  oldest: { label: "Oldest first", fn: (a, b) => a.uploadedAt.localeCompare(b.uploadedAt) },
  name: { label: "Name A–Z", fn: (a, b) => displayName(a.name).localeCompare(displayName(b.name), undefined, { numeric: true }) },
  nameDesc: { label: "Name Z–A", fn: (a, b) => displayName(b.name).localeCompare(displayName(a.name), undefined, { numeric: true }) },
  largest: { label: "Largest first", fn: (a, b) => b.size - a.size },
  smallest: { label: "Smallest first", fn: (a, b) => a.size - b.size },
};

export default function FilesPage() {
  const { refreshFiles, truncated, filesError, session } = useApp();
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState("newest");
  const [type, setType] = useState<Category | "all">("all");
  const [layout, setLayout] = useState<"grid" | "list">("grid");
  const [selected, setSelected] = useState<StoredFile | null>(null);
  const [spinning, setSpinning] = useState(false);

  return (
    <>
      <PageHeader title="Files" subtitle="Search, share and manage everything you’ve uploaded.">
        <button className="btn" disabled={!session?.storageConfigured || spinning} onClick={async () => { setSpinning(true); await refreshFiles(); setSpinning(false); }}><RefreshCw size={16} className={spinning ? "spin" : ""} />Refresh</button>
        <Link className="btn primary" href="/upload"><UploadCloud size={16} />Upload</Link>
      </PageHeader>
      <div className="toolbar">
        <label className="search"><Search size={17} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search files" aria-label="Search files" type="search" /></label>
        <select className="input" aria-label="Filter by type" value={type} onChange={(e) => setType(e.target.value as Category | "all")}>
          <option value="all">All types</option>
          {Object.entries(CATEGORY_LABEL).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <select className="input" aria-label="Sort files" value={sort} onChange={(e) => setSort(e.target.value)}>
          {Object.entries(SORTS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
        </select>
        <div className="segmented" role="group" aria-label="Layout">
          <button className={layout === "grid" ? "active" : ""} aria-pressed={layout === "grid"} aria-label="Grid view" onClick={() => setLayout("grid")}><LayoutGrid size={16} /></button>
          <button className={layout === "list" ? "active" : ""} aria-pressed={layout === "list"} aria-label="List view" onClick={() => setLayout("list")}><List size={16} /></button>
        </div>
      </div>
      {truncated && <div className="banner">Showing the first 10,000 files.</div>}
      {filesError && <div className="banner">{filesError}</div>}
      <FilesGate>{(files) => {
        if (!files.length) return <EmptyState icon={FolderOpen} title="No files yet" text="Upload your first file to get started."><Link className="btn primary" href="/upload">Upload files</Link></EmptyState>;
        const q = query.trim().toLocaleLowerCase();
        const shown = files.filter((f) => (type === "all" || categoryOf(f.name) === type) && displayName(f.name).toLocaleLowerCase().includes(q)).sort(SORTS[sort].fn);
        if (!shown.length) return <EmptyState icon={SearchX} title="No matches" text="Try a different search or filter."><button className="btn" onClick={() => { setQuery(""); setType("all"); }}>Clear filters</button></EmptyState>;
        return <><p className="count">{shown.length} {shown.length === 1 ? "file" : "files"}</p><FileList files={shown} layout={layout} onDetails={setSelected} /></>;
      }}</FilesGate>
      {selected && <FileDetails file={selected} onClose={() => setSelected(null)} />}
    </>
  );
}
