import {
  CATEGORY_LABELS,
  CATEGORY_SLUGS,
  isCategorySlug,
  type CategorySlug,
} from '@/lib/routes';
import type {
  Brand,
  BrandDetail,
  Category,
  HighlightStat,
  Money,
  ProductCard,
  ProductDetail,
} from '@/types/api';
import type { RawCategories, RawDevice, RawPricing } from './types';

const CURRENCY = 'GBP'; // the backend prices everything in pounds for now

// ---------- Brands ----------

interface BrandMeta {
  name: string;
  note?: string;
  /** True when the brand word is part of the product's own name ("PlayStation 5"). */
  keepInName?: boolean;
}

// The backend only sends slugs, so display names live here until it sends them.
const BRANDS: Record<string, BrandMeta> = {
  samsung: { name: 'Samsung' },
  apple: { name: 'Apple' },
  nokia: { name: 'Nokia' },
  tecno: { name: 'Tecno' },
  infinix: { name: 'Infinix' },
  google: { name: 'Google' },
  itel: { name: 'Itel' },
  huawei: { name: 'Huawei' },
  oppo: { name: 'Oppo' },
  blackberry: { name: 'BlackBerry' },
  gionee: { name: 'Gionee' },
  vivo: { name: 'Vivo' },
  htc: { name: 'HTC' },
  alcatel: { name: 'Alcatel' },
  motorola: { name: 'Motorola' },
  honor: { name: 'Honor' },
  vodafone: { name: 'Vodafone' },
  xiaomi: { name: 'Xiaomi' },
  hp: { name: 'HP', note: 'Hewlett-Packard' },
  lenovo: { name: 'Lenovo' },
  dell: { name: 'Dell' },
  asus: { name: 'Asus' },
  acer: { name: 'Acer' },
  sony: { name: 'Sony', note: 'Including PlayStation' },
  playstation: { name: 'PlayStation', note: 'By Sony', keepInName: true },
  xbox: { name: 'Xbox' },
  nintendo: { name: 'Nintendo' },
};

// The backend sends names in lowercase ("iphone 16 pro max"). Only all-lowercase words are fixed,
// so correctly cased names from the backend are left alone.
const WORDS: Record<string, string> = {
  iphone: 'iPhone',
  ipad: 'iPad',
  macbook: 'MacBook',
  airpods: 'AirPods',
  playstation: 'PlayStation',
  ps5: 'PS5',
  ps4: 'PS4',
  xbox: 'Xbox',
  oled: 'OLED',
  amoled: 'AMOLED',
  '5g': '5G',
  '4g': '4G',
  hp: 'HP',
  htc: 'HTC',
  xps: 'XPS',
  rog: 'ROG',
  tuf: 'TUF',
  fe: 'FE',
  thinkpad: 'ThinkPad',
  ideapad: 'IdeaPad',
  blackberry: 'BlackBerry',
};

function prettyWord(word: string) {
  if (/[A-Z]/.test(word)) return word;
  return WORDS[word] ?? word.charAt(0).toUpperCase() + word.slice(1);
}

function brandMeta(slug: string): BrandMeta {
  return (
    BRANDS[slug] ?? {
      name: slug
        .split(/[-_\s]+/)
        .map(prettyWord)
        .join(' '),
    }
  );
}

const isUrl = (value: unknown): value is string =>
  typeof value === 'string' && /^https?:\/\//i.test(value);

export function toBrand(slug: string, logo: unknown): Brand {
  const meta = brandMeta(slug);
  return {
    slug,
    name: meta.name,
    note: meta.note ?? null,
    logo_url: isUrl(logo) ? logo : null, // the backend sends file names for now, so we show a letter tile
    product_count: null, // the backend does not send counts
  };
}

/** The brands of one device type, in the order the backend sends them. */
export function brandsOf(raw: RawCategories, category: CategorySlug): Brand[] {
  return (raw[category] ?? []).flatMap((entry) =>
    Object.entries(entry).map(([slug, logo]) => toBrand(slug, logo))
  );
}

