import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SolutionPage } from '@/components/solutions';

/** Keys match the entries in components/solutions. */
const titles: Record<string, string> = {
  'company-administrators': 'Company Administrators',
  'property-agents': 'Property Agents',
  'property-owners': 'Property Owners',
  tenants: 'Tenants',
  'maintenance-providers': 'Maintenance Providers',
};
type Props = { params: Promise<{ role: string }> };

export const generateStaticParams = () => Object.keys(titles).map(role => ({ role }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { role } = await params;
  return Object.hasOwn(titles, role) ? { title: `Kaizen for ${titles[role]}` } : {};
}

export default async function Page({ params }: Props) {
  const { role } = await params;
  if (!Object.hasOwn(titles, role)) notFound();
  return <SolutionPage role={role} />;
}
