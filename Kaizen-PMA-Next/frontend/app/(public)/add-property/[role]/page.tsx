import { notFound } from 'next/navigation';
import { PropertyEntry } from '@/components/properties';

const titles = { owner: 'Owner', agent: 'Property Agent', developer: 'Property Developer' };

export default async function RolePage({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params;
  if (role !== 'owner' && role !== 'agent' && role !== 'developer') notFound();

  return <section className="shell page-section">
    <div className="section-heading"><h1>Add property as {titles[role]}</h1></div>
    <PropertyEntry role={role} />
  </section>;
}
