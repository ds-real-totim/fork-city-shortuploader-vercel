"use client";

import { useState } from "react";

export default function Home() {
  const [url, setUrl] = useState("about:blank");
  const [files, setFiles] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState("");

  async function uploadFiles(event) {
    const selected = Array.from(event.target.files || []);
    if (!selected.length) return;

    setUploading(true);
    setMessage("");

    try {
      const uploaded = [];

      for (const file of selected) {
        const form = new FormData();
        form.append("file", file);

        const response = await fetch("/api/storage/upload", {
          method: "POST",
          body: form
        });

        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Upload failed");
        uploaded.push(data);
      }

      setFiles(old => [...uploaded, ...old]);
      setMessage(`${uploaded.length} file(s) uploaded successfully.`);
    } catch (error) {
      setMessage(error.message || "Upload failed.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  function openViewer() {
    let destination = url.trim();

    if (!destination || destination === "about:blank") {
      destination = "about:blank";
    } else {
      if (!/^https?:\\/\\//i.test(destination)) destination = `https://${destination}`;

      try {
        const parsed = new URL(destination);
        if (!["http:", "https:"].includes(parsed.protocol)) throw new Error();
        destination = parsed.href;
      } catch {
        setMessage("Enter a valid HTTP or HTTPS URL, or about:blank.");
        return;
      }
    }

    window.location.href = `/viewer?url=${encodeURIComponent(destination)}`;
  }

  async function copyUrl(path) {
    try {
      await navigator.clipboard.writeText(`${window.location.origin}${path}`);
      setMessage("Storage URL copied.");
    } catch {
      setMessage("Could not copy the URL. You can select and copy it manually.");
    }
  }

  return (
    <main className="shell">
      <nav className="navbar">
        <a className="brand" href="/">
          <span className="brand-mark">P</span>
          <span>PageManager</span>
        </a>
        <span className="online"><i /> Ready to use</span>
      </nav>

      <section className="hero">
        <div className="eyebrow">YOUR WORKSPACE</div>
        <h1>Everything in one place.</h1>
        <p>Manage a subpage destination and upload files to your storage.</p>
      </section>

      <section className="cards">
        <article className="panel">
          <div className="panel-icon purple">↗</div>
          <h2>Subpage editor</h2>
          <p className="muted">Choose what appears inside your page viewer.</p>
          <label htmlFor="destination">Destination URL</label>
          <input
            id="destination"
            className="text-input"
            value={url}
            onChange={event => setUrl(event.target.value)}
            onKeyDown={event => event.key === "Enter" && openViewer()}
            placeholder="https://example.com or about:blank"
          />
          <button className="button primary" onClick={openViewer}>Open subpage <span>→</span></button>
          <p className="hint">Only HTTP and HTTPS destinations are accepted, plus about:blank.</p>
        </article>

        <article className="panel">
          <div className="panel-icon blue">↑</div>
          <h2>File storage</h2>
          <p className="muted">Upload files to your connected Vercel Blob store.</p>
          <label className="dropzone">
            <span className="upload-symbol">＋</span>
            <strong>{uploading ? "Uploading…" : "Choose files to upload"}</strong>
            <small>Up to 4 MB per file with this demo endpoint</small>
            <input type="file" multiple hidden disabled={uploading} onChange={uploadFiles} />
          </label>
        </article>
      </section>

      {message && <div className="notice" role="status">{message}</div>}

      <section className="panel file-panel">
        <div className="file-heading">
          <div>
            <h2>Your uploads</h2>
            <p className="muted">Files uploaded during this dashboard session.</p>
          </div>
          <span className="count">{files.length} files</span>
        </div>

        {files.length === 0 ? (
          <div className="empty">
            <span>▤</span>
            <strong>No uploads yet</strong>
            <p>Your uploaded files will appear here.</p>
          </div>
        ) : (
          <div className="file-list">
            {files.map(file => (
              <div className="file-row" key={file.id}>
                <span className="file-symbol">▤</span>
                <div className="file-info">
                  <strong>{file.name}</strong>
                  <a href={file.url} target="_blank" rel="noreferrer">{file.url}</a>
                </div>
                <button className="button secondary" onClick={() => copyUrl(file.url)}>Copy URL</button>
              </div>
            ))}
          </div>
        )}
      </section>

      <footer>PageManager <span>·</span> Built for Vercel</footer>
    </main>
  );
}
