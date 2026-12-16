export type Account = {
  email: string;
  accountType: 'PUBLIC' | 'STAFF';
  roles: string[];
};

export type Listing = {
  id: number;
  title: string;
  city: string;
};

export class ApiError extends Error {
  constructor(public readonly status: number, message: string) {
    super(message);
    this.name = 'ApiError';
  }
}

type Options = {
  method?: 'GET' | 'POST';
  body?: object;
  expectedStatus?: number;
};

type Csrf = { headerName: string; token: string };

let csrfInFlight: Promise<Csrf> | undefined;

function csrf(): Promise<Csrf> {
  // Share simultaneous requests and allow a fresh token after a session changes.
  csrfInFlight ??= request<Csrf>('/auth/csrf').finally(() => {
    csrfInFlight = undefined;
  });

  return csrfInFlight;
}

export async function request<T>(path: string, options: Options = {}): Promise<T> {
  const method = options.method ?? 'GET';
  const headers: HeadersInit = {
    Accept: 'application/json, application/problem+json',
  };

  if (method !== 'GET') {
    const token = await csrf();
    headers[token.headerName] = token.token;

    if (options.body) {
      headers['Content-Type'] = 'application/json';
    }
  }

  // The gateway forwards this path to Spring Boot with the current session.
  const response = await fetch('/api/v1' + path, {
    method,
    headers,
    credentials: 'same-origin',
    cache: 'no-store',
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const contentType = response.headers.get('content-type') ?? '';
  const isJson = contentType.includes('json');
  const payload = isJson ? await response.json().catch(() => undefined) : undefined;

  if (!response.ok) {
    const fallback: Record<number, string> = {
      400: 'Check the information you entered.',
      401: 'Sign in is required, or the credentials were incorrect.',
      403: 'This action requires an authorized session.',
      404: 'Page not found.',
      429: 'Too many requests. Wait a moment before trying again.',
      502: 'Kaizen API is unavailable. Check Spring Boot and the gateway.',
    };

    throw new ApiError(
      response.status,
      payload?.detail ?? fallback[response.status] ?? 'Request failed.',
    );
  }

  if (options.expectedStatus !== undefined && response.status !== options.expectedStatus) {
    throw new ApiError(
      response.status,
      'Unexpected recovery response. Check the Spring Boot API and gateway.',
    );
  }

  // A gateway can return an HTML page if a request reaches the wrong route.
  if (contentType.includes('text/html') || (isJson && payload === undefined)) {
    throw new ApiError(response.status, 'Invalid API response. Open Kaizen through the gateway.');
  }

  return payload as T;
}

export async function currentAccount(): Promise<Account | null> {
  try {
    return await request<Account>('/auth/me');
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) {
      return null;
    }

    throw error;
  }
}

export function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : 'Something went wrong. Try again.';
}

export function checkPassword(password: string, confirmation: string): void {
  if (password !== confirmation) {
    throw new Error('Passwords do not match.');
  }

  const symbol = /[\x21-\x2F\x3A-\x40\x5B-\x60\x7B-\x7E]/;

  if (
    password.length < 12
    || !/[a-z]/.test(password)
    || !/[A-Z]/.test(password)
    || !/[0-9]/.test(password)
    || !symbol.test(password)
  ) {
    throw new Error(
      'Use at least 12 characters with lowercase, uppercase, a number, and a special character.',
    );
  }

  // BCrypt's limit applies to encoded bytes.
  if (new TextEncoder().encode(password).length > 72) {
    throw new Error('Password must be at most 72 UTF-8 bytes.');
  }
}

export function fields(data: FormData, name: string): string {
  return String(data.get(name) ?? '');
}