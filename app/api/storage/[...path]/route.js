import { list } from "@vercel/blob";

export const runtime = "nodejs";

export async function GET(_request, { params }) {
  try {
    const { path } = await params;

    if (!Array.isArray(path) || path.length !== 2) {
      return Response.json({ error: "Invalid storage path." }, { status: 400 });
    }

    const [id, encodedName] = path;
    if (!/^[a-f0-9]{32}$/.test(id)) {
      return Response.json({ error: "Invalid storage ID." }, { status: 400 });
    }

    const filename = decodeURIComponent(encodedName);
    if (!filename || filename.includes("/") || filename.includes("\\\\")) {
      return Response.json({ error: "Invalid filename." }, { status: 400 });
    }

    const pathname = `${id}/${filename}`;
    const result = await list({ prefix: pathname, limit: 20 });
    const blob = result.blobs.find(item => item.pathname === pathname);

    if (!blob) {
      return Response.json({ error: "File not found." }, { status: 404 });
    }

    return Response.redirect(blob.url, 302);
  } catch (error) {
    console.error("Blob lookup failed:", error);
    return Response.json({ error: "Could not retrieve file." }, { status: 500 });
  }
}