export function toCategories(raw: RawCategories): Category[] {
  return CATEGORY_SLUGS.filter((slug) => raw[slug]).map((slug) => ({
    slug,
    name: CATEGORY_LABELS[slug],
    image: null,
    brand_count: brandsOf(raw, slug).length,
    product_count: null,
    subcategories: [],
  }));
}

/** Built from the category list: the backend has no "get one brand" endpoint. */
export function toBrandDetail(
  raw: RawCategories,
  slug: string
): BrandDetail | null {
  const categories = CATEGORY_SLUGS.filter((c) =>
    brandsOf(raw, c).some((b) => b.slug === slug)
  ).map((c) => ({
    slug: c,
    name: CATEGORY_LABELS[c],
    product_count: null,
  }));
  if (categories.length === 0) return null;

  const brand =
    brandsOf(raw, categories[0].slug).find((b) => b.slug === slug) ??
    toBrand(slug, null);
  return {
    ...brand,
    description: `Genuine ${brand.name} gadgets at unbeatable prices, with free delivery in 2 to 5 business days.`,
    categories,
  };
}

// ---------- Devices ----------

/** A device has no slug in the backend, so we build one from what identifies it: type, brand and model. */
export function makeDeviceSlug(
  device: CategorySlug,
  brand: string,
  model: string
) {
  return `${device}~${brand}~${encodeURIComponent(model)}`;
}

/** `slug` comes from the URL and is already decoded by the router. */
export function parseDeviceSlug(
  slug: string
): { device: CategorySlug; brand: string; model: string } | null {
  const [device, brand, ...rest] = slug.split('~');
  const model = rest.join('~');
  if (!isCategorySlug(device) || !brand || !model) return null;
  return { device, brand, model };
}

const FALLBACK_IMAGE = `data:image/svg+xml,${encodeURIComponent(
  '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><rect x="100" y="40" width="100" height="205" rx="20" fill="#7a7890" opacity=".35"/></svg>'
)}`;

function toMoney(amount: string | undefined): Money | null {
  if (amount === undefined) return null;
  const pounds = Number(String(amount).replace(/,/g, ''));
  return Number.isFinite(pounds) && pounds >= 0
    ? { amount: Math.round(pounds * 100), currency: CURRENCY }
    : null;
}

function deviceNames(rawName: string, brandSlug: string) {
  const meta = brandMeta(brandSlug);
  const words = rawName.trim().split(/\s+/);
  const brandWords = meta.name.toLowerCase().split(/\s+/);
  const startsWithBrand =
    words.slice(0, brandWords.length).join(' ').toLowerCase() ===
    brandWords.join(' ');

  const rest =
    !meta.keepInName && startsWithBrand
      ? words.slice(brandWords.length)
      : words;
  const name = (rest.length > 0 ? rest : words).map(prettyWord).join(' ');
  return { name, fullName: meta.keepInName ? name : `${meta.name} ${name}` };
}

/** Returns null when the device has no usable price, so a broken entry never reaches the page. */
export function toProductCard(
  raw: RawDevice,
  device: CategorySlug
): ProductCard | null {
  const price = toMoney(raw.device_pricings?.GBP?.[2]);
  if (!price) return null;

  const was = toMoney(raw.device_pricings?.GBP_?.[2]);
  const compare = was && was.amount > price.amount ? was : null;
  const percent = compare
    ? Math.round(((compare.amount - price.amount) / compare.amount) * 100)
    : 0;

  const brandSlug = raw.device_category;
  const { name, fullName } = deviceNames(raw.device_brand_name, brandSlug);
  const images = (raw.device_images ?? []).filter(isUrl);
  const slug = makeDeviceSlug(device, brandSlug, raw.device_model);

  return {
    id: slug,
    slug,
    name,
    brand: { slug: brandSlug, name: brandMeta(brandSlug).name },
    category_slug: device,
    image: { url: images[0] ?? FALLBACK_IMAGE, alt: fullName, blurhash: null },
    hover_image: images[1] ? { url: images[1], alt: '', blurhash: null } : null,
    price,
    compare_at_price: compare,
    discount:
      percent > 0 ? { percent, label: 'Lower price', ends_at: null } : null,
    rating: null, // the backend has no ratings yet
    badges: [],
    in_stock: true,
    low_stock: false,
    default_variant_id: slug,
  };
}

