// Pure helpers shared by client, server and tests.
export type Category = "image" | "video" | "audio" | "pdf" | "document" | "sheet" | "code" | "archive" | "other";

export const CATEGORY_LABEL: Record<Category, string> = {
  image: "Image", video: "Video", audio: "Audio", pdf: "PDF document", document: "Document",
  sheet: "Spreadsheet", code: "Code", archive: "Archive", other: "File",
};

const GROUPS: Partial<Record<Category, string>> = {
  image: "png jpg jpeg gif webp avif svg bmp ico heic tif tiff",
  video: "mp4 webm mov mkv avi m4v",
  audio: "mp3 wav ogg m4a flac aac opus",
  pdf: "pdf",
  document: "doc docx txt md rtf odt ppt pptx key pages",
  sheet: "xls xlsx csv tsv ods numbers",
  code: "js ts jsx tsx json html css py java c cpp h cs go rs rb php sh xml yml yaml sql",
  archive: "zip rar 7z tar gz bz2 xz tgz",
};

function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot > 0 && dot < name.length - 1 ? name.slice(dot + 1).toLowerCase() : "";
}

/** Visual name only: removes the final extension. Never use for storage or downloads. */
export function displayName(name: string): string {
  const ext = extensionOf(name);
  return ext ? name.slice(0, -(ext.length + 1)) : name;
}

export function categoryOf(name: string): Category {
  const ext = extensionOf(name);
  if (ext) for (const [cat, list] of Object.entries(GROUPS)) if (list.split(" ").includes(ext)) return cat as Category;
  return "other";
}

export type PreviewKind = "image" | "video" | "audio" | "frame" | null;

export function previewKind(name: string): PreviewKind {
  const ext = extensionOf(name);
  const cat = categoryOf(name);
  if (cat === "image") return ["heic", "tif", "tiff"].includes(ext) ? null : "image";
  if (cat === "video") return ["mp4", "webm", "m4v", "mov"].includes(ext) ? "video" : null;
  if (cat === "audio") return "audio";
  if (cat === "pdf" || ["txt", "md", "csv", "json"].includes(ext)) return "frame";
  return null;
}

/** Makes a name safe as a Blob path segment while keeping it recognisable. */
export function sanitizeName(raw: string): string {
  let name = raw.normalize("NFC").replace(/[\u0000-\u001f\u007f\\/?#%]+/g, "_").trim();
  if (/^\.+$/.test(name) || !name) name = "file";
  if (name.length > 180) {
    const ext = extensionOf(name);
    const tail = ext && ext.length <= 16 ? name.slice(-(ext.length + 1)) : "";
    name = name.slice(0, 180 - tail.length) + tail;
  }
  return name;
}

export const ID_PATTERN = /^[a-f0-9]{32}$/;

export function parsePathname(pathname: string): { id: string; name: string } | null {
  const m = /^files\/([a-f0-9]{32})\/([^/]+)$/.exec(pathname);
  if (!m || sanitizeName(m[2]) !== m[2]) return null;
  return { id: m[1], name: m[2] };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = bytes / 1024, i = 0;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v >= 100 ? Math.round(v) : v.toFixed(1)} ${units[i]}`;
}

export function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric", year: "numeric" });
}

export type StoredFile = { id: string; name: string; url: string; size: number; uploadedAt: string };
