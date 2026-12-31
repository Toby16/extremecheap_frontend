import { useCallback } from 'react';
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';
import { getProfile, getProfilePhotos, login } from '@/api/auth';
import { clearAuthToken, setAuthToken, useAuthToken } from '@/lib/authToken';

export const authQueries = {
  profile: () =>
    queryOptions({
      queryKey: ['auth', 'me'],
      queryFn: ({ signal }) => getProfile(signal),
      staleTime: 5 * 60_000,
    }),
  photos: () =>
    queryOptions({
      queryKey: ['auth', 'photos'],
      queryFn: ({ signal }) => getProfilePhotos(signal),
      staleTime: 30 * 60_000,
    }),
};

export function useAuth() {
  const token = useAuthToken();
  const queryClient = useQueryClient();
  const profile = useQuery({
    ...authQueries.profile(),
    enabled: token !== null,
  });

  const logout = useCallback(() => {
    clearAuthToken(); // the backend has no logout route yet, so the token only leaves this browser
    queryClient.removeQueries({ queryKey: ['auth'] });
  }, [queryClient]);

  return {
    status: token ? 'authenticated' : 'guest',
    // A cached profile must never show for a logged-out visitor.
    user: token ? (profile.data ?? null) : null,
    isLoadingUser: token !== null && profile.isPending,
    profile,
    logout,
  } as const;
}

export function useLogin() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (values: { username: string; password: string }) =>
      login(values.username.trim(), values.password),
    onSuccess: (token) => {
      queryClient.removeQueries({ queryKey: ['auth'] }); // drop anything cached for a previous user
      setAuthToken(token);
    },
  });
}
