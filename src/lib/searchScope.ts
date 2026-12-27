import { isCategorySlug, type CategorySlug } from './routes';

export type SearchScope = 'all' | CategorySlug;

export const SCOPES: { value: SearchScope; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'phones', label: 'Phones' },
  { value: 'laptops', label: 'Laptops' },
  { value: 'consoles', label: 'Consoles' },
];

export const scopeLabel = (scope: SearchScope) =>
  SCOPES.find((s) => s.value === scope)?.label ?? 'All';

export function parseScope(value: string | null | undefined): SearchScope {
  return isCategorySlug(value ?? undefined) ? (value as CategorySlug) : 'all';
}

/** The scope that fits the page the shopper is on. */
export function scopeForLocation(
  pathname: string,
  search: string
): SearchScope {
  const [first, second] = pathname.split('/').filter(Boolean);
  if (first === 'search')
    return parseScope(new URLSearchParams(search).get('scope'));
  if (first && isCategorySlug(first)) return first;
  if (first === 'product' && second) {
    try {
      return parseScope(decodeURIComponent(second).split('~')[0]); // product slugs start with the device type
    } catch {
      return 'all';
    }
  }
  return 'all';
}

export const searchUrl = (term: string, scope: SearchScope = 'all') =>
  `/search?q=${encodeURIComponent(term)}${scope === 'all' ? '' : `&scope=${scope}`}`;
