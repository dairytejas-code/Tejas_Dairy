import {
  createContext,
  useContext,
  useState,
  useEffect,
  useMemo,
  useCallback,
} from "react";
import axiosLib from "axios";
import toast from "react-hot-toast";

const AppContext = createContext(null);

const BASE_URL = import.meta.env.VITE_BASE_URL || "http://localhost:5000";
const TOKEN_KEY = "td_auth_token";

// 1. SYNCHRONOUSLY grab the token before React even starts rendering
const initialToken = localStorage.getItem(TOKEN_KEY) || "";

// 2. Attach the token to the Axios instance immediately to prevent the refresh bug
export const http = axiosLib.create({
  baseURL: BASE_URL,
  withCredentials: true,
  timeout: 20000,
  headers: {
    "Content-Type": "application/json",
    ...(initialToken ? { Authorization: `Bearer ${initialToken}` } : {}),
  },
});

export const AppProvider = ({ children }) => {
  const [userToken, setUserTokenState] = useState(initialToken);

  // Persist token & update Authorization header atomically
  const setUserToken = useCallback((token) => {
    setUserTokenState(token);
    if (token) {
      http.defaults.headers.common["Authorization"] = `Bearer ${token}`;
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      delete http.defaults.headers.common["Authorization"];
      localStorage.removeItem(TOKEN_KEY);
    }
  }, []);

  // Global 401 interceptor
  useEffect(() => {
    const id = http.interceptors.response.use(
      (res) => res,
      (err) => {
        if (err.response?.status === 401) {
          setUserToken("");
          toast.error("Session expired. Please log in again.");
        }
        return Promise.reject(err);
      },
    );
    return () => http.interceptors.response.eject(id);
  }, [setUserToken]);

  const logout = useCallback(() => {
    setUserToken("");
    toast.success("Logged out securely.");
  }, [setUserToken]);

  /**
   * Typed API helper — wraps http with error toasts + re-throw.
   * Components only need to handle loading state; errors are auto-toasted.
   */
  const apiRequest = useCallback(async (method, url, data = null) => {
    try {
      const res = await http({ method, url, data });
      return res.data;
    } catch (error) {
      const msg =
        error.response?.data?.message ||
        (error.code === "ECONNABORTED"
          ? "Request timed out."
          : "Unexpected error occurred.");
      toast.error(msg);
      throw error;
    }
  }, []);

  const value = useMemo(
    () => ({ axios: http, userToken, setUserToken, logout, apiRequest, toast }),
    [userToken, setUserToken, logout, apiRequest],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

export const useAppContext = () => {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useAppContext must be used within <AppProvider>");
  return ctx;
};
