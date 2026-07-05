import { getSites, saveSites } from "./_lib/store.js";
import { isAuthorized, unauthorizedResponse } from "./_lib/auth.js";

function randomId() {
  return Math.random().toString(36).slice(2, 10);
}

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json" },
  });
}

export default async (req) => {
  if (!isAuthorized(req)) return unauthorizedResponse();

  if (req.method === "GET") {
    const sites = await getSites();
    return json(sites);
  }

  if (req.method === "POST") {
    const body = await req.json();
    if (!body.name || !body.url || !body.selectors?.item) {
      return json({ error: "Faltan campos obligatorios (name, url, selectors.item)" }, 400);
    }
    const sites = await getSites();
    const site = { id: randomId(), name: body.name, url: body.url, selectors: body.selectors };
    sites.push(site);
    await saveSites(sites);
    return json(site, 201);
  }

  if (req.method === "PUT") {
    const body = await req.json();
    if (!body.id) return json({ error: "Falta id" }, 400);
    const sites = await getSites();
    const idx = sites.findIndex((s) => s.id === body.id);
    if (idx === -1) return json({ error: "Web no encontrada" }, 404);
    sites[idx] = { ...sites[idx], ...body };
    await saveSites(sites);
    return json(sites[idx]);
  }

  if (req.method === "DELETE") {
    const url = new URL(req.url);
    const id = url.searchParams.get("id");
    if (!id) return json({ error: "Falta id" }, 400);
    const sites = await getSites();
    const next = sites.filter((s) => s.id !== id);
    await saveSites(next);
    return json({ ok: true });
  }

  return json({ error: "Metodo no soportado" }, 405);
};
