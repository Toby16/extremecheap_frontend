import { CATEGORY_SLUGS, type CategorySlug } from '@/lib/routes';
import type {
  Brand,
  BrandDetail,
  BrandProductsPage,
  Category,
  CurrencyListResponse,
  HomeResponse,
  ProductCard,
  ProductDetail,
  ProductListResponse,
  ProductQuery,
  ReviewListResponse,
} from '@/types/api';
import {
  fetchDevicePage,
  fetchRawCategories,
  fetchReferencePricings,
  findDevice,
} from './backend/endpoints';
import {
  brandsOf,
  parseDeviceSlug,
  ratesFromPricings,
  toBrandDetail,
  toCategories,
  toProductCard,
  toProductDetail,
} from './backend/mappers';
import { KNOWN_CURRENCIES, OFFERED_CURRENCIES } from '@/lib/currency';
import { hasRate, setRates } from '@/lib/rates';
import { ApiError } from './client';

// Adapter over the real backend. Each function keeps the signature the screens already use.

const notFound = (what: string) =>
  new ApiError(404, 'NOT_FOUND', `${what} not found.`);
const unavailable = () =>
  new ApiError(501, 'NOT_AVAILABLE', 'This is not available yet.');

export async function getCategories(
  _signal?: AbortSignal
): Promise<Category[]> {
  return toCategories(await fetchRawCategories());
}

export async function getCategoryBrands(
  slug: CategorySlug,
  _signal?: AbortSignal
): Promise<Brand[]> {
  return brandsOf(await fetchRawCategories(), slug);
}

export async function getBrands(
  category?: CategorySlug,
  _signal?: AbortSignal
): Promise<Brand[]> {
  const raw = await fetchRawCategories();
  if (category) return brandsOf(raw, category);

  // Unique brands across device types (Apple appears under phones and laptops).
  const unique = new Map<string, Brand>();
  for (const slug of CATEGORY_SLUGS) {
    for (const brand of brandsOf(raw, slug))
      if (!unique.has(brand.slug)) unique.set(brand.slug, brand);
  }
  return [...unique.values()];
}

export async function getBrand(
  slug: string,
  _signal?: AbortSignal
): Promise<BrandDetail> {
  const detail = toBrandDetail(await fetchRawCategories(), slug);
  if (!detail) throw notFound('Brand');
  return detail;
}

export async function getBrandProducts(
  category: CategorySlug,
  brand: string,
  page: number,
  _signal?: AbortSignal
): Promise<BrandProductsPage> {
  const result = await fetchDevicePage(category, brand, page);
  return {
    items: result.items.flatMap((d) => {
      const card = toProductCard(d, category);
      return card ? [card] : [];
    }),
    page,
    has_more: result.hasMore,
  };
}

export async function getProduct(
  slug: string,
  _signal?: AbortSignal
): Promise<ProductDetail> {
  const ref = parseDeviceSlug(slug);
  if (!ref) throw notFound('Product');
  const raw = await findDevice(ref.device, ref.brand, ref.model);
  const detail = raw ? toProductDetail(raw, ref.device) : null;
  if (!detail) throw notFound('Product');
  return detail;
}

/** Other devices from the same brand. */
export async function getRelatedProducts(
  slug: string,
  _signal?: AbortSignal
): Promise<ProductCard[]> {
  const ref = parseDeviceSlug(slug);
  if (!ref) return [];
  const result = await fetchDevicePage(ref.device, ref.brand, 1);
  return result.items
    .filter((d) => d.device_model !== ref.model)
    .flatMap((d) => {
      const card = toProductCard(d, ref.device);
      return card ? [card] : [];
    })
    .slice(0, 4);
}

// ---------- Not available from the backend yet ----------

export async function getProducts(
  _query: ProductQuery,
  _signal?: AbortSignal
): Promise<ProductListResponse> {
  throw unavailable();
}
export async function getReviews(
  _slug: string,
  _pageSize: number,
  _signal?: AbortSignal
): Promise<ReviewListResponse> {
  throw unavailable();
}
export async function getHome(_signal?: AbortSignal): Promise<HomeResponse> {
  throw unavailable();
}
export async function getCurrencies(
  _signal?: AbortSignal
): Promise<CurrencyListResponse> {
  const rates = ratesFromPricings(await fetchReferencePricings());
  if (Object.keys(rates).length === 0) {
    throw new ApiError(
      0,
      'NO_RATES',
      'Exchange rates are not available right now.'
    );
  }
  setRates(rates);

  return {
    base: 'GBP',
    updated_at: new Date().toISOString(), // the backend sends no timestamp, so this is when we fetched them
    currencies: KNOWN_CURRENCIES.filter(
      (c) => OFFERED_CURRENCIES.includes(c.code) && hasRate(c.code)
    ),
  };
}
