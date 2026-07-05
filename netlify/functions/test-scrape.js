import { isAuthorized, unauthorizedResponse } from "./_lib/auth.js";
import { scrapeSite } from "./_lib/scraper.js";

export default async (req) => {
  if (!isAuthorized(req)) return unauthorizedResponse();
  if (req.method !== "POST") {
    return new Response(JSON.stringify({ error: "Metodo no soportado" }), { status: 405 });
  }

  const body = await req.json();
  try {
    const events = await scrapeSite(
      { id: "preview", name: body.name || "preview", url: body.url, selectors: body.selectors },
      { limit: 8 }
    );
    return new Response(JSON.stringify({ events }), {
      status: 200,
      headers: { "content-type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err.message }), {
      status: 422,
      headers: { "content-type": "application/json" },
    });
  }
};
