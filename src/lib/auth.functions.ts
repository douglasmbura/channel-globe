import { createServerFn } from "@tanstack/react-start";
import { getRequestHeaders, setResponseHeader, setResponseStatus } from "@tanstack/react-start/server";
import { z } from "zod";

const Input = z.object({
  action: z.enum(["signin", "signup"]),
  email: z.string().email().max(254),
  password: z.string().min(8).max(200),
});

/**
 * Rate-limited email/password auth gate (migrated from the `auth-signin`
 * edge function). Returns a discriminated result instead of throwing so the
 * UI can render friendly messages.
 */
export const authGate = createServerFn({ method: "POST" })
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data }) => {
    const {
      clientIpFromHeaders,
      checkRateLimit,
      performAuth,
    } = await import("./auth.server");

    const headers = new Headers(getRequestHeaders() as unknown as Record<string, string>);
    const ip = clientIpFromHeaders(headers);

    const { allowed, retryAfter } = await checkRateLimit(ip, data.action);
    if (!allowed) {
      setResponseStatus(429);
      setResponseHeader("Retry-After", String(retryAfter));
      return {
        ok: false as const,
        error: "Too many attempts. Please try again later.",
        retry_after: retryAfter,
      };
    }

    try {
      const result = await performAuth(data.action, data.email, data.password);
      return { ok: true as const, ...result };
    } catch (err) {
      return {
        ok: false as const,
        error: err instanceof Error ? err.message : "Authentication failed",
      };
    }
  });
