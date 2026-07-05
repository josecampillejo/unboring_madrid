import { isAuthorized, unauthorizedResponse } from "./_lib/auth.js";
import { runScrape } from "./_lib/run-scrape.js";

export default async (req) => {
  if (!isAuthorized(req)) return unauthorizedResponse();
  const data = await runScrape();
  return new Response(
    JSON.stringify({ ok: true, count: data.events.length, errors: data.errors }),
    { status: 200, headers: { "content-type": "application/json" } }
  );
};
