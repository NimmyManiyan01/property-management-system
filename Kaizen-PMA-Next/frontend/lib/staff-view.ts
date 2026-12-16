import { timingSafeEqual } from 'node:crypto';
import { headers } from 'next/headers';
import { notFound } from 'next/navigation';

export async function requireStaffView(): Promise<void> {
  const key = process.env.KAIZEN_STAFF_GATE_KEY ?? '';
  const supplied = (await headers()).get('x-kaizen-private-view') ?? '';
  const expected = Buffer.from(key);
  const actual = Buffer.from(supplied);
  if (!/^[a-f0-9]{64}$/.test(key) || expected.length !== actual.length
      || !timingSafeEqual(expected, actual)) {
    notFound();
  }
}
