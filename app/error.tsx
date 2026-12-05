"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return <div className="empty"><h3>Something went wrong</h3><p>An unexpected error occurred.</p><div className="actions"><button className="btn primary" onClick={reset}>Try again</button></div></div>;
}
