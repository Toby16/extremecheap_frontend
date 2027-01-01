import axios from 'axios';
import { clearAuthToken, getAuthToken } from '@/lib/authToken';
import type { ApiErrorBody } from '@/types/api';

const http = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL ?? ''}${import.meta.env.VITE_API_PATH ?? '/api/v1'}`,
  headers: { Accept: 'application/json' },
  withCredentials: true,
});

const isAuthRoute = (url?: string) => (url ?? '').startsWith('/auth/');

// Send the login token with every request, except the login, signup and activation routes.
http.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token && !isAuthRoute(config.url))
    config.headers.Authorization = `Bearer ${token}`;
  return config;
});

export class ApiError extends Error {
  status: number;
  code: string;
  details?: unknown;

  constructor(
    status: number,
    code: string,
    message: string,
    details?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

/** The backend (FastAPI) sends errors as { detail: "text" } or { detail: [ ...validation problems ] }. */
function detailMessage(detail: unknown): string | null {
  if (typeof detail === 'string') return detail;
  if (Array.isArray(detail))
    return 'Some of the information sent was not valid.';
  return null;
}

http.interceptors.response.use(undefined, (error: unknown) => {
  if (axios.isCancel(error)) return Promise.reject(error);

  if (axios.isAxiosError(error)) {
    if (!error.response) {
      return Promise.reject(
        new ApiError(
          0,
          'NETWORK_ERROR',
          'Could not reach the server. Check your connection.'
        )
      );
    }
    const { status, statusText, data } = error.response;
    const body = (data ?? {}) as {
      error?: ApiErrorBody['error'];
      detail?: unknown;
    };
    const message =
      body.error?.message ??
      detailMessage(body.detail) ??
      (statusText || `Request failed (${status})`);

    // The request carried the login token, and the server refused it.
    const sentToken =
      Boolean(error.config?.headers?.Authorization) &&
      !isAuthRoute(error.config?.url);
    if (sentToken) {
      if (status === 401) {
        clearAuthToken({ expired: true });
        return Promise.reject(
          new ApiError(
            401,
            'SESSION_EXPIRED',
            'Your session has expired. Please log in again.'
          )
        );
      }
      if (
        /\btoken\b/i.test(message) &&
        /invalid|expired|not valid|malformed|missing|revoked/i.test(message)
      ) {
        return Promise.reject(
          new ApiError(
            status,
            'SESSION_INVALID',
            'We could not confirm your session. Please log in again, then try once more.'
          )
        );
      }
    }

    return Promise.reject(
      new ApiError(
        status,
        body.error?.code ?? `HTTP_${status}`,
        message,
        body.error?.details ??
          (Array.isArray(body.detail) ? body.detail : undefined)
      )
    );
  }
  return Promise.reject(error);
});

type QueryValue = string | number | boolean | string[] | null | undefined;
type Query = Record<string, QueryValue>;

function toParams(query?: Query) {
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value === undefined || value === null || value === '') continue;
    params[key] = Array.isArray(value) ? value.join(',') : String(value);
  }
  return params;
}

export async function api<T>(
  path: string,
  { query, signal }: { query?: Query; signal?: AbortSignal } = {}
) {
  const res = await http.get<T>(path, { params: toParams(query), signal });
  return res.status === 204 ? (undefined as T) : res.data;
}

export async function post<T>(
  path: string,
  body?: unknown,
  { signal }: { signal?: AbortSignal } = {}
) {
  const res = await http.post<T>(path, body, { signal });
  return res.status === 204 ? (undefined as T) : res.data;
}

export async function del<T>(
  path: string,
  { signal }: { signal?: AbortSignal } = {}
) {
  const res = await http.delete<T>(path, { signal });
  return res.status === 204 ? (undefined as T) : res.data;
}

export const isNotFound = (error: unknown) =>
  error instanceof ApiError && error.status === 404;
