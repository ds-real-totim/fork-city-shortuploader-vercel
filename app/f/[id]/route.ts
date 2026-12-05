import { NextResponse } from "next/server";
import { ID_PATTERN } from "@/lib/files";
import { storageConfigured } from "@/lib/server/config";
import { findFile } from "@/lib/server/storage";

export const dynamic = "force-dynamic";

/** Public, extension-free share link. The random 128-bit id is the capability. */
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const text = (message: string, status: number) => new NextResponse(message, { status });
  if (!ID_PATTERN.test(id)) return text("File not found.", 404);
  if (!storageConfigured()) return text("Storage is not configured.", 503);
  try {
    const found = await findFile(id);
    if (!found?.file) return text("File not found.", 404);
    const download = new URL(req.url).searchParams.has("download");
    const res = NextResponse.redirect(download ? found.downloadUrl : found.file.url, 307);
    res.headers.set("Cache-Control", "no-store");
    return res;
  } catch (error) {
    console.error("share link failed", error);
    return text("Storage is unavailable.", 502);
  }
}
