const PRODUCTION_API_URL = "https://vcetplacement.onrender.com";
const LOCAL_DEV_API_URL = "http://localhost:5000";

function resolveApiBaseUrl() {
  const configured = import.meta.env.VITE_API_BASE_URL;
  if (configured && String(configured).trim()) {
    return String(configured).trim().replace(/\/+$/, "");
  }
  // Never silently send local dev/test traffic to the production backend.
  return import.meta.env.PROD ? PRODUCTION_API_URL : LOCAL_DEV_API_URL;
}

export const API_BASE_URL = resolveApiBaseUrl();

export function getAdminAuthHeaders() {
  const token = localStorage.getItem("adminToken");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

export function clearAdminSession() {
  localStorage.removeItem("isAdminLoggedIn");
  localStorage.removeItem("adminToken");
  localStorage.removeItem("adminId");
}
