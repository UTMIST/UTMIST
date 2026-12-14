const loopbackHosts = new Set(["localhost", "127.0.0.1", "[::1]"]);

export function isWebsiteOrigin(request: Request) {
  const header = request.headers.get("origin");
  const origin = URL.parse(header ?? "");
  // Next.js can construct request.url with its internal address. Host is the browser-facing authority.
  return origin && origin.origin === header && origin.host === request.headers.get("host") &&
    (origin.protocol === "https:" || (origin.protocol === "http:" && loopbackHosts.has(origin.hostname)));
}
