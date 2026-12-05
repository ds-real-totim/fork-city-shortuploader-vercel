"use client";

import { useEffect, useState } from "react";

function validDestination(value) {
  const trimmed = value.trim();
  if (!trimmed || trimmed === "about:blank") return "about:blank";

  const withProtocol = /^https?:\\/\\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(withProtocol);

  if (!["http:", "https:"].includes(parsed.protocol)) {
    throw new Error("Only HTTP and HTTPS URLs are supported.");
  }

  return parsed.href;
}

export default function ViewerPage() {
  const [url, setUrl] = useState("about:blank");
  const [current, setCurrent] = useState("about:blank");
  const [frameKey, setFrameKey] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const initial = params.get("url") || "about:blank";

    try {
      const safe = validDestination(initial);
      setUrl(safe);
      setCurrent(safe);
    } catch {
      setError("The URL in this link is invalid.");
    }
  }, []);

  function navigate() {
    try {
      const destination = validDestination(url);
      setError("");
      setUrl(destination);
      setCurrent(destination);
      setFrameKey(value => value + 1);
      window.history.replaceState(
        {},
        "",
        `/viewer?url=${encodeURIComponent(destination)}`
      );
    } catch (err) {
      setError(err.message || "Invalid URL.");
    }
  }

  return (
    <main className="viewer-shell">
      <header className="viewer-nav">
        <a className="brand" href="/">
          <span className="brand-mark">P</span>
          <span>PageManager</span>
        </a>
        <a className="back-link" href="/">← Dashboard</a>
      </header>

      <section className="viewer-controls">
        <div>
          <div className="eyebrow">PAGE VIEWER</div>
          <h1>Subpage</h1>
          <p className="muted">Enter a destination and select Go to load it.</p>
        </div>
        <div className="address-controls">
          <div className="address-input">
            <span>↗</span>
            <input
              value={url}
              onChange={event => setUrl(event.target.value)}
              onKeyDown={event => event.key === "Enter" && navigate()}
              aria-label="Subpage URL"
              placeholder="https://example.com or about:blank"
            />
          </div>
          <button className="button primary" onClick={navigate}>Go</button>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
      </section>

      <div className="frame-toolbar">
        <span className="secure-dot" />
        <span className="current-url">{current}</span>
        <button className="reload" onClick={() => setFrameKey(value => value + 1)}>↻ Reload</button>
      </div>

      <iframe
        key={frameKey}
        className="page-frame"
        src={current}
        title="Subpage content"
        referrerPolicy="no-referrer"
        sandbox="allow-forms allow-scripts allow-same-origin allow-popups"
      />
      <p className="frame-note">
        Some websites prevent embedding in a frame. If one does not load, open it in a new tab instead.
      </p>
    </main>
  );
}
