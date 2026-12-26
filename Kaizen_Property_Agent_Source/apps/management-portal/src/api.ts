import type { components } from './schema';

type Models = components['schemas'];
export type { Models };
export type Property = Models['Property'];
export type Unit = Models['Unit'];
export type Work = Models['Work'];
export type Kind = NonNullable<Work['kind']>;
export type Market = NonNullable<Property['market']>;
export type DraftMode = NonNullable<Models['DraftInput']['mode']>;
export type TenantContactRequest = {
  id: string; tenantName: string; propertyCode: string; unit: string;
  recipientType: 'PROPERTY_AGENT'|'PROPERTY_OWNER'; category: string; subject: string;
  message: string; urgency: 'NORMAL'|'URGENT'; status: string; ticketId?: string; createdAt: string;
};
export type ProfilePhotoStatus = {
  hasPhoto: boolean; visibility: 'PRIVATE'|'PENDING_APPROVAL'|'PUBLIC';
  adminConsent: boolean; uploadedAt?: string; updatedAt?: string;
};
export type ProfilePhotoReview = ProfilePhotoStatus & { username: string; displayName: string; agency: string };
export type MaintenanceVendor = {
  id: string;
  name: string;
  company: string;
  trade: string;
  phone?: string | null;
  email?: string | null;
  rating?: number | null;
  verified: boolean;
};
export type MaintenanceEvent = { actor: string; eventType: string; note: string; createdAt: string };
export type MaintenanceWorkOrder = {
  workId: string; title: string; propertyName: string; currency: string; workStatus: string; version: number;
  vendorId?: string | null; vendorName?: string | null; vendorCompany?: string | null; vendorTrade?: string | null;
  vendorPhone?: string | null; vendorEmail?: string | null; vendorRating?: number | null; vendorVerified?: boolean | null;
  quoteAmount?: number | null; slaDueOn?: string | null; approvalStatus: string; assignmentStatus: string; closureStatus: string;
  proposalNote: string; ownerNote: string; closureNote: string; approvedBy?: string | null; approvedAt?: string | null;
  assignedAt?: string | null; closedBy?: string | null; closedAt?: string | null; events: MaintenanceEvent[];
};
export type MaintenanceProposalInput = {
  vendorId: string; quoteAmount: number; slaDueOn: string; note: string; version: number;
};
export type MaintenanceApprovalInput = { decision: 'APPROVED'|'REJECTED'; note: string; version: number };

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    const controller=new AbortController();
    const timeout=window.setTimeout(()=>controller.abort(),15000);
    const requestId=globalThis.crypto?.randomUUID?.()??`kaizen-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    try {
      response = await fetch('/api/v1/' + path, { ...init, cache: 'no-store', credentials: 'same-origin', signal:init.signal??controller.signal,
        headers:{'X-Request-ID':requestId,...(init.headers??{})} });
    } finally { window.clearTimeout(timeout); }
  } catch {
    throw new ApiError(0, 'The service is temporarily unavailable. Please try again.');
  }
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    const fallback = response.status === 401 ? 'Sign in to continue.'
      : response.status === 403 ? 'This action is unavailable to your account.'
        : response.status >= 500 ? 'The API is unavailable. Check the Spring Boot terminal.'
          : 'The API could not complete this request.';
    throw new ApiError(response.status, data?.detail || fallback);
  }
  if (response.status === 204) return undefined as T;
  return response.json();
}

const get = <T>(path: string) => request<T>(path);

async function write<T>(path: string, method: string, body?: unknown, form = false): Promise<T> {
  const csrf = await get<Models['Csrf']>('session/csrf');
  if (!csrf.headerName || !csrf.token) throw new Error('The API did not return a session token.');
  const headers: Record<string, string> = { [csrf.headerName]: csrf.token };
  if (body !== undefined) headers['Content-Type'] = form ? 'application/x-www-form-urlencoded' : 'application/json';
  return request<T>(path, { method, headers, body: form ? String(body) : JSON.stringify(body) });
}

const agent = 'agent/';

export const api = {
  login: (username: string, password: string) =>
    write<void>('session/login','POST',new URLSearchParams({ username, password }),true),
  logout: () => write<void>('session/logout','POST'),
  me: () => get<Models['Me']>(agent + 'me'),
  profilePhoto: () => get<ProfilePhotoStatus>(agent + 'profile-photo'),
  uploadProfilePhoto: async (file: File) => {
    const csrf = await get<{ headerName: string; token: string }>('session/csrf');
    const body = new FormData(); body.append('file',file);
    return request<ProfilePhotoStatus>(agent+'profile-photo',{method:'POST',headers:{[csrf.headerName]:csrf.token},body});
  },
  requestProfilePhotoApproval: () => write<ProfilePhotoStatus>(agent+'profile-photo/request-approval','PUT'),
  profilePhotoReviews: () => get<ProfilePhotoReview[]>('agent-review/profile-photos'),
  adminPhotoConsent: (username:string, approved:boolean) => write<ProfilePhotoStatus>(`agent-review/profile-photos/${username}/admin-consent`,'PUT',{approved}),
  dashboard: () => get<Models['Dashboard']>(agent + 'dashboard'),
  properties: () => get<Property[]>(agent + 'properties'),
  units: () => get<Unit[]>(agent + 'units'),
  work: () => get<Work[]>(agent + 'work'),
  brokers: () => get<Models['Broker'][]>(agent + 'brokers'),
  vendors: () => get<MaintenanceVendor[]>(agent + 'maintenance-vendors'),
  notifications: () => get<Models['Notice'][]>(agent + 'notifications'),
  contactRequests: () => get<TenantContactRequest[]>(agent + 'contact-requests'),
  updateContactRequest: (id: string, status: string) => write<void>(agent+'contact-requests/'+id,'PUT',{status}),
  createProperty: (input: Models['PropertyInput']) => write<Property>(agent+'properties','POST',input),
  createUnit: (property: string, input: Models['UnitInput']) =>
    write<Unit>(agent+'properties/'+property+'/units','POST',input),
  readiness: (property: string, unit: string, input: Models['ReadinessInput']) =>
    write<Unit>(agent+'properties/'+property+'/units/'+unit+'/readiness','PUT',input),
  save: (property: string, saved: boolean) => write<void>(agent+'properties/'+property+'/saved','PUT',{ saved }),
  createWork: (kind: Kind, input: Models['WorkInput']) => write<Work>(agent+'work/'+kind,'POST',input),
  move: (id: string, status: string, version: number) => write<Work>(agent+'work/'+id+'/status','PUT',{ status, version }),
  history: (id: string) => get<Models['Audit'][]>(agent+'work/'+id+'/history'),
  maintenance: (id: string) => get<MaintenanceWorkOrder>(agent+'work/'+id+'/maintenance'),
  proposeMaintenance: (id: string, input: MaintenanceProposalInput) =>
    write<MaintenanceWorkOrder>(agent+'work/'+id+'/maintenance/proposal','PUT',input),
  maintenanceStatus: (id: string, input: { status: 'IN_PROGRESS'|'AWAITING_CLOSURE'; version: number }) =>
    write<MaintenanceWorkOrder>(agent+'work/'+id+'/maintenance/status','PUT',input),
  maintenanceApprovals: () => get<MaintenanceWorkOrder[]>('agent-review/maintenance'),
  approveMaintenance: (id: string, input: MaintenanceApprovalInput) =>
    write<MaintenanceWorkOrder>('agent-review/work/'+id+'/maintenance/approval','PUT',input),
  markRead: (id: string, version: number) => write<void>(agent+'notifications/'+id+'/'+version,'PUT'),
  submitLicence: (market: Market, input: Models['LicenceInput']) =>
    write<Models['Licence']>(agent+'licences/'+market,'PUT',input),
  draft: (input: Models['DraftInput']) => write<Models['Draft']>(agent+'assistant/draft','POST',input),
};

export function label(value?: string): string {
  return (value ?? '').toLowerCase().split('_').map(word => word.charAt(0).toUpperCase()+word.slice(1)).join(' ');
}

export function money(value?: number | null, currency?: string): string {
  if (value == null || !currency) return '—';
  return new Intl.NumberFormat('en', { style: 'currency', currency, maximumFractionDigits: 2 }).format(value);
}

export function localTime(value: string, currency?: string): string {
  const timeZone = currency === 'AED' ? 'Asia/Dubai' : 'Asia/Qatar';
  return new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeStyle: 'short', timeZone }).format(new Date(value));
}

export const vacantDays = (unit: Unit) => unit.vacantSince
  ? Math.max(0, Math.floor((Date.now()-Date.parse(unit.vacantSince))/86400000)) : 0;

export type Run = (action: () => Promise<unknown>, success: string) => Promise<boolean>;
