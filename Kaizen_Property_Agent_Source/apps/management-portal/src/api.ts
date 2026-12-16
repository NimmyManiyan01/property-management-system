import type { components } from './schema';

type Models = components['schemas'];
export type { Models };
export type Property = Models['Property'];
export type Unit = Models['Unit'];
export type Work = Models['Work'];
export type Kind = NonNullable<Work['kind']>;
export type Market = NonNullable<Property['market']>;
export type DraftMode = NonNullable<Models['DraftInput']['mode']>;

export class ApiError extends Error {
  constructor(public status: number, message: string) {
    super(message);
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch('/api/v1/' + path, { ...init, cache: 'no-store', credentials: 'same-origin' });
  } catch {
    throw new ApiError(0, 'Cannot reach the Kaizen API. Check that the backend is running.');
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
  dashboard: () => get<Models['Dashboard']>(agent + 'dashboard'),
  properties: () => get<Property[]>(agent + 'properties'),
  units: () => get<Unit[]>(agent + 'units'),
  work: () => get<Work[]>(agent + 'work'),
  brokers: () => get<Models['Broker'][]>(agent + 'brokers'),
  notifications: () => get<Models['Notice'][]>(agent + 'notifications'),
  createProperty: (input: Models['PropertyInput']) => write<Property>(agent+'properties','POST',input),
  createUnit: (property: string, input: Models['UnitInput']) =>
    write<Unit>(agent+'properties/'+property+'/units','POST',input),
  readiness: (property: string, unit: string, input: Models['ReadinessInput']) =>
    write<Unit>(agent+'properties/'+property+'/units/'+unit+'/readiness','PUT',input),
  save: (property: string, saved: boolean) => write<void>(agent+'properties/'+property+'/saved','PUT',{ saved }),
  createWork: (kind: Kind, input: Models['WorkInput']) => write<Work>(agent+'work/'+kind,'POST',input),
  move: (id: string, status: string, version: number) => write<Work>(agent+'work/'+id+'/status','PUT',{ status, version }),
  history: (id: string) => get<Models['Audit'][]>(agent+'work/'+id+'/history'),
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
