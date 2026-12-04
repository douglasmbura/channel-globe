import "./lib/error-capture";

import { consumeLastCapturedError } from "./lib/error-capture";
import { renderErrorPage } from "./lib/error-page";
import { SEO_LANGUAGES } from "./lib/seo-head";
import { STATUS_OVERRIDE_HEADER } from "./lib/site";

type ServerEntry = {
  fetch: (request: Request, env: unknown, ctx: unknown) => Promise<Response> | Response;
};

let serverEntryPromise: Promise<ServerEntry> | undefined;

async function getServerEntry(): Promise<ServerEntry> {
  if (!serverEntryPromise) {
    serverEntryPromise = import("@tanstack/react-start/server-entry").then(
      (m) => (m.default ?? m) as ServerEntry,
    );
  }
  return serverEntryPromise;
}

// h3 swallows in-handler throws into a normal 500 Response with body
// {"unhandled":true,"message":"HTTPError"} — try/catch alone never fires for those.
async function normalizeCatastrophicSsrResponse(response: Response): Promise<Response> {
  if (response.status < 500) return response;
  const contentType = response.headers.get("content-type") ?? "";
  if (!contentType.includes("application/json")) return response;

  const body = await response.clone().text();
  if (!isH3SwallowedErrorBody(body)) return response;

  console.error(consumeLastCapturedError() ?? new Error(`h3 swallowed SSR error: ${body}`));
  return new Response(renderErrorPage(), {
    status: 500,
    headers: { "content-type": "text/html; charset=utf-8" },
  });
}

function isH3SwallowedErrorBody(body: string): boolean {
  try {
    const payload = JSON.parse(body) as { unhandled?: unknown; message?: unknown };
    return payload.unhandled === true && payload.message === "HTTPError";
  } catch {
    return false;
  }
}

/**
 * TanStack Router only renders 200, 404 or 500. A route that needs another status
 * (the channel page answers 503 during a playlist outage) sets STATUS_OVERRIDE_HEADER.
 */
function applyStatusOverride(response: Response): Response {
  const wanted = Number(response.headers.get(STATUS_OVERRIDE_HEADER));
  if (!response.headers.has(STATUS_OVERRIDE_HEADER)) return response;
  const headers = new Headers(response.headers);
  headers.delete(STATUS_OVERRIDE_HEADER);
  // Only replace a normal render: a 404/500 from the router stays as it is.
  const status =
    response.status === 200 && Number.isInteger(wanted) && wanted >= 200 && wanted <= 599 ? wanted : response.status;
  return new Response(response.body, { status, statusText: "", headers });
}

const LEGACY_PATHS = new Set(["/privacy", "/terms", "/who-we-are"]);

/** Pick the best supported language from Accept-Language, defaulting to English. */
function preferredLanguage(header: string | null): string {
  const supported = SEO_LANGUAGES as readonly string[];
  const ranked = (header ?? "")
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 };
    })
    .filter((x) => x.lang && !Number.isNaN(x.q))
    .sort((a, b) => b.q - a.q);
  return ranked.find((x) => supported.includes(x.lang))?.lang ?? "en";
}

/**
 * Redirects answered before rendering, so crawlers get real HTTP redirects instead
 * of a 200 page that redirects in JavaScript.
 */
function earlyRedirect(request: Request, url: URL): Response | null {
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  if (url.pathname === "/") {
    const target = new URL(`/${preferredLanguage(request.headers.get("accept-language"))}`, url);
    target.search = url.search;
    return new Response(null, {
      status: 302,
      headers: { location: target.toString(), vary: "Accept-Language", "cache-control": "private, max-age=0" },
    });
  }
  const path = url.pathname.replace(/\/$/, "");
  if (LEGACY_PATHS.has(path)) {
    const target = new URL(`/en${path}`, url);
    target.search = url.search;
    return Response.redirect(target.toString(), 301);
  }
  return null;
}

export default {
  async fetch(request: Request, env: unknown, ctx: unknown) {
    const url = new URL(request.url);
    // Canonical host is the bare domain; www is redirected to it permanently.
    if (url.hostname === "www.cartotv.com") {
      url.hostname = "cartotv.com";
      return Response.redirect(url.toString(), 301);
    }

    const early = earlyRedirect(request, url);
    if (early) return early;

    try {
      const handler = await getServerEntry();
      const response = await handler.fetch(request, env, ctx);
      const normalized = await normalizeCatastrophicSsrResponse(response);
      return applyStatusOverride(normalized);
    } catch (error) {
      console.error(error);
      return new Response(renderErrorPage(), {
        status: 500,
        headers: { "content-type": "text/html; charset=utf-8" },
      });
    }
  },
};
