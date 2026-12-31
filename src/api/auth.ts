import type { User } from '@/types/api';
import { ApiError, api, post } from './client';
import type {
  RawActivationRequestResponse,
  RawLoginResponse,
  RawSignupResponse,
  RawVerifyResponse,
} from './backend/types';

export interface SignupInput {
  email: string;
  password: string;
  first_name: string;
  last_name: string;
  country_code: string;
  phone_number: string;
}

export const signup = (input: SignupInput) =>
  post<RawSignupResponse>('/auth/signup', input);

export async function login(
  username: string,
  password: string
): Promise<string> {
  const res = await post<RawLoginResponse>('/auth/login', {
    username,
    password,
  });
  if (!res.token)
    throw new ApiError(0, 'NO_TOKEN', 'Login did not work. Please try again.');
  return res.token;
}

export const requestActivation = (username: string, password: string) =>
  post<RawActivationRequestResponse>('/auth/activation/request', {
    username,
    password,
  });

/** The backend sends a full link. We only read the email and username from it and call our own client. */
export function verifyActivation(verificationUrl: string) {
  let params: URLSearchParams;
  try {
    params = new URL(verificationUrl, window.location.origin).searchParams;
  } catch {
    params = new URLSearchParams();
  }
  const email = params.get('email');
  const username = params.get('username');
  if (!email || !username) {
    return Promise.reject(
      new ApiError(
        0,
        'BAD_LINK',
        'The activation link is not valid. Please request a new one.'
      )
    );
  }
  return api<RawVerifyResponse>('/auth/activation/verify', {
    query: { email, username },
  });
}

// ---------- Profile ----------

const asRecord = (value: unknown): Record<string, unknown> | null =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;

const text = (value: unknown): string | null => {
  if (typeof value === 'number') return String(value);
  return typeof value === 'string' && value.trim() ? value.trim() : null;
};

/** The profile response shape is not confirmed yet, so look in the usual places. */
export function toUser(raw: unknown): User {
  const top = asRecord(raw) ?? {};
  const inner =
    ['data', 'user', 'profile']
      .map((key) => asRecord(top[key]))
      .find((v) => v !== null) ?? top;

  const get = (...keys: string[]) => {
    for (const key of keys) {
      const value = text(inner[key]) ?? text(top[key]);
      if (value) return value;
    }
    return null;
  };

  const code = get('country_code');
  const phone = get('phone_number', 'phone');
  return {
    username: get('username', 'user_name'),
    email: get('email'),
    firstName: get('first_name', 'firstname'),
    lastName: get('last_name', 'lastname'),
    phone: phone
      ? code
        ? `+${code.replace(/^\+/, '')} ${phone}`
        : phone
      : null,
  };
}

export async function getProfile(signal?: AbortSignal): Promise<User> {
  return toUser(await api<unknown>('/user/profile/get', { signal }));
}
