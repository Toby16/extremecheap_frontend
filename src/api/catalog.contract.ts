import { api } from './client';
import type {
  Brand,
  BrandDetail,
  Category,
  CurrencyListResponse,
  HomeResponse,
  ProductCard,
  ProductDetail,
  ProductListResponse,
  ProductQuery,
  ReviewListResponse,
} from '@/types/api';
import type { CategorySlug } from '@/lib/routes';
import { getCurrency } from '@/lib/currency';

export const getHome = (signal?: AbortSignal) =>
  api<HomeResponse>('/home', { query: { currency: getCurrency() }, signal });

export const getCurrencies = (signal?: AbortSignal) =>
  api<CurrencyListResponse>('/currencies', { signal });

export const getCategories = (signal?: AbortSignal) =>
  api<Category[]>('/categories', { signal });

export const getCategoryBrands = (slug: CategorySlug, signal?: AbortSignal) =>
  api<Brand[]>(`/categories/${slug}/brands`, { signal });

export const getBrands = (category?: CategorySlug, signal?: AbortSignal) =>
  api<Brand[]>('/brands', { query: { category }, signal });

export const getBrand = (slug: string, signal?: AbortSignal) =>
  api<BrandDetail>(`/brands/${encodeURIComponent(slug)}`, { signal });

export function getProducts(query: ProductQuery, signal?: AbortSignal) {
  const { attrs, ...rest } = query;
  const flat: Record<string, string | number | boolean | string[] | undefined> =
    {
      ...rest,
      on_sale: rest.on_sale || undefined, // only send flags that are on
      in_stock: rest.in_stock || undefined,
      currency: getCurrency(),
    };
  for (const [key, values] of Object.entries(attrs ?? {})) {
    if (values.length) flat[`attr[${key}]`] = values;
  }
  return api<ProductListResponse>('/products', { query: flat, signal });
}

export const getProduct = (slug: string, signal?: AbortSignal) =>
  api<ProductDetail>(`/products/${encodeURIComponent(slug)}`, {
    query: { currency: getCurrency() },
    signal,
  });

export const getRelatedProducts = (slug: string, signal?: AbortSignal) =>
  api<ProductCard[]>(`/products/${encodeURIComponent(slug)}/related`, {
    query: { currency: getCurrency() },
    signal,
  });

export const getReviews = (
  slug: string,
  pageSize: number,
  signal?: AbortSignal
) =>
  api<ReviewListResponse>(`/products/${encodeURIComponent(slug)}/reviews`, {
    query: { page: 1, page_size: pageSize },
    signal,
  });
