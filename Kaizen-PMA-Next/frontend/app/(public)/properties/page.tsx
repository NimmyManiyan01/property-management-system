import type { Metadata } from 'next';
import { Explorer } from '@/components/properties';

export const metadata: Metadata = { title: 'Properties' };

export default function Page() {
  return <Explorer />;
}
