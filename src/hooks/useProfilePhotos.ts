import { useMemo } from 'react';
import { useQuery } from '@tanstack/react-query';
import { parsePhotos, photoIdFor } from '@/lib/profilePhotos';
import type { User } from '@/types/api';
import { authQueries } from './useAuth';

export function useProfilePhotos(user: User | null) {
  const query = useQuery({ ...authQueries.photos(), enabled: user !== null });
  const photoUrl = user?.photoUrl ?? null;

  const photos = useMemo(
    () => parsePhotos(query.data, photoUrl),
    [query.data, photoUrl]
  );
  const currentId = photoIdFor(photoUrl, photos) ?? user?.photoId ?? null;

  return { query, photos, currentId };
}
