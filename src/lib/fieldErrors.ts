import { ApiError } from '@/api/client';

export function fieldErrorsFrom(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !Array.isArray(error.details)) return {};

  const out: Record<string, string> = {};
  for (const item of error.details) {
    if (!item || typeof item !== 'object') continue;
    const { loc, msg } = item as { loc?: unknown; msg?: unknown };
    if (!Array.isArray(loc) || typeof msg !== 'string') continue;
    const field = String(loc[loc.length - 1]);
    if (!(field in out)) out[field] = msg;
  }
  return out;
}
