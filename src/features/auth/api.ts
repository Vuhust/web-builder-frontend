import { apiFetch, apiUrl } from "@/lib/apiBase";
import {
  clearSession,
  setSession,
  type AuthUser,
} from "@/lib/authSession";

export type AuthOptions = {
  devLoginEnabled: boolean;
  googleEnabled: boolean;
  googleClientId: string;
};

export async function fetchAuthOptions(): Promise<AuthOptions> {
  const res = await fetch(apiUrl("/api/auth/options"));
  const json = await res.json();
  if (!json.success) throw new Error(json.message || "Load auth options failed");
  return json.data as AuthOptions;
}

export async function loginDevSso(input: {
  email: string;
  name: string;
}): Promise<{ accessToken: string; user: AuthUser }> {
  const res = await fetch(apiUrl("/api/auth/sso/dev"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(input),
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || "Login failed");
  const data = json.data as { accessToken: string; user: AuthUser };
  setSession(data.accessToken, data.user);
  return data;
}

export async function loginGoogleSso(idToken: string): Promise<{
  accessToken: string;
  user: AuthUser;
}> {
  const res = await fetch(apiUrl("/api/auth/sso/google"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  const json = await res.json();
  if (!json.success) throw new Error(json.message || "Google login failed");
  const data = json.data as { accessToken: string; user: AuthUser };
  setSession(data.accessToken, data.user);
  return data;
}

export async function fetchMe(): Promise<AuthUser> {
  const res = await apiFetch("/api/auth/me");
  const json = await res.json();
  if (!json.success) {
    clearSession();
    throw new Error(json.message || "Unauthorized");
  }
  const user = json.data as AuthUser;
  const token = localStorage.getItem("sb_access_token");
  if (token) setSession(token, user);
  return user;
}

export function logout() {
  clearSession();
}
