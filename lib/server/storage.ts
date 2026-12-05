import { list, type ListBlobResultBlob } from "@vercel/blob";
import { parsePathname, type StoredFile } from "@/lib/files";

function toFile(blob: ListBlobResultBlob): StoredFile | null {
  const parsed = parsePathname(blob.pathname);
  return parsed && { ...parsed, url: blob.url, size: blob.size, uploadedAt: new Date(blob.uploadedAt).toISOString() };
}

const MAX_PAGES = 10;

export async function listFiles() {
  const files: StoredFile[] = [];
  let cursor: string | undefined;
  for (let page = 0; page < MAX_PAGES; page++) {
    const res = await list({ prefix: "files/", limit: 1000, cursor });
    for (const blob of res.blobs) { const f = toFile(blob); if (f) files.push(f); }
    cursor = res.hasMore ? res.cursor : undefined;
    if (!cursor) break;
  }
  return { files, truncated: Boolean(cursor) };
}

export async function findFile(id: string) {
  const res = await list({ prefix: `files/${id}/`, limit: 1 });
  const blob = res.blobs[0];
  return blob ? { file: toFile(blob), downloadUrl: blob.downloadUrl } : null;
}
