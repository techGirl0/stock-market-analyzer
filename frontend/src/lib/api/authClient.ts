import createClient from "openapi-fetch";
import type { paths } from "./generated/schema.d.ts";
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

const authFetch: typeof fetch = async (input, init) => {
  const access = tokenStore.getAccess();
  const headers = new Headers(init?.headers);
  if (access) headers.set("Authorization", `Bearer ${access}`);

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
      window.dispatchEvent(new CustomEvent("auth:expired"));
    }
    return response;
  }

  const newAccess = tokenStore.getAccess();
  const retryHeaders = new Headers(init?.headers);
  if (newAccess) retryHeaders.set("Authorization", `Bearer ${newAccess}`);
  return fetch(input, { ...init, headers: retryHeaders });
};

export const authApiClient = createClient<paths>({
  baseUrl: "/",
  fetch: authFetch,
});
