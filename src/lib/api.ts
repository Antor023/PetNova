import { STATIC_BOOTSTRAP } from '../data/staticBootstrap';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

let inMemoryAccessToken: string | null = null;

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export async function apiRequest<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers);
  if (!headers.has('Content-Type') && options.body) {
    headers.set('Content-Type', 'application/json');
  }
  headers.set('X-Requested-With', 'PetNova');
  if (inMemoryAccessToken && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${inMemoryAccessToken}`);
  }

  const res = await fetch(path, {
    ...options,
    headers,
    credentials: 'include',
  });

  const text = await res.text();

  // No backend reachable (e.g. frontend-only Vercel deploy): the host answers /api/* with index.html.
  // In that case fall back to built-in sample data so the UI still renders.
  if ((res.headers.get('content-type') ?? '').includes('text/html')) {
    return staticFallback<T>(path, options.method ?? 'GET');
  }
  let data: Record<string, unknown> = {};
  if (text) {
    try {
      data = JSON.parse(text) as Record<string, unknown>;
    } catch {
      data = {};
    }
  }

  if (!res.ok) {
    const errMsg = typeof data.error === 'string' ? data.error : `Request failed (${res.status})`;
    throw new ApiError(errMsg, res.status);
  }
  return data as T;
}

function staticFallback<T>(path: string, method: string): T {
  const route = path.split('?')[0];
  if (method === 'GET' && route === '/api/public/bootstrap') {
    return JSON.parse(JSON.stringify(STATIC_BOOTSTRAP)) as T;
  }
  if (method === 'GET' && route === '/api/auth/me') {
    return { user: null } as T;
  }
  if (method === 'POST' && route === '/api/auth/logout') {
    return {} as T;
  }
  if (method === 'POST' && route === '/api/contact') {
    return { ok: true, message: 'Thanks! This is a UI preview, so your message was not sent.' } as T;
  }
  throw new ApiError('This is a UI-only preview. Sign-in, demo dashboards and booking need the backend server.', 503);
}
