import createClient from "openapi-fetch";
import type { paths } from "./generated/schema.d.ts";
import { AUTH_EXPIRED_EVENT } from "../auth/events";
import { tokenStore } from "../auth/tokenStore";

let isRefreshing = false;
let refreshPromise: Promise<boolean> | null = null;

async function attemptRefresh(): Promise<boolean> {
  const rt = tokenStore.getRefresh();
  if (!rt) return false;

  const res = await fetch("/api/v1/auth/refresh", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: rt }),
  });

  if (!res.ok) return false;

  const data = await res.json();
  tokenStore.set(data.access_token, data.refresh_token);
  return true;
}

/**
 * Headers to send: the request's own headers (openapi-fetch passes a Request
 * that already carries Content-Type: application/json), plus any headers in
 * init, plus the login token. Building them from init alone would drop
 * Content-Type, and the backend then rejects every POST with a body.
 */
function headersWithToken(
  input: RequestInfo | URL,
  init: RequestInit | undefined,
  token: string | null,
): Headers {
  const headers = new Headers(input instanceof Request ? input.headers : undefined);
  new Headers(init?.headers).forEach((value, key) => headers.set(key, value));
  if (token) headers.set("Authorization", `Bearer ${token}`);
  return headers;
}

const authFetch: typeof fetch = async (input, init) => {
  // A request body can be read only once, so keep a copy for the retry after a token refresh.
  const retryInput = input instanceof Request ? input.clone() : input;
  const headers = headersWithToken(input, init, tokenStore.getAccess());

  const response = await fetch(input, { ...init, headers });

  if (response.status !== 401) return response;

  if (!isRefreshing) {
    isRefreshing = true;
    refreshPromise = attemptRefresh().finally(() => {
      isRefreshing = false;
      refreshPromise = null;
    });
  }

  const refreshed = await refreshPromise!;

  if (!refreshed) {
    tokenStore.clear();
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent(AUTH_EXPIRED_EVENT));
    }
    return response;
  }

  const retryHeaders = headersWithToken(retryInput, init, tokenStore.getAccess());
  return fetch(retryInput, { ...init, headers: retryHeaders });
};

export const authApiClient = createClient<paths>({
  baseUrl: "/",
  fetch: authFetch,
});
