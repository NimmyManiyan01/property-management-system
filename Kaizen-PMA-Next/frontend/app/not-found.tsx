import Link from 'next/link';

export default function NotFound() {
  return <main className="shell page-section"><div className="panel">
    <h1>Page not found</h1><p>The requested page is unavailable.</p>
    <Link href="/" className="btn btn-primary">Back to home</Link>
  </div></main>;
}
