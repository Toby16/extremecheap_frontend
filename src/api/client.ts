import axios from 'axios';
import { clearAuthToken, getAuthToken } from '@/lib/authToken';
import type { ApiErrorBody } from '@/types/api';

const http = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL ?? ''}${import.meta.env.VITE_API_PATH ?? '/api/v1'}`,
  headers: { Accept: 'application/json' },
  withCredentials: true,
});

// Send the login token with every request.
http.interceptors.request.use((config) => {
  const token = getAuthToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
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

// Every failure becomes an ApiError (except cancelled requests, which are left alone on purpose).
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

    // The token expired or was rejected: log the shopper out. (A wrong password has no token, so it is not affected.)
    if (status === 401 && getAuthToken()) clearAuthToken();

    const body = (data ?? {}) as {
      error?: ApiErrorBody['error'];
      detail?: unknown;
    };
    return Promise.reject(
      new ApiError(
        status,
        body.error?.code ?? `HTTP_${status}`,
        body.error?.message ??
          detailMessage(body.detail) ??
          (statusText || `Request failed (${status})`),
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
