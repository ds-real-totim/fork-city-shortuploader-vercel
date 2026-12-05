import { put } from "@vercel/blob";
import { randomUUID } from "node:crypto";

export const runtime = "nodejs";

const MAX_FILE_SIZE = 4 * 1024 * 1024;

export async function POST(request) {
  try {
    const form = await request.formData();
    const file = form.get("file");

    if (!file || typeof file === "string") {
      return Response.json({ error: "No file provided." }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return Response.json({ error: "Maximum file size is 4 MB." }, { status: 413 });
    }

    const id = randomUUID().replaceAll("-", "");
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 120) || "upload";
    const pathname = `${id}/${safeName}`;

    const blob = await put(pathname, file, {
      access: "public",
      addRandomSuffix: false,
      contentType: file.type || "application/octet-stream"
    });

    return Response.json({
      success: true,
      id,
      name: safeName,
      url: `/api/storage/${id}/${encodeURIComponent(safeName)}`,
      blobUrl: blob.url
    });
  } catch (error) {
    console.error("Blob upload failed:", error);
    return Response.json({ error: "Upload failed. Check your Blob configuration." }, { status: 500 });
  }
}
