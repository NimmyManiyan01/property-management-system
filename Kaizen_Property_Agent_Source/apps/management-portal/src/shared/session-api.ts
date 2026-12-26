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

export const get = <T>(path: string) => request<T>(path);

export async function write<T>(path: string, method: string, body?: unknown, form = false): Promise<T> {
  const csrf = await get<{ headerName: string; token: string }>('session/csrf');
  if (!csrf.headerName || !csrf.token) throw new Error('The API did not return a session token.');
  const headers: Record<string, string> = { [csrf.headerName]: csrf.token };
  if (body !== undefined) headers['Content-Type'] = form ? 'application/x-www-form-urlencoded' : 'application/json';
  return request<T>(path, { method, headers, body: form ? String(body) : JSON.stringify(body) });
}

export async function upload<T>(path: string, file: File): Promise<T> {
  const csrf = await get<{ headerName: string; token: string }>('session/csrf');
  if (!csrf.headerName || !csrf.token) throw new Error('The API did not return a session token.');
  const body=new FormData();
  body.append('file',file);
  return request<T>(path,{method:'POST',headers:{[csrf.headerName]:csrf.token},body});
}


export const session = {
  login: (username: string, password: string) =>
    write<void>('session/login', 'POST', new URLSearchParams({ username, password }), true),
  logout: () => write<void>('session/logout', 'POST'),
};
