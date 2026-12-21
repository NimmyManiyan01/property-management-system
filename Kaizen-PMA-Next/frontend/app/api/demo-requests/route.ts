import { randomUUID } from 'node:crypto';
import { appendFile, mkdir } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { accepts, billing, cities, plans, propertyTypes, roles, topics, trades, type Option } from '@/lib/enquiry-options';

export const runtime = 'nodejs';

const fields = ['firstName', 'lastName', 'email', 'phone', 'city', 'company', 'role', 'propertyType', 'units', 'message', 'topic', 'trade', 'licence', 'plan', 'billing', 'consent'] as const;
type FieldName = typeof fields[number];

/** What each form must send. A missing or unknown kind counts as a demo request. */
const required: Record<string, readonly FieldName[]> = {
  demo: ['firstName', 'email', 'city'],
  property: ['firstName', 'email', 'phone', 'city', 'role', 'propertyType', 'units'],
  contact: ['firstName', 'email', 'topic', 'message'],
  vendor: ['firstName', 'email', 'phone', 'company', 'city', 'trade'],
  newsletter: ['email', 'consent'],
};
const limits: Partial<Record<FieldName, number>> = { firstName: 80, lastName: 80, email: 254, phone: 32, company: 120, licence: 60, message: 600 };
const choices: [FieldName, readonly Option[], string][] = [
  ['city', cities, 'Select a city from the list.'],
  ['role', roles, 'Select your role from the list.'],
  ['propertyType', propertyTypes, 'Select a property type from the list.'],
  ['topic', topics, 'Select a topic from the list.'],
  ['trade', trades, 'Select a service from the list.'],
  ['plan', plans, 'Select a plan from the list.'],
  ['billing', billing, 'Select a billing period from the list.'],
];
const maxBodyBytes = 8 * 1024;

function reply(status: number, body: Record<string, string | boolean>) {
  return Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function POST(request: Request) {
  const origin = request.headers.get('origin');
  const allowedHost = request.headers.get('x-forwarded-host') ?? request.headers.get('host');
  if (origin) {
    try {
      if (new URL(origin).host !== allowedHost) return reply(403, { detail: 'Request origin is not allowed.' });
    } catch {
      return reply(403, { detail: 'Request origin is not allowed.' });
    }
  }

  const declaredSize = Number(request.headers.get('content-length') ?? 0);
  if (declaredSize > maxBodyBytes) return reply(413, { detail: 'The request is too large.' });
  const reader = request.body?.getReader();
  if (!reader) return reply(400, { detail: 'Enter valid form details and try again.' });
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.byteLength;
    if (size > maxBodyBytes) {
      await reader.cancel();
      return reply(413, { detail: 'The request is too large.' });
    }
    chunks.push(value);
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.byteLength;
  }
  const raw = new TextDecoder().decode(bytes);

  let input: Record<string, unknown>;
  try {
    input = JSON.parse(raw);
  } catch {
    return reply(400, { detail: 'Enter valid form details and try again.' });
  }

  if (typeof input.website === 'string' && input.website.trim()) return reply(201, { received: true });
  const kind = typeof input.kind === 'string' && Object.hasOwn(required, input.kind) ? input.kind : 'demo';
  const values = Object.fromEntries(fields.map(field => [field, typeof input[field] === 'string' ? input[field].trim() : ''])) as Record<FieldName, string>;

  if (required[kind].some(field => !values[field]) || fields.some(field => limits[field] !== undefined && values[field].length > limits[field]!)) {
    return reply(400, { detail: 'Complete all required fields using the allowed lengths.' });
  }
  if (values.consent && values.consent !== 'yes') return reply(400, { detail: 'Tick the box to agree to marketing emails.' });
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email)) return reply(400, { detail: 'Enter a valid email address.' });
  if (values.phone && !/^[+\d][\d ()+-]{6,30}$/.test(values.phone)) return reply(400, { detail: 'Enter a valid phone number with country code.' });
  if (values.units && (!/^[1-9]\d{0,5}$/.test(values.units) || Number(values.units) > 100000)) return reply(400, { detail: 'Enter the number of units as a whole number from 1 to 100,000.' });
  const wrong = choices.find(([field, options]) => values[field] && !accepts(options, values[field]));
  if (wrong) return reply(400, { detail: wrong[2] });

  const record = {
    id: randomUUID(),
    submittedAt: new Date().toISOString(),
    kind,
    language: input.language === 'ar' ? 'ar' : 'en',
    ...Object.fromEntries(Object.entries(values).filter(([, value]) => value)),
  };
  const file = process.env.KAIZEN_DEMO_REQUESTS_FILE || resolve(process.cwd(), '..', 'var', 'demo-requests.jsonl');
  try {
    await mkdir(dirname(file), { recursive: true });
    await appendFile(file, JSON.stringify(record) + '\n', { encoding: 'utf8', mode: 0o600 });
  } catch {
    return reply(503, { detail: 'We could not save your request. Please try again shortly.' });
  }

  return reply(201, { received: true, id: record.id });
}
