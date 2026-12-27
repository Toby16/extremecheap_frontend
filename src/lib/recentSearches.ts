const KEY = 'recent-searches';
const MAX = 5;

export function getRecentSearches(): string[] {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === 'string').slice(0, MAX)
      : [];
  } catch {
    return [];
  }
}

export function addRecentSearch(term: string) {
  const clean = term.trim();
  if (!clean) return;
  const next = [
    clean,
    ...getRecentSearches().filter(
      (t) => t.toLowerCase() !== clean.toLowerCase()
    ),
  ].slice(0, MAX);
  try {
    localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable */
  }
}

export function clearRecentSearches() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable */
  }
}
