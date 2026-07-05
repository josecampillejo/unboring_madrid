import { getEvents } from "./_lib/store.js";

export default async () => {
  const data = await getEvents();
  return new Response(JSON.stringify(data), {
    status: 200,
    headers: { "content-type": "application/json", "cache-control": "no-store" },
  });
};
