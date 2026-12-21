import { cookieName, validSetupToken } from "./lib/setup";
import { defineMiddleware } from "astro:middleware";
import { env } from "cloudflare:workers";

// The first person to finish the EmDash wizard becomes the owner. Gate both
// the wizard and its mutation routes, even if a visitor bypasses the UI.
export const onRequest = defineMiddleware(async (context, next) => {
  if (import.meta.env.DEV) return next();

  const api = "/_emdash/api/setup";
  const setupApi = context.routePattern.startsWith(api) && context.routePattern !== api + "/status";
  const wizard = context.url.pathname.startsWith("/_emdash/admin/setup");
  if (!setupApi && !wizard) return next();

  const key = env.CUREATION_SETUP_KEY;
  const token = context.cookies.get(cookieName)?.value;
  if (key && token && validSetupToken(token, key)) return next();
  if (setupApi) return new Response("Setup is locked", { status: 403 });
  return context.redirect("/setup");
});
