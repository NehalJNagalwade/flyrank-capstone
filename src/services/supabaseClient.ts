import type { AuthSession, UserRole } from "../types/niexcord";

interface SupabaseAuthResponse {
  access_token?: string;
  user?: {
    id: string;
    email?: string;
    user_metadata?: {
      handle?: string;
      display_name?: string;
      role?: UserRole;
    };
  };
  error_description?: string;
  msg?: string;
}

function getEnvValue(key: "VITE_SUPABASE_URL" | "VITE_SUPABASE_PUBLISHABLE_KEY"): string {
  const env = import.meta.env as Record<string, string | undefined>;
  return (env[key] ?? "").trim();
}

export function isSupabaseConfigured(): boolean {
  const url = getEnvValue("VITE_SUPABASE_URL");
  const key = getEnvValue("VITE_SUPABASE_PUBLISHABLE_KEY");
  return Boolean(url && key && url.startsWith("https://"));
}

export function getSupabaseStatus(): {
  configured: boolean;
  mode: "supabase" | "local-fallback";
} {
  const configured = isSupabaseConfigured();
  return {
    configured,
    mode: configured ? "supabase" : "local-fallback",
  };
}

export async function signInWithSupabase(
  email: string,
  password: string
): Promise<AuthSession | null> {
  if (!isSupabaseConfigured()) return null;
  const url = getEnvValue("VITE_SUPABASE_URL");
  const key = getEnvValue("VITE_SUPABASE_PUBLISHABLE_KEY");

  const response = await fetch(`${url}/auth/v1/token?grant_type=password`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: key,
    },
    body: JSON.stringify({ email, password }),
  });

  const data = (await response.json()) as SupabaseAuthResponse;
  if (!response.ok || !data.access_token || !data.user) {
    throw new Error(data.error_description || data.msg || "Supabase authentication failed.");
  }

  const handle =
    data.user.user_metadata?.handle ||
    email.split("@")[0].replace(/[^a-zA-Z0-9_]/g, "") ||
    "neix";
  const displayName = data.user.user_metadata?.display_name || handle;
  const initials = displayName.slice(0, 2).toUpperCase();

  return {
    provider: "supabase",
    token: data.access_token,
    user: {
      id: data.user.id,
      initials,
      displayName,
      handle,
      email: data.user.email || email,
      shareUrl: `niexcord.app/u/${handle}`,
      verified: true,
      role: data.user.user_metadata?.role === "admin" ? "admin" : "user",
    },
  };
}

export async function signUpWithSupabase(
  displayName: string,
  handle: string,
  email: string,
  password: string
): Promise<AuthSession | null> {
  if (!isSupabaseConfigured()) return null;
  const url = getEnvValue("VITE_SUPABASE_URL");
  const key = getEnvValue("VITE_SUPABASE_PUBLISHABLE_KEY");

  const response = await fetch(`${url}/auth/v1/signup`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: key,
    },
    body: JSON.stringify({
      email,
      password,
      data: {
        handle,
        display_name: displayName,
        role: "user",
      },
    }),
  });

  const data = (await response.json()) as SupabaseAuthResponse;
  if (!response.ok || !data.user) {
    throw new Error(data.error_description || data.msg || "Supabase sign up failed.");
  }

  return {
    provider: "supabase",
    token: data.access_token || `sb-pending-${data.user.id}`,
    user: {
      id: data.user.id,
      initials: displayName.slice(0, 2).toUpperCase(),
      displayName,
      handle,
      email,
      shareUrl: `niexcord.app/u/${handle}`,
      verified: false,
      role: "user",
    },
  };
}

export async function signOutFromSupabase(token: string): Promise<void> {
  if (!isSupabaseConfigured()) return;
  const url = getEnvValue("VITE_SUPABASE_URL");
  const key = getEnvValue("VITE_SUPABASE_PUBLISHABLE_KEY");

  await fetch(`${url}/auth/v1/logout`, {
    method: "POST",
    headers: {
      apikey: key,
      Authorization: `Bearer ${token}`,
    },
  });
}

export async function resetPasswordWithSupabase(email: string): Promise<boolean> {
  if (!isSupabaseConfigured()) return false;
  const url = getEnvValue("VITE_SUPABASE_URL");
  const key = getEnvValue("VITE_SUPABASE_PUBLISHABLE_KEY");

  const response = await fetch(`${url}/auth/v1/recover`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      apikey: key,
    },
    body: JSON.stringify({ email }),
  });

  if (!response.ok) {
    const data = (await response.json().catch(() => ({}))) as SupabaseAuthResponse;
    throw new Error(data.error_description || data.msg || "Unable to send password reset email.");
  }

  return true;
}
