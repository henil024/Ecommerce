import axios from "axios";

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api/v1"
).replace(/\/$/, "");

const ACCESS_KEY = "haat.accessToken";
const REFRESH_KEY = "haat.refreshToken";

/**
 * Token fallback store. The backend sets HTTP-only cookies (primary auth);
 * these copies are only used for the `Authorization: Bearer` header and the
 * `refreshToken` body field when cookies are unavailable (e.g. Safari on http).
 */
export const tokenStore = {
  getAccess() {
    try {
      return localStorage.getItem(ACCESS_KEY);
    } catch {
      return null;
    }
  },
  getRefresh() {
    try {
      return localStorage.getItem(REFRESH_KEY);
    } catch {
      return null;
    }
  },
  set({ accessToken, refreshToken } = {}) {
    try {
      if (accessToken) localStorage.setItem(ACCESS_KEY, accessToken);
      if (refreshToken) localStorage.setItem(REFRESH_KEY, refreshToken);
    } catch {
      /* storage unavailable — cookies still work */
    }
  },
  clear() {
    try {
      localStorage.removeItem(ACCESS_KEY);
      localStorage.removeItem(REFRESH_KEY);
    } catch {
      /* ignore */
    }
  },
};

export const SESSION_EXPIRED_EVENT = "haat:session-expired";

const api = axios.create({
  baseURL: API_BASE_URL,
  withCredentials: true,
});

// Attach the latest access token on every request (also on retries).
api.interceptors.request.use((config) => {
  const token = tokenStore.getAccess();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Requests where a 401 means "bad credentials", not "expired token".
const NO_REFRESH_PATHS = ["/users/login", "/users/register", "/users/refresh-token"];

// A single in-flight refresh shared by all concurrent 401s.
let refreshPromise = null;

function refreshAccessToken() {
  if (!refreshPromise) {
    const refreshToken = tokenStore.getRefresh();
    refreshPromise = axios
      .post(
        `${API_BASE_URL}/users/refresh-token`,
        refreshToken ? { refreshToken } : {},
        { withCredentials: true }
      )
      .then((res) => {
        const data = res.data?.data || {};
        tokenStore.set({ accessToken: data.accessToken, refreshToken: data.refreshToken });
        return data.accessToken;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const original = error.config;
    const status = error.response?.status;
    const url = original?.url || "";

    const canRefresh =
      status === 401 &&
      original &&
      !original._retry &&
      !NO_REFRESH_PATHS.some((path) => url.includes(path));

    if (!canRefresh) {
      return Promise.reject(error);
    }

    original._retry = true;
    try {
      await refreshAccessToken();
      // The request interceptor re-attaches the fresh token.
      return api(original);
    } catch {
      tokenStore.clear();
      window.dispatchEvent(new Event(SESSION_EXPIRED_EVENT));
      return Promise.reject(error);
    }
  }
);

export default api;
