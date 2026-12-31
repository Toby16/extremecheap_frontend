/** [symbol, currency name, amount as text], for example ["£", "pound sterling", "1629"] */
export type RawPricing = [symbol: string, name: string, amount: string];

export interface RawDevice {
  id: number;
  device_model: string;
  device_brand_name: string;
  device_category: string; // this is the brand slug, for example "samsung"
  device_description?: { description?: string; specs?: string[] };
  device_images?: string[];
  /** discount, GBP_ (the usual price) and GBP (the current price) */
  device_pricings?: Record<string, RawPricing>;
}

/** { phones: [ { samsung: "logo.png" }, ... ], laptops: [...], consoles: [...] } */
export type RawCategories = Record<string, Record<string, string>[]>;

export interface RawCategoriesResponse {
  status_code: number;
  message: string;
  data: RawCategories;
}

export interface RawListResponse {
  status_code: number;
  message: string;
  device: string;
  category: string;
  page: number;
  data: RawDevice[];
}

export interface RawSearchResponse {
  status: boolean;
  message: string;
  device: string;
  search_input: string;
  results: RawDevice[];
}

export interface RawPricingsResponse {
  status_code: number;
  message: string;
  device_brand_name: string;
  device_pricings: Record<string, RawPricing>;
}

export interface RawSignupResponse {
  statusCode?: number;
  message?: string;
  email?: string;
  username?: string;
}

export interface RawLoginResponse {
  statusCode?: number;
  message?: string;
  token?: string;
}

export interface RawActivationRequestResponse {
  statusCode?: number;
  message?: string;
  verification_url?: string;
  qr_code?: string;
}

export interface RawVerifyResponse {
  statusCode?: number;
  message?: string;
  token?: string; // not used: we only treat this as "the account is now active"
}
