import { ApiError, api, post } from '../client';
import type { CategorySlug } from '@/lib/routes';
import type {
  RawCategories,
  RawCategoriesResponse,
  RawDevice,
  RawListResponse,
  RawPricing,
  RawPricingsResponse,
  RawSearchResponse,
} from './types';

const PAGE_SIZE = 20; // the backend returns at most 20 devices per page
const MAX_PAGES = 10; // safety limit when looking for one device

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

const searchCache = new Map<
  string,
  { at: number; promise: Promise<RawDevice[]> }
>();

/** Searches one device type. A 400 or 404 from the backend is treated as "no results". */
export function searchDevices(
  device: CategorySlug,
  text: string
): Promise<RawDevice[]> {
  const key = `${device}|${text.toLowerCase()}`;
  const hit = searchCache.get(key);
  if (hit && Date.now() - hit.at < 2 * 60_000) return hit.promise;

  const promise = post<RawSearchResponse>('/search/device', {
    device,
    search_input: text,
  })
    .then((res) => res.results ?? [])
    .catch((error: unknown): RawDevice[] => {
      if (
        error instanceof ApiError &&
        (error.status === 400 || error.status === 404)
      )
        return [];
      throw error;
    });

  // Keep the cache small: drop the oldest entry once it holds 50.
  if (searchCache.size >= 50) {
    const oldest = searchCache.keys().next().value;
    if (oldest !== undefined) searchCache.delete(oldest);
  }
  searchCache.set(key, { at: Date.now(), promise });
  promise.catch(() => searchCache.delete(key));
  return promise;
}

/** One device's prices in every currency. The ratios between them are the exchange rates. */
export async function fetchReferencePricings(): Promise<
  Record<string, RawPricing>
> {
  const categories = await fetchRawCategories();
  const brands = (categories.phones ?? [])
    .flatMap((entry) => Object.keys(entry))
    .slice(0, 3);
  let lastError: unknown = new ApiError(
    0,
    'NO_RATES',
    'Exchange rates are not available right now.'
  );

  for (const brand of brands) {
    try {
      const page = await fetchDevicePage('phones', brand, 1);
      // The most expensive device gives the most precise rates (more digits to work with).
      const best = page.items
        .map((d) => ({
          d,
          gbp: Number(
            String(d.device_pricings?.GBP?.[2] ?? '').replace(/,/g, '')
          ),
        }))
        .filter((x) => Number.isFinite(x.gbp) && x.gbp > 0)
        .sort((a, b) => b.gbp - a.gbp)[0];
      if (!best) continue;

      const res = await post<RawPricingsResponse>('/device/pricings', {
        device: 'phones',
        device_category: brand,
        device_model: best.d.device_model,
      });
      if (res.device_pricings) return res.device_pricings;
    } catch (error) {
      lastError = error;
    }
  }
  throw lastError;
}
