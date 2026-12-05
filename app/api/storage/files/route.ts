import { del } from "@vercel/blob";
import { ID_PATTERN } from "@/lib/files";
import { fail, guard, json } from "@/lib/server/http";
import { findFile, listFiles } from "@/lib/server/storage";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  try {
    return json(await listFiles());
  } catch (error) {
    console.error("list failed", error);
    return fail("Could not load your files from storage.", 502);
  }
}

export async function DELETE(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const body = await req.json().catch(() => null);
  const ids: unknown = body?.ids;
  if (!Array.isArray(ids) || !ids.length || ids.length > 100 || !ids.every((i) => typeof i === "string" && ID_PATTERN.test(i)))
    return fail("Provide between 1 and 100 valid file ids.", 400);
  try {
    const found = await Promise.all((ids as string[]).map(findFile));
    const urls = found.flatMap((f) => (f?.file ? [f.file.url] : []));
    if (!urls.length) return fail("File not found.", 404);
    await del(urls);
    return json({ deleted: urls.length });
  } catch (error) {
    console.error("delete failed", error);
    return fail("Could not delete from storage.", 502);
  }
}
