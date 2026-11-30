const ACCESS_KEY = "wss_at";
const REFRESH_KEY = "wss_rt";

let _access: string | null = null;
let _refresh: string | null = null;

export const tokenStore = {
  load() {
    if (typeof window === "undefined") return;
    _access = localStorage.getItem(ACCESS_KEY);
    _refresh = localStorage.getItem(REFRESH_KEY);
  },
  set(access: string, refresh: string) {
    _access = access;
    _refresh = refresh;
    if (typeof window !== "undefined") {
      localStorage.setItem(ACCESS_KEY, access);
      localStorage.setItem(REFRESH_KEY, refresh);
    }
  },
  clear() {
    _access = null;
    _refresh = null;
    if (typeof window !== "undefined") {
      localStorage.removeItem(ACCESS_KEY);
      localStorage.removeItem(REFRESH_KEY);
    }
  },
  getAccess: () => _access,
  getRefresh: () => _refresh,
};
