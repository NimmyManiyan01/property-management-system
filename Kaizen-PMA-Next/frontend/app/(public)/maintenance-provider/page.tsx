import Link from 'next/link';

export default function Provider() {
  return <section className="shell page-section"><div className="panel content-panel">
    <h1>Be a Maintenance Provider</h1>
    <p>Vendor applications will open when the Maintenance Provider module is available.</p>
    <Link href="/" className="btn btn-secondary">Back to home</Link>
  </div></section>;
}
