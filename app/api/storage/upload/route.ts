import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { parsePathname } from "@/lib/files";
import { maxUploadBytes } from "@/lib/server/config";
import { fail, guard, json } from "@/lib/server/http";

/** Issues short-lived, path-scoped tokens so browsers upload straight to Vercel Blob. */
export async function POST(req: Request) {
  const denied = await guard(req);
  if (denied) return denied;
  const body = (await req.json().catch(() => null)) as HandleUploadBody | null;
  if (body?.type !== "blob.generate-client-token") return fail("Invalid upload request.", 400);
  try {
    return json(await handleUpload({
      request: req,
      body,
      onBeforeGenerateToken: async (pathname) => {
        if (!parsePathname(pathname)) throw new Error("invalid pathname");
        return {
          maximumSizeInBytes: maxUploadBytes(),
          addRandomSuffix: false, // the random id folder already makes paths unique
          allowOverwrite: false,
          validUntil: Date.now() + 60 * 60_000,
        };
      },
    }));
  } catch (error) {
    console.error("upload token failed", error);
    return fail("Upload could not be authorised.", 400);
  }
}
