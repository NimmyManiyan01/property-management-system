 'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { motion, useReducedMotion } from 'framer-motion';
import { DemoEnquiryForm } from '@/components/demo-enquiry-form';
import { LandingBackdrop } from '@/components/landing-backdrop';
import { LandingFaq } from '@/components/landing-faq';
import { OperationsIntelligence } from '@/components/operations-intelligence';
import { GovernanceFaq } from '@/components/governance-faq';
import { PricingPlans, type PlanChoice } from '@/components/pricing-plans';
import { SignatureAssets } from '@/components/signature-assets';
import { WorkspaceEngine } from '@/components/workspace-engine';
import './front-page.css';
import './landing-stage.css';
import '@/components/gold-button.css';
import './landing-layout.css';

const metrics = [['12', 'Dubai Portfolios'], ['420', 'Managed Units'], ['5', 'Workspaces'], ['AED', 'UAE Dirham']] as const;

export default function Home() {
  const [language, setLanguage] = useState<'en' | 'ar'>('en');
  const [choice, setChoice] = useState<PlanChoice | null>(null);
  const reduceMotion = useReducedMotion();
  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get('lang');
    setLanguage(requested === 'ar' || (requested !== 'en' && window.localStorage.getItem('kaizen-language') === 'ar') ? 'ar' : 'en');
    const syncLanguage = (event: Event) => setLanguage((event as CustomEvent<'en' | 'ar'>).detail);
    window.addEventListener('kaizen-language-change', syncLanguage);
    return () => window.removeEventListener('kaizen-language-change', syncLanguage);
  }, []);
  const arabic = language === 'ar';
  const copy = arabic ? {
    kicker: 'عمليات العقارات السكنية · قطر ودبي', first: 'كايزن: إدارة ذكية', second: 'للعقارات.', simplified: 'ببساطة.',
    lede: 'منصة ذكية لإدارة العقارات والملاك والمستأجرين والتأجير والصيانة والوثائق والأداء المالي في قطر ودبي.', explore: 'استكشف المنصة', demo: 'طلب عرض توضيحي', started: 'ابدأ الآن',
    labels: ['محافظ دبي', 'الوحدات المُدارة', 'مساحات العمل', 'الدرهم الإماراتي'], footnote: 'مرسى دبي، وسط المدينة، نخلة جميرا وخليج الأعمال · صلاحيات RBAC · دفتر أستاذ موحد بالدرهم الإماراتي',
  } : {
    kicker: 'Residential Property Operations · Qatar & Dubai', first: 'Kaizen: Intelligent', second: 'Property Management.', simplified: 'Simplified.',
    lede: 'One intelligent platform to manage properties, owners, tenants, leasing, maintenance, documents, and financial performance across Qatar and Dubai.', explore: 'Explore Platform', demo: 'Request a Demo', started: 'Get Started',
    labels: ['Dubai Portfolios', 'Managed Units', 'Workspaces', 'UAE Dirham'], footnote: 'Dubai Marina, Downtown, Palm Jumeirah & Business Bay · Strict RBAC · Unified AED Ledger',
  };
  return <div className="landing-page">
    <div className="landing-stage">
    <div className="landing-opening">
    <LandingBackdrop />
    <motion.section className="landing-hero" initial={reduceMotion ? false : { opacity: 0, y: 18 }} whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.16 }} transition={{ duration: reduceMotion ? 0 : 0.65, ease: 'easeOut' }}>
      <div className="landing-glow" aria-hidden="true" />
      <div className="landing-shell landing-hero-grid">
        <div className="landing-hero-copy">
          <p className="landing-kicker"><span className="kicker-dot" /> {copy.kicker}</p>
          <h1>{copy.first}<br />{copy.second} <span>{copy.simplified}</span></h1>
          <p className="landing-lede">{arabic ? copy.lede : <>One intelligent platform to manage properties, owners, tenants,{' '}<br />leasing, maintenance, documents, and financial performance{' '}<br />across Qatar and Dubai.</>}</p>
          <div className="landing-actions"><a href="#platform" className="landing-btn landing-btn-primary">{copy.explore} <ArrowRight size={17} /></a><a href="#demo" className="landing-btn landing-btn-secondary">{copy.demo}</a><Link href="/login?mode=register" className="landing-btn landing-btn-secondary">{copy.started} <ChevronRight size={16} /></Link></div>
        </div>
      </div>
      <div className="landing-shell metrics-panel" aria-label="Illustrative platform metrics">
        {metrics.map(([value], index) => <div className="metric" key={value}><strong>{value}</strong><span>{copy.labels[index]}</span></div>)}
        <p className="metrics-footnote">{copy.footnote} <span>·</span> <small>{arabic ? 'بيانات توضيحية' : 'Illustrative demo data'}</small></p>
      </div>
    </motion.section>

    </div>

    <motion.section id="platform" className="landing-section landing-platform" initial={reduceMotion ? false : { opacity: 0, y: 18 }} whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.16 }} transition={{ duration: reduceMotion ? 0 : 0.65, ease: 'easeOut' }}><div className="landing-shell">
      <WorkspaceEngine arabic={arabic} />
    </div></motion.section>

    </div>

    <OperationsIntelligence arabic={arabic} />

    <motion.section id="portfolio" className="landing-section assets-section" initial={reduceMotion ? false : { opacity: 0, y: 18 }} whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.05 }} transition={{ duration: reduceMotion ? 0 : 0.65, ease: 'easeOut' }}><SignatureAssets arabic={arabic} /></motion.section>

    <div className="pricing-stage">
    <motion.section id="pricing" className="landing-section pricing-section" initial={reduceMotion ? false : { opacity: 0, y: 18 }} whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.16 }} transition={{ duration: reduceMotion ? 0 : 0.65, ease: 'easeOut' }}><div className="landing-shell"><div className="center-intro"><h2>{arabic ? 'خطط للمحافظ الفردية والمجموعات الإقليمية.' : 'Structured for Single Portfolios and Regional Groups.'}</h2><p>{arabic ? 'أسعار واضحة وثابتة لعمليات العقارات السكنية في دبي، والفوترة بالدرهم.' : 'Transparent, predictable pricing built around Dubai residential operations with AED billing.'}</p></div><PricingPlans arabic={arabic} onChoose={setChoice} /></div></motion.section>
    <motion.section className="landing-section governance-section" initial={reduceMotion ? false : { opacity: 0, y: 18 }} whileInView={reduceMotion ? undefined : { opacity: 1, y: 0 }} viewport={{ once: true, amount: 0.16 }} transition={{ duration: reduceMotion ? 0 : 0.65, ease: 'easeOut' }}><div className="landing-shell governance-grid"><GovernanceFaq arabic={arabic} /><DemoEnquiryForm arabic={arabic} choice={choice} onClear={() => setChoice(null)} /></div></motion.section>
    </div>
    <LandingFaq arabic={arabic} />
  </div>;
}
