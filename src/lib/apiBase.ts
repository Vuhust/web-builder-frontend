/**
 * Backend API base URL (Spring Boot).
 * Set in .env.local / Vercel: NEXT_PUBLIC_API_BASE_URL=http://localhost:8080
 */
import { getAccessToken } from "@/lib/authSession";

export function getApiBaseUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_API_BASE_URL || "").trim();
  if (raw) return raw.replace(/\/$/, "");
  // Local fallback when NEXT_PUBLIC_* was not baked into the production build
  if (typeof window !== "undefined") {
    const host = window.location.hostname;
    if (host === "localhost" || host === "127.0.0.1") {
      return "http://localhost:8080";
    }
  }
  throw new Error(
    "Missing NEXT_PUBLIC_API_BASE_URL. Add it to .env.local (e.g. http://localhost:8080)."
  );
}

/** Build absolute backend URL from a path starting with /api/... */
export function apiUrl(path: string): string {
  const base = getApiBaseUrl();
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${base}${p}`;
}

/** fetch() to backend with Bearer token when logged in */
export async function apiFetch(path: string, init: RequestInit = {}) {
  const headers = new Headers(init.headers);
  const token = getAccessToken();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return fetch(apiUrl(path), { ...init, headers });
}
