/**
 * Keep in step with the inline memberstackConfig in BaseLayout.
 * Memberstack stores the session JWT in `_ms-mid`. On a public-suffix host,
 * setCookieOnRootDomain asks for Domain=netlify.app and the browser drops it.
 */
export function memberstackSessionUsesRootDomain(hostname: string): boolean {
  const host = hostname.trim().toLowerCase().replace(/\.$/, "");
  if (host === "netlify.app" || host.endsWith(".netlify.app")) return false;
  return true;
}
