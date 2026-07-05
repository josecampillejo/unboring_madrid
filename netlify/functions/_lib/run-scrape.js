import { getSites, saveEvents } from "./store.js";
import { scrapeAllSites } from "./scraper.js";

function mondayOf(date) {
  const d = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const day = d.getUTCDay();
  const diff = day === 0 ? -6 : 1 - day;
  d.setUTCDate(d.getUTCDate() + diff);
  return d.toISOString().slice(0, 10);
}

export async function runScrape() {
  const sites = await getSites();
  const { events, errors } = await scrapeAllSites(sites);
  const data = {
    weekStart: mondayOf(new Date()),
    generatedAt: new Date().toISOString(),
    events,
    errors,
  };
  await saveEvents(data);
  return data;
}
