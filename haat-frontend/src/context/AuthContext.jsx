import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { authApi } from "../api/services.js";
import { SESSION_EXPIRED_EVENT, tokenStore } from "../api/axios.js";
import { useToast } from "./ToastContext.jsx";

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const toast = useToast();
  const [user, setUser] = useState(null);
  const [initializing, setInitializing] = useState(true);
  const [authModal, setAuthModal] = useState(null); // "login" | "register" | null
  const userRef = useRef(null);
  userRef.current = user;

  // Restore the session from cookies / stored token on first load.
  useEffect(() => {
    let active = true;
    authApi
      .currentUser()
      .then((res) => active && setUser(res.data))
      .catch(() => active && setUser(null))
      .finally(() => active && setInitializing(false));
    return () => {
      active = false;
    };
  }, []);

  // The axios interceptor fires this when the refresh token is also rejected.
  useEffect(() => {
    const onExpired = () => {
      if (userRef.current) {
        toast.error("Your session expired. Log in again to continue.");
        setAuthModal("login");
      }
      setUser(null);
    };
    window.addEventListener(SESSION_EXPIRED_EVENT, onExpired);
    return () => window.removeEventListener(SESSION_EXPIRED_EVENT, onExpired);
  }, [toast]);

  const login = useCallback(async ({ identifier, password }) => {
    const value = identifier.trim().toLowerCase();
    const payload = value.includes("@") ? { email: value, password } : { username: value, password };
    const res = await authApi.login(payload);
    tokenStore.set({ accessToken: res.data?.accessToken, refreshToken: res.data?.refreshToken });
    setUser(res.data?.user || null);
    return res;
  }, []);

  const register = useCallback((formData) => authApi.register(formData), []);

  const logout = useCallback(async () => {
    try {
      const res = await authApi.logout();
      toast.success(res.message || "Logged out");
    } catch {
      toast.info("Logged out on this device.");
    } finally {
      tokenStore.clear();
      setUser(null);
    }
  }, [toast]);

  const value = useMemo(
    () => ({
      user,
      isAdmin: user?.role === "admin",
      initializing,
      login,
      register,
      logout,
      authModal,
      openAuth: (mode = "login") => setAuthModal(mode),
      closeAuth: () => setAuthModal(null),
    }),
    [user, initializing, login, register, logout, authModal]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used inside AuthProvider");
  return context;
}
