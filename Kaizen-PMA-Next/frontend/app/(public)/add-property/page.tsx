import Link from 'next/link';
import { ArrowRight, Building2, House, UserRound } from 'lucide-react';

const options = [
  { label: 'Owner', path: 'owner', description: 'Publish a property you own.', icon: House },
  { label: 'Property Agent', path: 'agent', description: 'Manage properties on behalf of owners.', icon: UserRound },
  { label: 'Property Developer', path: 'developer', description: 'List existing properties or upcoming developments.', icon: Building2 },
];

export default function AddProperty() {
  return <section className="shell page-section">
    <div className="section-heading"><h1>Add &amp; Manage Property</h1><p>Choose how you want to add a property.</p></div>
    <div className="tile-grid">
      {options.map(({ label, path, description, icon: Icon }) => <article key={path} className="tile">
        <span className="icon-tile"><Icon size={23} /></span>
        <h2>{label}</h2><p>{description}</p>
        <Link href={'/add-property/' + path} className="card-link">Continue as {label} <ArrowRight size={16} /></Link>
      </article>)}
    </div>
  </section>;
}
