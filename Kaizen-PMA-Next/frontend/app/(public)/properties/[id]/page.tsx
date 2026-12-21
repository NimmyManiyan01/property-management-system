import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { SamplePropertyPage } from '@/components/properties';
import { sampleProperties } from '@/lib/sample-properties';

type Props = { params: Promise<{ id: string }> };

async function find({ params }: Props) {
  const { id } = await params;
  return sampleProperties.find(property => property.id === id);
}

export const generateStaticParams = () => sampleProperties.map(({ id }) => ({ id }));

export async function generateMetadata(props: Props): Promise<Metadata> {
  return { title: (await find(props))?.name.en };
}

export default async function Page(props: Props) {
  const property = await find(props);
  if (!property) notFound();
  return <SamplePropertyPage id={property.id} />;
}
