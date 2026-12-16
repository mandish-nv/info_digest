import axios from "axios";
import { clearSession, getToken } from "../utils/session";

export const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api/v1";

const client = axios.create({ baseURL: API_URL });

client.interceptors.request.use((config) => {
  const token = getToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

client.interceptors.response.use(
  (response) => response,
  (error) => {
    // Expired/invalid token on an authenticated request: drop the session.
    if (error.response?.status === 401 && error.config?.headers?.Authorization) {
      clearSession();
    }
    return Promise.reject(error);
  }
);

/** Best-effort human readable message from an API error. */
export function getErrorMessage(error, fallback = "Something went wrong.") {
  return error.response?.data?.message || error.response?.data?.error || error.message || fallback;
}

export default client;
