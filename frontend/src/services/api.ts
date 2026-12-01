export interface FieldError {
  field: string;
  code: string;
}

/** Error returned by the API: a language-neutral code the UI translates with t(`errors.${code}`). */
export class ApiError extends Error {
  constructor(
    public status: number,
    public code: string,
    public fields: FieldError[] = [],
  ) {
    super(code);
  }
}

let currentBusinessId: number | null = null;
export function setCurrentBusiness(id: number | null) {
  currentBusinessId = id;
}

export async function api<T>(
  path: string,
  options: { method?: string; body?: unknown } = {},
): Promise<T> {
  const headers: Record<string, string> = {};
  if (options.body !== undefined) headers['Content-Type'] = 'application/json';
  if (currentBusinessId) headers['X-Business-Id'] = String(currentBusinessId);

  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      method: options.method ?? 'GET',
      headers,
      credentials: 'include',
      body: options.body !== undefined ? JSON.stringify(options.body) : undefined,
    });
  } catch {
    throw new ApiError(0, 'NETWORK');
  }

  if (res.status === 204) return undefined as T;
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = data?.error;
    throw new ApiError(
      res.status,
      err?.code ?? 'UNKNOWN',
      Array.isArray(err?.details) ? err.details : [],
    );
  }
  return data as T;
}

// ---- Types shared with the backend responses ----
export type Role = 'OWNER' | 'MANAGER' | 'SALES' | 'ACCOUNTANT';

export interface Profile {
  user: {
    id: number;
    fullName: string;
    email: string | null;
    phone: string | null;
    preferredLanguage: 'en' | 'rw';
  };
  businesses: { id: number; name: string; role: Role; permissions: string[] }[];
}
