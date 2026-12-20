// All backend calls go through this file.

const normalizeApiBaseUrl = (raw) => {
  const cleaned = String(raw || "").trim().replace(/\/+$/, "");
  if (!cleaned) return "http://localhost:5000/api";
  if (cleaned.endsWith("/api")) return cleaned;
  return `${cleaned}/api`;
};

const API_URL = normalizeApiBaseUrl(import.meta.env.VITE_API_URL);

const TOKEN_KEY = "cinematix_token";

export const getToken = () => localStorage.getItem(TOKEN_KEY);

export const setToken = (token) => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token);
  } else {
    localStorage.removeItem(TOKEN_KEY);
  }
};

const fetchWithTimeout = async (url, options, timeoutMs = 65000) => {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...options, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
};

const isDeployedHttpsOrigin = () =>
  typeof window !== "undefined" &&
  window.location.hostname !== "localhost" &&
  window.location.hostname !== "127.0.0.1";

export async function api(path, { method = "GET", body, timeoutMs = 65000 } = {}) {
  const headers = { "Content-Type": "application/json" };
  const token = getToken();

  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const isLocalApi = API_URL.includes("localhost") || API_URL.includes("127.0.0.1");

  if (isDeployedHttpsOrigin() && isLocalApi) {
    throw new Error(
      "Backend API URL is not configured for production. Set VITE_API_URL in Vercel Environment Variables to your Render API URL (ending with /api) and redeploy."
    );
  }

  const executeFetch = async (baseUrl) =>
    fetchWithTimeout(
      `${baseUrl}${normalizedPath}`,
      {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
      },
      timeoutMs
    );

  let response;
  const maxAttempts = method.toUpperCase() === "GET" ? 2 : 1;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      response = await executeFetch(API_URL);

      // Retry once on Render cold-start/gateway hiccups (502/503/504) for GET requests
      if (attempt < maxAttempts && [502, 503, 504].includes(response.status)) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }
      break;
    } catch (networkError) {
      if (networkError.name === "AbortError") {
        throw new Error(
          "Server took too long to respond (Render may be waking up). Please refresh and try again."
        );
      }

      // If localhost failed (e.g. Windows IPv6 resolution issue), retry with 127.0.0.1
      if (API_URL.includes("localhost")) {
        try {
          const fallbackUrl = API_URL.replace("localhost", "127.0.0.1");
          response = await executeFetch(fallbackUrl);
          break;
        } catch (e2) {
          if (e2.name === "AbortError") {
            throw new Error("Request timed out while contacting the server. Please try again.");
          }
        }
      }

      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1500));
        continue;
      }

      throw new Error(
        isDeployedHttpsOrigin()
          ? "Cannot reach the backend server. Please verify the Render backend service is running and VITE_API_URL is configured."
          : "Cannot reach the server. Please ensure the backend is running on port 5000."
      );
    }
  }

  let data = {};

  try {
    data = await response.json();
  } catch {
    // empty body
  }

  if (!response.ok) {
    if (
      response.status === 401 &&
      !path.startsWith("/auth/login") &&
      !path.startsWith("/auth/register")
    ) {
      window.dispatchEvent(new CustomEvent("cinematix-auth-expired"));
    }
    const err = new Error(data.message || "Something went wrong with the request");
    err.status = response.status;
    err.data = data;
    throw err;
  }

  return data;
}

// 1250 -> ₹1,250
export const money = (amount) =>
  "₹" + Number(amount || 0).toLocaleString("en-IN");

// Date -> YYYY-MM-DD (local time)
export const toDateKey = (date) => {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

// "2026-09-21" -> "Mon, 21 Sep"
export const formatDisplayDate = (dateKey) => {
  if (!dateKey) return "";
  const parts = dateKey.split("-").map(Number);
  if (parts.length < 3) return dateKey;
  const d = new Date(parts[0], parts[1] - 1, parts[2]);
  return d.toLocaleDateString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short"
  });
};

// Returns true if the scheduled show date & time have passed
export const isShowCompleted = (dateStr, timeStr) => {
  if (!dateStr) return false;
  const parts = dateStr.split("-").map(Number);
  if (parts.length < 3 || parts.some(isNaN)) return false;

  let hours = 23;
  let minutes = 59;
  if (timeStr && typeof timeStr === "string") {
    const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
    if (match) {
      hours = parseInt(match[1], 10);
      minutes = parseInt(match[2], 10);
      const meridiem = match[3]?.toUpperCase();
      if (meridiem === "PM" && hours < 12) hours += 12;
      if (meridiem === "AM" && hours === 12) hours = 0;
    }
  }

  const showDt = new Date(parts[0], parts[1] - 1, parts[2], hours, minutes, 0, 0);
  return showDt.getTime() <= Date.now();
};

export const formatBookingDateTime = (dateVal) => {
  if (!dateVal) return "";
  const d = new Date(dateVal);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
};

const isAllLocationOption = (value, type) => {
  if (!value || !String(value).trim()) return true;
  const norm = String(value).trim().toLowerCase();
  return norm === "all" || norm === `all ${type}`;
};

export const isLocationFiltered = ({ state, district, city } = {}) =>
  !isAllLocationOption(state, "states") ||
  !isAllLocationOption(district, "districts") ||
  !isAllLocationOption(city, "cities");

export const buildLocationQuery = ({ state, district, city } = {}) => {
  const params = new URLSearchParams();
  if (!isAllLocationOption(state, "states")) params.set("state", state.trim());
  if (!isAllLocationOption(district, "districts")) params.set("district", district.trim());
  if (!isAllLocationOption(city, "cities")) params.set("city", city.trim());
  const qs = params.toString();
  return qs ? `?${qs}` : "";
};

export const matchesTheatreLocation = (theatre, { state, district, city } = {}) => {
  if (!theatre) return false;

  if (!isAllLocationOption(state, "states")) {
    const tState = (theatre.state || "").trim().toLowerCase();
    if (!tState || tState !== state.trim().toLowerCase()) return false;
  }

  if (!isAllLocationOption(district, "districts")) {
    const tDistrict = (theatre.district || "").trim().toLowerCase();
    if (!tDistrict || tDistrict !== district.trim().toLowerCase()) return false;
  }

  if (!isAllLocationOption(city, "cities")) {
    const targetCity = city.trim().toLowerCase();
    const tCity = (theatre.city || "").trim().toLowerCase();
    if (tCity) {
      if (tCity !== targetCity) return false;
    } else {
      const escaped = city.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const locRegex = new RegExp(`\\b${escaped}\\b`, "i");
      if (!theatre.location || !locRegex.test(theatre.location)) return false;
    }
  }

  return true;
};
