import Image from 'next/image';
import Link from 'next/link';
import { ArrowRight, Building2, MapPin, ShieldCheck, Wrench } from 'lucide-react';
import { demoPortfolio } from '@/components/operations/demo-photos';
import './front-page.css';

const workflows = [
  { title: 'Property Explorer', icon: MapPin, detail: 'Discover published properties in Qatar and the UAE.', href: '/properties', action: 'Explore properties' },
  { title: 'List a property', icon: Building2, detail: 'Choose the owner, property agent, or developer workflow.', href: '/add-property', action: 'Add & manage property' },
  { title: 'Maintenance services', icon: Wrench, detail: 'Find out how to join Kaizen as a maintenance provider.', href: '/maintenance-provider', action: 'Provider access' },
];

export default function Home() {
  const heroPhoto = demoPortfolio[0];

  return <>
    <section className="front-hero">
      <Image src={heroPhoto.photo} alt="" fill sizes="100vw" preload unoptimized className="front-hero-bg" />
      <div className="shell front-hero-inner">
        <div className="front-hero-copy">
          <p className="front-kicker"><MapPin size={17} aria-hidden="true" /> Qatar &amp; UAE property operations</p>
          <h1>Intelligent property management.<br /><em>Simplified.</em></h1>
          <p>Find and manage properties, coordinate maintenance, and keep your property activity in one place.</p>
          <div className="button-row">
            <Link href="/properties" className="btn btn-gold">
              Explore properties <ArrowRight size={18} aria-hidden="true" />
            </Link>
            <a href="#platform" className="btn front-hero-secondary">Explore the platform</a>
          </div>
        </div>

        <div className="front-hero-samples" aria-label="Sample property portfolio">
          {demoPortfolio.slice(0, 2).map(property => (
            <a key={property.title} href="#portfolio" className="front-sample">
              <Image src={property.photo} alt="" width={96} height={72} unoptimized />
              <span><small>{property.district} · Demo</small><strong>{property.title}</strong></span>
            </a>
          ))}
        </div>
        <a className="front-credit" href={heroPhoto.source}>{heroPhoto.credit}</a>
      </div>
    </section>

    <section id="platform" className="front-section section-tint">
      <div className="shell">
        <header className="front-heading">
          <p className="eyebrow">Platform</p>
          <h2>Start with the work you need to do</h2>
        </header>
        <div className="tile-grid">
          {workflows.map(({ title, icon: Icon, detail, href, action }) => (
            <article className="tile front-workflow" key={title}>
              <span className="icon-tile"><Icon size={23} aria-hidden="true" /></span>
              <h3>{title}</h3><p>{detail}</p>
              <Link href={href} className="card-link">{action} <ArrowRight size={16} aria-hidden="true" /></Link>
            </article>
          ))}
        </div>
      </div>
    </section>

    <section id="portfolio" className="shell front-section">
      <header className="front-heading">
        <p className="eyebrow">Demo portfolio</p>
        <h2>Across Doha, Lusail, and Dubai</h2>
        <p>Fictional sample properties shown with photos of their surrounding areas.</p>
      </header>
      <div className="front-portfolio">
        {demoPortfolio.map(property => (
          <article className="front-property" key={property.title}>
            <div className="front-property-picture">
              <Image src={property.photo} alt="" fill unoptimized />
            </div>
            <div className="front-property-content">
              <span className="front-location"><MapPin size={15} aria-hidden="true" /> {property.district}</span>
              <h3>{property.title}</h3>
              <small><a href={property.source}>{property.credit}</a> · <a href={property.license}>License</a></small>
            </div>
          </article>
        ))}
      </div>
    </section>

    <section className="shell front-section front-cta-space">
      <div className="cta-panel">
        <div>
          <p className="front-kicker"><ShieldCheck size={17} aria-hidden="true" /> Customer access</p>
          <h2>Ready to open your account?</h2>
          <p>Register to explore listings and choose your property workflow.</p>
        </div>
        <Link href="/signup" className="btn btn-gold">
          Create an account <ArrowRight size={17} aria-hidden="true" />
        </Link>
      </div>
    </section>
  </>;
}