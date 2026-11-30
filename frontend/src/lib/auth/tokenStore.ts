const ACCESS_KEY = "wss_at";
const REFRESH_KEY = "wss_rt";

let _access: string | null = null;
let _refresh: string | null = null;
let _loaded = false;

/**
 * Tokens are read from localStorage on first access, so any request can call
 * getAccess() without waiting for a provider effect to run load() first.
 */
function ensureLoaded() {
  if (_loaded || typeof window === "undefined") return;
  _loaded = true;
  _access = localStorage.getItem(ACCESS_KEY);
  _refresh = localStorage.getItem(REFRESH_KEY);
}

export const tokenStore = {
  load() {
    ensureLoaded();
  },
  set(access: string, refresh: string) {
    _loaded = true;
    _access = access;
    _refresh = refresh;
    if (typeof window !== "undefined") {
      localStorage.setItem(ACCESS_KEY, access);
      localStorage.setItem(REFRESH_KEY, refresh);
    }
  },
  clear() {
    _loaded = true;
    _access = null;
    _refresh = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem(ACCESS_KEY);
      localStorage.removeItem(REFRESH_KEY);
    }
  },
  getAccess: () => {
    ensureLoaded();
    return _access;
  },
  getRefresh: () => {
    ensureLoaded();
    return _refresh;
  },
};
