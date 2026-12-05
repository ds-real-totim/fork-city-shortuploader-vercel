"use client";
import Link from "next/link";
import { Dropzone, UploadQueue } from "@/components/dropzone";
import { PageHeader } from "@/components/ui";

export default function UploadPage() {
  return (
    <>
      <PageHeader title="Upload" subtitle="Files go directly from your browser to Vercel Blob."><Link className="btn" href="/files">Go to files</Link></PageHeader>
      <Dropzone />
      <UploadQueue />
      <p className="note">Uploaded files are stored in a public Blob store: anyone who has a file’s link can open it. Don’t upload secrets.</p>
    </>
  );
}
