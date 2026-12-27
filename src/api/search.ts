import {
  CATEGORY_LABELS,
  CATEGORY_SLUGS,
  type CategorySlug,
} from '@/lib/routes';
import type { SearchScope } from '@/lib/searchScope';
import type {
  ProductCard,
  SearchResults,
  SearchSuggestions,
} from '@/types/api';
import { fetchRawCategories, searchDevices } from './backend/endpoints';
import { brandsOf, toProductCard } from './backend/mappers';
import { ApiError } from './client';
import { TRENDING_SEARCHES } from '@/content/home';

/** Searches one device type, or all three at once, and merges the answers. */
export async function searchAll(
  text: string,
  scope: SearchScope = 'all'
): Promise<SearchResults> {
  const q = text.trim();
  const devices: readonly CategorySlug[] =
    scope === 'all' ? CATEGORY_SLUGS : [scope];

  const settled = await Promise.allSettled(
    devices.map(async (device) => {
      const raw = await searchDevices(device, q);
      const items = raw.flatMap((d) => {
        const card = toProductCard(d, device);
        return card ? [card] : [];
      });
      return { device, items };
    })
  );

  // One device type failing should not hide the others.
  const groups = settled.flatMap((r) =>
    r.status === 'fulfilled' ? [r.value] : []
  );
  if (groups.length === 0) {
    const failure = settled.find(
      (r): r is PromiseRejectedResult => r.status === 'rejected'
    );
    throw failure?.reason instanceof Error
      ? failure.reason
      : new ApiError(0, 'SEARCH_FAILED', 'Search is not available right now.');
  }

  const seen = new Set<string>();
  const items: ProductCard[] = [];
  for (const group of groups) {
    for (const card of group.items) {
      if (!seen.has(card.slug)) {
        seen.add(card.slug);
        items.push(card);
      }
    }
  }

  return {
    query: q,
    items,
    counts: groups
      .filter((g) => g.items.length > 0)
      .map((g) => ({
        slug: g.device,
        name: CATEGORY_LABELS[g.device],
        count: g.items.length,
      })),
    total: items.length,
  };
}

/** Takes one item at a time from each list in turn, so no single device type fills the dropdown. */
function interleave<T>(groups: T[][], limit: number): T[] {
  const out: T[] = [];
  for (let i = 0; out.length < limit && groups.some((g) => i < g.length); i++) {
    for (const group of groups) {
      if (group[i] && out.length < limit) out.push(group[i]);
    }
  }
  return out;
}

export async function getSearchSuggestions(
  text: string,
  scope: SearchScope = 'all',
  _signal?: AbortSignal
): Promise<SearchSuggestions> {
  const q = text.trim();
  if (q.length < 2) {
    return {
      query: '',
      products: [],
      brands: [],
      categories: [],
      total: 0,
      trending: TRENDING_SEARCHES,
    };
  }

  const [found, rawCategories] = await Promise.all([
    searchAll(q, scope),
    fetchRawCategories(),
  ]);
  const lower = q.toLowerCase();
  const devices: readonly CategorySlug[] =
    scope === 'all' ? CATEGORY_SLUGS : [scope];

  const brands = new Map<string, { slug: string; name: string }>();
  for (const slug of devices) {
    for (const b of brandsOf(rawCategories, slug)) {
      if (
        b.name
          .toLowerCase()
          .split(/\s+/)
          .some((w) => w.startsWith(lower))
      )
        brands.set(b.slug, { slug: b.slug, name: b.name });
    }
  }

  return {
    query: q,
    products:
      scope === 'all'
        ? interleave(
            CATEGORY_SLUGS.map((slug) =>
              found.items.filter((i) => i.category_slug === slug)
            ),
            5
          )
        : found.items.slice(0, 5),
    brands: [...brands.values()].slice(0, 3),
    categories: scope === 'all' ? found.counts : [], // a scoped search has only one category, so no category rows
    total: found.total,
    trending: [],
  };
}
