import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { AddPropertyRolePage } from '@/components/info-pages';

export const metadata: Metadata = { title: 'Add a Property' };

export default async function Page({ params }: { params: Promise<{ role: string }> }) {
  const { role } = await params;
  if (role !== 'owner' && role !== 'agent' && role !== 'developer') notFound();
  return <AddPropertyRolePage role={role} />;
}
