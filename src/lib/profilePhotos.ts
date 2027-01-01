export interface ProfilePhoto {
  id: number;
  name: string; // the file name, for example "smartphone_5.png"
  url: string | null; // null when we cannot build a picture address for it
}

const lastSegment = (value: string) => {
  const path = value.split(/[?#]/)[0];
  const segment = path.slice(path.lastIndexOf('/') + 1);
  try {
    return decodeURIComponent(segment);
  } catch {
    return segment;
  }
};

/** "smartphone_5.png" becomes "Smartphone 5". */
export function photoLabel(name: string) {
  const words = name
    .replace(/\.[a-z0-9]+$/i, '')
    .replace(/[_-]+/g, ' ')
    .trim();
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Reads { "1": "smartphone_1.png", ... } (alone or inside `data`) into a sorted list. */
export function parsePhotos(
  raw: unknown,
  currentUrl: string | null
): ProfilePhoto[] {
  const top =
    raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : null;
  const map =
    top && top.data && typeof top.data === 'object'
      ? (top.data as Record<string, unknown>)
      : top;
  if (!map) return [];

  // If the backend sends bare file names, borrow the folder from the shopper's current picture.
  const base =
    currentUrl && /^https:\/\//i.test(currentUrl)
      ? currentUrl.slice(0, currentUrl.lastIndexOf('/'))
      : null;

  return Object.entries(map)
    .flatMap(([key, value]) => {
      const id = Number(key);
      if (
        !Number.isInteger(id) ||
        id <= 0 ||
        typeof value !== 'string' ||
        !value.trim()
      )
        return [];
      const v = value.trim();
      const name = lastSegment(v);
      const url = /^https:\/\//i.test(v)
        ? v
        : base
          ? `${base}/${encodeURIComponent(name)}`
          : null;
      return [{ id, name, url }];
    })
    .sort((a, b) => a.id - b.id);
}

/** The number of the avatar the shopper currently has, found by matching the picture's file name. */
export function photoIdFor(
  url: string | null,
  photos: ProfilePhoto[]
): number | null {
  if (!url) return null;
  const name = lastSegment(url).toLowerCase();
  return (
    photos.find((p) => p.url === url || p.name.toLowerCase() === name)?.id ??
    null
  );
}
