import { cache } from "react";
import { ssrProxyFetch } from "@/lib/server/ssr-proxy";
import type { SsrProxyTargetBackend } from "@/lib/server/ssr-proxy";
import type { Mode } from "@/types/storefront";
import type { ThemeConfig, ThemeMode } from "@/types/theme";

const STOREFRONT_CACHE_SECONDS = 60;

export interface UpstreamHttpError extends Error {
  statusCode: number;
  responseBody?: string;
  name: "UpstreamHttpError";
}

export function isUpstreamHttpError(err: unknown): err is UpstreamHttpError {
  return (
    err !== null &&
    typeof err === "object" &&
    "statusCode" in err &&
    "name" in err &&
    err.name === "UpstreamHttpError" &&
    typeof (err as UpstreamHttpError).statusCode === "number"
  );
}

function modeToTargetBackend(mode: Mode): SsrProxyTargetBackend {
  return mode as SsrProxyTargetBackend;
}

async function fetchJsonViaProxy<T>(
  path: string,
  targetBackend: SsrProxyTargetBackend,
  revalidate = STOREFRONT_CACHE_SECONDS
): Promise<T> {
  const res = await ssrProxyFetch<Response>({ path, method: "GET", targetBackend, revalidate });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    const err = new Error(`Upstream request failed ${res.status}: ${text}`) as UpstreamHttpError;
    err.name = "UpstreamHttpError";
    err.statusCode = res.status;
    err.responseBody = text;
    throw err;
  }
  return (await res.json()) as T;
}

export interface TrackingDetails {
  google_tag_manager_id?: string | null;
  google_analytics_id?: string | null;
  meta_pixel_id?: string | null;
}

export interface BusinessResponse {
  banner: string;
  business_id: string;
  logo: string;
  name: string;
  tracking?: TrackingDetails | null;
  theme_config?: ThemeConfig | null;
  theme_mode?: ThemeMode | null;
}

export interface OneTimeProductApiResponse {
  product_id: string;
  name: string;
  image?: string | null;
  price: number;
  currency: string;
  description?: string | null;
  price_detail?: {
    pay_what_you_want?: boolean;
  };
}

export interface RecurringProductApiResponse {
  product_id: string;
  name: string;
  image?: string | null;
  price: number;
  currency: string;
  description?: string | null;
  price_detail?: {
    payment_frequency_count?: number;
    payment_frequency_interval?: string;
    trial_period_days?: number;
  };
}


async function getBusinessUncached(mode: Mode, slug: string) {
  const path = `/storefront/${encodeURIComponent(slug)}`;
  return fetchJsonViaProxy<BusinessResponse>(path, modeToTargetBackend(mode));
}

async function getProductsUncached(
  mode: Mode,
  slug: string,
  opts: { recurring: boolean; page_size?: number } = { recurring: false }
): Promise<{ items: Array<OneTimeProductApiResponse | RecurringProductApiResponse> }> {
  const params = new URLSearchParams();
  params.set("recurring", String(opts.recurring));
  params.set("page_size", String(opts.page_size ?? 100));
  const path = `/storefront/${encodeURIComponent(slug)}/products?${params.toString()}`;
  return fetchJsonViaProxy<{ items: Array<OneTimeProductApiResponse | RecurringProductApiResponse> }>(
    path,
    modeToTargetBackend(mode)
  );
}

export const getBusiness = cache(getBusinessUncached);

const getProductsCached = cache(getProductsUncached);

export async function getProducts(
  mode: Mode,
  slug: string,
  opts: { recurring: false; page_size?: number }
): Promise<{ items: OneTimeProductApiResponse[] }>;
export async function getProducts(
  mode: Mode,
  slug: string,
  opts: { recurring: true; page_size?: number }
): Promise<{ items: RecurringProductApiResponse[] }>;
export async function getProducts(
  mode: Mode,
  slug: string,
  opts: { recurring: boolean; page_size?: number } = { recurring: false }
): Promise<{ items: Array<OneTimeProductApiResponse | RecurringProductApiResponse> }> {
  return getProductsCached(mode, slug, opts);
}
