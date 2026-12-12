// Server-only availability and browser-origin guards for Payload.
import { notFound } from "next/navigation";

import { isWebsiteOrigin } from "../auth/website-origin";
import { evaluateFlag } from "./server";

/** Check on every render/action, including actions from an already open editor. */
export async function requireCmsAccess(): Promise<void> {
  if (!(await evaluateFlag("CMS-Access"))) notFound();
}

/** Gate before Payload runs and keep both enabled and disabled responses uncached. */
export function withCmsAccess<Args extends unknown[]>(
  handler: (request: Request, ...args: Args) => Promise<Response>,
): (request: Request, ...args: Args) => Promise<Response> {
  return async (request, ...args) => {
    const enabled = await evaluateFlag("CMS-Access");
    const originRequired = !["GET", "HEAD", "OPTIONS"].includes(request.method);
    let response: Response;
    if (!enabled) {
      response = Response.json({ error: "Not Found" }, { status: 404 });
    } else if (originRequired && !isWebsiteOrigin(request)) {
      response = Response.json({ error: "This request must come from the website." }, { status: 403 });
    } else {
      response = await handler(request, ...args);
    }
    const headers = new Headers(response.headers);
    headers.set("Cache-Control", "no-store");

    return new Response(request.method === "HEAD" ? null : response.body, {
      status: response.status,
      statusText: response.statusText,
      headers,
    });
  };
}
