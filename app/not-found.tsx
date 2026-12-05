import Link from "next/link";

export default function NotFound() {
  return <div className="empty"><h3>Page not found</h3><p>That address doesn’t exist.</p><div className="actions"><Link className="btn primary" href="/">Back to dashboard</Link></div></div>;
}
