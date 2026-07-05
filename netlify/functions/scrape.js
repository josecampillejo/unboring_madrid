import { runScrape } from "./_lib/run-scrape.js";

export default async () => {
  const data = await runScrape();
  return new Response(
    JSON.stringify({ ok: true, count: data.events.length, errors: data.errors }),
    { status: 200, headers: { "content-type": "application/json" } }
  );
};

// Runs every Monday at 06:00 UTC (~08:00 in Madrid). Netlify invokes this
// automatically; no auth check needed since it's not reachable as a public URL trigger.
export const config = { schedule: "0 6 * * 1" };
