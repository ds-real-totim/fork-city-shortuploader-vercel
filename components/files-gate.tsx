"use client";
import { CloudOff } from "lucide-react";
import type { StoredFile } from "@/lib/files";
import { useApp } from "./providers";
import { EmptyState } from "./ui";

/** Shared loading and error states for views that need the file list. */
export function FilesGate({ children }: { children: (files: StoredFile[]) => React.ReactNode }) {
  const { files, filesError, refreshFiles, session } = useApp();
  if (!session?.storageConfigured) return <EmptyState icon={CloudOff} title="Storage not connected" text="Connect a Vercel Blob store to see your files. The README explains how." />;
  if (filesError && !files) return <EmptyState icon={CloudOff} title="Couldn’t load files" text={filesError}><button className="btn primary" onClick={() => void refreshFiles()}>Retry</button></EmptyState>;
  if (!files) return <div className="file-grid" aria-label="Loading files">{[0, 1, 2, 3].map((i) => <div key={i} className="skeleton" />)}</div>;
  return <>{children(files)}</>;
}
