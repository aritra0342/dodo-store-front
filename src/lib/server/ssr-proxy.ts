import "server-only";

/**
 * Server-side only: calls to the SSR proxy.
 * Proxy URL (SSR_PROXY_URL) and secret (SSR_PROXY_SECRET) are read from process.env only and must never be exposed to the client.
 */

function getProxyBase(): string {
  const base = process.env.SSR_PROXY_URL;
  if (!base) {
    throw new Error("SSR_PROXY_URL is not set. Configure it in your server environment.");
  }
  return base.replace(/\/$/, "");
}

export type SsrProxyTargetBackend = "live" | "test" | "internal" | "affiliates";

export interface SsrProxyOptions {
  /** Backend path (e.g. /api/...) */
  path: string;
  /** HTTP method */
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE" | "HEAD";
  /** Target backend; proxy sends this as X-Target-Backend (and strips it before forwarding) */
  targetBackend: SsrProxyTargetBackend;
  /** Optional JSON body; Content-Type application/json is set when provided */
  body?: unknown;
  /** Revalidate in seconds for GET requests (ISR); omit or use cache: "no-store" */
  revalidate?: number | false;
  /** Optional extra fetch options (headers here are merged; do not pass X-Proxy-Secret or X-Target-Backend) */
  init?: Omit<RequestInit, "method" | "body" | "headers"> & {
    headers?: Record<string, string>;
  };
}

/**
 * Performs a server-side request to the SSR proxy.
 * Uses process.env.SSR_PROXY_SECRET only; never expose this or call from the client.
 */
export async function ssrProxyFetch<T = Response>(options: SsrProxyOptions): Promise<T> {
  const secret = process.env.SSR_PROXY_SECRET;
  if (!secret) {
    throw new Error("SSR_PROXY_SECRET is not set. Configure it in your server environment.");
  }

  const { path, targetBackend, method = "GET", body, revalidate, init } = options;
  const base = getProxyBase();
  const url = `${base}${path.startsWith("/") ? path : `/${path}`}`;

  const headers: Record<string, string> = {
    "X-Proxy-Secret": secret,
    "X-Target-Backend": targetBackend,
    ...(init?.headers ?? {}),
  };

  if (body !== undefined) {
    headers["Content-Type"] = "application/json";
  }

  const cacheOption: RequestInit["cache"] | { next: { revalidate: number } } =
    method === "GET" && revalidate !== undefined && revalidate !== false
      ? { next: { revalidate } }
      : "no-store";

  const res = await fetch(url, {
    ...init,
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined,
    ...(typeof cacheOption === "object" ? { next: cacheOption.next } : { cache: cacheOption }),
  });

  return res as T;
}

/**
 * Convenience: GET request to the SSR proxy. Returns the raw Response.
 */
export async function ssrProxyGet(
  path: string,
  targetBackend: SsrProxyTargetBackend,
  init?: SsrProxyOptions["init"]
): Promise<Response> {
  return ssrProxyFetch<Response>({ path, method: "GET", targetBackend, init });
}

/**
 * Convenience: POST request with JSON body. Returns the raw Response.
 */
export async function ssrProxyPost(
  path: string,
  targetBackend: SsrProxyTargetBackend,
  body?: unknown,
  init?: SsrProxyOptions["init"]
): Promise<Response> {
  return ssrProxyFetch<Response>({ path, method: "POST", targetBackend, body, init });
}
