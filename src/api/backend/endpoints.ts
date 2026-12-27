import { ApiError, api, post } from '../client';
import type { CategorySlug } from '@/lib/routes';
import type {
  RawCategories,
  RawCategoriesResponse,
  RawDevice,
  RawListResponse,
} from './types';

const PAGE_SIZE = 20; // the backend returns at most 20 devices per page
const MAX_PAGES = 10; // safety limit when looking for one device

// The same data is asked for by several screens, so one request is shared for a short time.
// These requests deliberately ignore AbortSignal: one screen leaving must not cancel the shared request.

let categoriesCache: { at: number; promise: Promise<RawCategories> } | null =
  null;

export function fetchRawCategories(): Promise<RawCategories> {
  if (!categoriesCache || Date.now() - categoriesCache.at > 5 * 60_000) {
    const promise = api<RawCategoriesResponse>('/list/device/category').then(
      (res) => res.data ?? {}
    );
    categoriesCache = { at: Date.now(), promise };
    promise.catch(() => {
      categoriesCache = null;
    });
  }
  return categoriesCache.promise;
}

export interface DevicePage {
  items: RawDevice[];
  page: number;
  hasMore: boolean;
}

const pageCache = new Map<
  string,
  { at: number; promise: Promise<DevicePage> }
>();

export function fetchDevicePage(
  device: CategorySlug,
  brand: string,
  page: number
): Promise<DevicePage> {
  const key = `${device}|${brand}|${page}`;
  const hit = pageCache.get(key);
  if (hit && Date.now() - hit.at < 2 * 60_000) return hit.promise;

  const promise = post<RawListResponse>('/list/device', {
    device,
    category: brand,
    page,
  })
    .then((res): DevicePage => ({
      items: res.data ?? [],
      page,
      // No total is sent, so a full page means "there may be more".
      hasMore: (res.data?.length ?? 0) >= PAGE_SIZE,
    }))
    .catch((error: unknown): DevicePage => {
      // The backend answers 400 for an unknown brand, and (probably) for a page past the end.
      if (error instanceof ApiError && error.status === 400) {
        if (page > 1) return { items: [], page, hasMore: false };
        throw new ApiError(
          404,
          'NOT_FOUND',
          'We could not find that brand in this category.'
        );
      }
      throw error;
    });

  pageCache.set(key, { at: Date.now(), promise });
  promise.catch(() => pageCache.delete(key));
  return promise;
}

/** There is no "get one device" endpoint, so we look through the brand's pages for it. */
export async function findDevice(
  device: CategorySlug,
  brand: string,
  model: string
): Promise<RawDevice | null> {
  for (let page = 1; page <= MAX_PAGES; page++) {
    const result = await fetchDevicePage(device, brand, page);
    const hit = result.items.find((d) => d.device_model === model);
    if (hit) return hit;
    if (!result.hasMore) return null;
  }
  return null;
}