/** Picks out the headline numbers from specs written as text ("16GB RAM", "5000mAh Battery Capacity"). */
function highlightsFrom(specs: string[]): HighlightStat[] {
  const find = (pattern: RegExp) => {
    for (const spec of specs) {
      const match = pattern.exec(spec);
      if (match) return { value: match[1].replace(/\s/g, ''), text: spec };
    }
    return null;
  };

  const out: HighlightStat[] = [];
  const ram = find(/(\d+\s?(?:GB|TB))\s*RAM/i);
  if (ram)
    out.push({ value: ram.value, label: 'Memory (RAM)', text: ram.text });
  const storage = find(/(\d+\s?(?:GB|TB))\s*(?:Internal\s*)?Storage/i);
  if (storage)
    out.push({ value: storage.value, label: 'Storage', text: storage.text });
  const battery = find(/([\d,]+\s?mAh)/i);
  if (battery)
    out.push({ value: battery.value, label: 'Battery', text: battery.text });
  return out;
}

export function toProductDetail(
  raw: RawDevice,
  device: CategorySlug
): ProductDetail | null {
  const card = toProductCard(raw, device);
  if (!card) return null;

  const { name, fullName } = deviceNames(
    raw.device_brand_name,
    raw.device_category
  );
  const description = raw.device_description?.description?.trim() ?? '';
  const specs = (raw.device_description?.specs ?? []).filter(
    (s) => typeof s === 'string' && s.trim() !== ''
  );
  const urls = (raw.device_images ?? []).filter(isUrl);

  return {
    id: card.id,
    slug: card.slug,
    name,
    full_name: fullName,
    brand: card.brand,
    category_slug: device,
    short_description: description,
    description_sections: description
      ? [{ eyebrow: 'About this device', title: fullName, body: description }]
      : [],
    highlights: highlightsFrom(specs),
    images: (urls.length > 0 ? urls : [FALLBACK_IMAGE]).map((url, i) => ({
      id: `${card.slug}-${i}`,
      colour: null,
      url,
      alt: `${fullName}, image ${i + 1}`,
      blurhash: null,
      width: 1200,
      height: 1200,
    })),
    options: [], // each colour and storage combination is its own device in the backend
    variants: [
      {
        id: card.id,
        sku: raw.device_model,
        attributes: {},
        price: card.price,
        compare_at_price: card.compare_at_price,
        stock_status: 'in_stock',
        max_per_order: 5,
      },
    ],
    default_variant_id: card.id,
    specs: [],
    features: specs,
    in_the_box: [],
    rating: null,
    discount: card.discount,
    badges: [],
    delivery_note: 'Free delivery · Arrives in 2 to 5 business days',
    warranty: '',
  };
}

/** Works out each currency's rate from one device's prices: its price in a currency divided by its price in pounds. */
export function ratesFromPricings(
  pricings: Record<string, RawPricing>
): Record<string, number> {
  const parse = (value: unknown) =>
    Number(String(value ?? '').replace(/,/g, ''));
  const base = parse(pricings.GBP?.[2]);
  if (!Number.isFinite(base) || base <= 0) return {};

  const rates: Record<string, number> = { GBP: 1 };
  for (const [code, entry] of Object.entries(pricings)) {
    const amount = parse(entry?.[2]);
    if (code !== 'GBP' && Number.isFinite(amount) && amount > 0)
      rates[code] = amount / base;
  }
  return rates;
}
