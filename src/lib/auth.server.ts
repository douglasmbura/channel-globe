// Server-only helpers for the rate-limited email/password auth gate.
// Ported from the Supabase edge function `auth-signin`.
import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/integrations/supabase/types";

// Sliding-window limits per client IP.
// signin: 8 attempts / 60s, then blocked 10 min.
// signup: 4 attempts / 5min, then blocked 30 min.
export const LIMITS = {
  signin: { max: 8, window: 60, block: 600 },
  signup: { max: 4, window: 300, block: 1800 },
} as const;

export type AuthAction = keyof typeof LIMITS;

function isNewSupabaseApiKey(value: string): boolean {
  return value.startsWith("sb_publishable_") || value.startsWith("sb_secret_");
}

function createSupabaseFetch(key: string): typeof fetch {
  return (input, init) => {
    const headers = new Headers(init?.headers);
    if (isNewSupabaseApiKey(key) && headers.get("Authorization") === `Bearer ${key}`) {
      headers.delete("Authorization");
    }
    headers.set("apikey", key);
    return fetch(input, { ...init, headers });
  };
}

function env(name: string): string {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

function publicKey(): string {
  return (
    process.env["SUPABASE_PUBLISHABLE_KEY"] ??
    process.env["SUPABASE_ANON_KEY"] ??
    (() => {
      throw new Error("Missing environment variable: SUPABASE_PUBLISHABLE_KEY");
    })()
  );
}

/** Service-role client — only used for the rate-limit RPC. */
function adminClient() {
  const key = env("SUPABASE_SERVICE_ROLE_KEY");
  return createClient<Database>(env("SUPABASE_URL"), key, {
    global: { fetch: createSupabaseFetch(key) },
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
  });
}

/** Anon client — performs the actual auth call, never sees the service role. */
function anonClient() {
  const key = publicKey();
  return createClient<Database>(env("SUPABASE_URL"), key, {
    global: { fetch: createSupabaseFetch(key) },
    auth: { persistSession: false, autoRefreshToken: false, storage: undefined },
  });
}

export function clientIpFromHeaders(headers: Headers): string {
  const xff = headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0]!.trim();
  return (
    headers.get("cf-connecting-ip") ?? headers.get("x-real-ip") ?? "0.0.0.0"
  );
}

export async function checkRateLimit(
  ip: string,
  action: AuthAction,
): Promise<{ allowed: boolean; retryAfter: number }> {
  const cfg = LIMITS[action];
  const { data, error } = await adminClient().rpc("check_rate_limit", {
    _ip: ip,
    _endpoint: `auth:${action}`,
    _max_hits: cfg.max,
    _window_secs: cfg.window,
    _block_secs: cfg.block,
  });
  if (error) {
    console.error("rate_limit_error", error);
    throw new Error("Service unavailable");
  }
  const row = Array.isArray(data) ? data[0] : data;
  return {
    allowed: Boolean(row?.allowed),
    retryAfter: Number(row?.retry_after ?? cfg.block),
  };
}

export async function performAuth(
  action: AuthAction,
  email: string,
  password: string,
) {
  const supabase = anonClient();
  const { data, error } =
    action === "signin"
      ? await supabase.auth.signInWithPassword({ email, password })
      : await supabase.auth.signUp({ email, password });

  if (error) throw new Error(error.message);
  return { session: data.session, user: data.user };
}
