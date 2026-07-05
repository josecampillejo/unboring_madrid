import { getStore } from "@netlify/blobs";

const SITES_KEY = "list";
const EVENTS_KEY = "current-week";

function sitesStore() {
  return getStore("sites");
}

function eventsStore() {
  return getStore("events");
}

export async function getSites() {
  const store = sitesStore();
  const sites = await store.get(SITES_KEY, { type: "json" });
  return sites || [];
}

export async function saveSites(sites) {
  const store = sitesStore();
  await store.setJSON(SITES_KEY, sites);
}

export async function getEvents() {
  const store = eventsStore();
  const data = await store.get(EVENTS_KEY, { type: "json" });
  return data || { weekStart: null, generatedAt: null, events: [], errors: [] };
}

export async function saveEvents(data) {
  const store = eventsStore();
  await store.setJSON(EVENTS_KEY, data);
}
