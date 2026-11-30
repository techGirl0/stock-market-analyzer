import createClient from "openapi-fetch";
import type { paths } from "./generated/schema.d.ts";

/**
 * Typed API client for the WolfStreet Signal backend.
 * Requests go to /api/... on the frontend's own origin; the Next.js rewrite
 * in next.config.ts proxies them to the backend (BACKEND_INTERNAL_URL), so
 * the browser never needs to know where the backend lives.
 */
export const apiClient = createClient<paths>({ baseUrl: "/" });
