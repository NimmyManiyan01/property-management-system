import { request } from '@/lib/api';

export const modules = {
  'property-advertising': {
    title: 'Advertising & AI Marketing',
    ar: 'الإعلانات والتسويق',
    kinds: ['LISTING_REVIEW', 'CAMPAIGN', 'VACANCY'],
  },
  'legal-compliance': {
    title: 'Legal & Compliance',
    ar: 'الشؤون القانونية والامتثال',
    kinds: ['DOCUMENT_REVIEW', 'REGULATORY', 'RENEWAL'],
  },
  'finance-profitability': {
    title: 'Finance & Profitability',
    ar: 'المالية والربحية',
    kinds: ['RECONCILIATION', 'VARIANCE', 'REVIEW'],
  },
  'crm-entitlement': {
    title: 'CRM Entitlements',
    ar: 'صلاحيات إدارة العملاء',
    kinds: ['ACCESS_REQUEST', 'RENEWAL', 'EXCEPTION'],
  },
  'software-operations': {
    title: 'Software Health & Integrations',
    ar: 'صحة النظام والتكاملات',
    kinds: ['INCIDENT', 'INTEGRATION', 'COMPANY_CHANGE'],
  },
  'customer-care': {
    title: 'Customer Care',
    ar: 'خدمة العملاء',
    kinds: ['ENQUIRY', 'COMPLAINT', 'SUPPORT', 'ESCALATION'],
  },
} as const;

export type Module = keyof typeof modules;
export const moduleCodes = Object.keys(modules) as Module[];
export type Market = 'QATAR' | 'DUBAI';
export type Scope = { allAccess: boolean; market: Market | null; modules: Module[] };

export type QueueRow = {
  id: number;
  module: Module;
  kind: string;
  market: Market;
  propertyId: number | null;
  parentCaseId: number | null;
  title: string;
  detail: string;
  priority: string;
  status: string;
  dueAt: string | null;
  assigneeId: number | null;
  version: number;
  updatedAt: string;
};

export type CaseDetail = {
  item: QueueRow;
  events: { id: number; action: string; note: string; occurredAt: string }[];
};

export type Overview = {
  scope: Scope;
  attention: QueueRow[];
  queues: { module: Module; openCount: number; overdueCount: number }[];
  occupancy: { market: Market; propertyCount: number; totalUnits: number; occupiedUnits: number }[];
};

export type Property = {
  id: number;
  title: string;
  city: string;
  market: Market;
  district: string;
  propertyType: string;
  latitude: number | null;
  longitude: number | null;
  locationQuality: string;
  totalUnits: number;
  occupiedUnits: number;
  publicationState: string;
};

export type StaffRow = {
  id: number | null;
  email: string;
  module: Module | null;
  market: Market | null;
  allAccess: boolean;
  status: string;
  expiresAt: string | null;
};

// The shared request helper adds /api/v1 and sends requests through the gateway.
export const base = '/staff/workspace/operations';

export const label = (value: string) =>
  value.toLowerCase().replaceAll('_', ' ').replace(/^./, first => first.toUpperCase());

export const recordDate = (value: string | null) =>
  value ? new Date(value).toLocaleString() : '—';

export function pathWith(path: string, query: Record<string, string | number | null | undefined>) {
  const params = new URLSearchParams();

  Object.entries(query).forEach(([key, value]) => {
    if (value != null && value !== '') params.set(key, String(value));
  });

  return params.size > 0 ? path + '?' + params : path;
}

export function post<T>(suffix: string, body: object) {
  return request<T>(base + suffix, { method: 'POST', body });
}

export function isoDate(value: FormDataEntryValue | null) {
  return typeof value === 'string' && value ? new Date(value).toISOString() : null;
}