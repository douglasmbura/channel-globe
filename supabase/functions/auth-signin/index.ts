// Edge function: rate-limited email/password sign-in proxy.
// Enforces per-IP burst limits before delegating to Supabase Auth.
import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";
import { z } from "npm:zod@3";

const SUPABASE_URL = Deno.env.get("SUPABASE_URL")!;
const SUPABASE_ANON_KEY = Deno.env.get("SUPABASE_ANON_KEY") ?? Deno.env.get("SUPABASE_PUBLISHABLE_KEY")!;
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;

// Sliding-window limits per client IP.
// signin: 8 attempts / 60s, then blocked 10 min.
// signup: 4 attempts / 5min, then blocked 30 min.
const LIMITS = {
  signin: { max: 8, window: 60, block: 600 },
  signup: { max: 4, window: 300, block: 1800 },
} as const;

const Body = z.object({
  action: z.enum(["signin", "signup"]),
  email: z.string().email().max(254),
  password: z.string().min(8).max(200),
});

function clientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim();
  return req.headers.get("cf-connecting-ip")
    ?? req.headers.get("x-real-ip")
    ?? "0.0.0.0";
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Method not allowed" }), {
      status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  let parsed;
  try {
    parsed = Body.safeParse(await req.json());
  } catch {
    return new Response(JSON.stringify({ error: "Invalid JSON" }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  if (!parsed.success) {
    return new Response(JSON.stringify({ error: parsed.error.flatten().fieldErrors }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  const { action, email, password } = parsed.data;

  const ip = clientIp(req);
  const cfg = LIMITS[action];
  const endpoint = `auth:${action}`;

  const admin = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: rl, error: rlErr } = await admin.rpc("check_rate_limit", {
    _ip: ip, _endpoint: endpoint,
    _max_hits: cfg.max, _window_secs: cfg.window, _block_secs: cfg.block,
  });
  if (rlErr) {
    console.error("rate_limit_error", rlErr);
    return new Response(JSON.stringify({ error: "Service unavailable" }), {
      status: 503, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
  const row = Array.isArray(rl) ? rl[0] : rl;
  if (!row?.allowed) {
    const retry = row?.retry_after ?? cfg.block;
    return new Response(JSON.stringify({
      error: "Too many attempts. Please try again later.",
      retry_after: retry,
    }), {
      status: 429,
      headers: { ...corsHeaders, "Content-Type": "application/json", "Retry-After": String(retry) },
    });
  }

  // Delegate to Supabase Auth using the anon client (never expose service role to end user).
  const anon = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data, error } = action === "signin"
    ? await anon.auth.signInWithPassword({ email, password })
    : await anon.auth.signUp({ email, password });

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }

  return new Response(JSON.stringify({ session: data.session, user: data.user }), {
    status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
});
