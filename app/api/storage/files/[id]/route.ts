import { ID_PATTERN } from "@/lib/files";
import { fail, guard, json } from "@/lib/server/http";
import { findFile } from "@/lib/server/storage";

export const dynamic = "force-dynamic";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await guard(req);
  if (denied) return denied;
  const { id } = await params;
  if (!ID_PATTERN.test(id)) return fail("Invalid file id.", 400);
  try {
    const found = await findFile(id);
    return found?.file ? json({ file: found.file }) : fail("File not found.", 404);
  } catch (error) {
    console.error("lookup failed", error);
    return fail("Could not reach storage.", 502);
  }
}
