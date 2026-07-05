import * as cheerio from "cheerio";
import { parseSpanishDate } from "./date-parser.js";

function absoluteUrl(base, href) {
  if (!href) return null;
  try {
    return new URL(href, base).toString();
  } catch {
    return null;
  }
}

function hashId(input) {
  let hash = 0;
  for (let i = 0; i < input.length; i++) {
    hash = (hash * 31 + input.charCodeAt(i)) | 0;
  }
  return Math.abs(hash).toString(36);
}

/**
 * Generic scraper: fetches a listing page and extracts one event per element
 * matched by selectors.item, reading title/date/link/image from selectors
 * relative to that item. Sites vary wildly in markup, so this only works
 * well for static (non-JS-rendered) listing pages.
 */
export async function scrapeSite(site, { limit } = {}) {
  const res = await fetch(site.url, {
    headers: { "user-agent": "Mozilla/5.0 (compatible; MadridPlanesBot/1.0)" },
  });
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} al descargar ${site.url}`);
  }
  const html = await res.text();
  const $ = cheerio.load(html);
  const sel = site.selectors || {};
  if (!sel.item) {
    throw new Error("Falta el selector 'item' para esta web");
  }
  const items = $(sel.item);
  const events = [];

  items.each((_, el) => {
    if (limit && events.length >= limit) return;
    const $el = $(el);
    const title = sel.title ? $el.find(sel.title).first().text().trim() : $el.text().trim();
    if (!title) return;

    // .last() rather than .first(): some sites reuse the same class for a
    // category label and the date, with the date always coming last.
    const dateText = sel.date ? $el.find(sel.date).last().text().trim() : "";
    const { start, end } = parseSpanishDate(dateText);

    let link = null;
    if (sel.link) {
      const $link = $el.is(sel.link) ? $el : $el.find(sel.link).first();
      const href = $link.attr(sel.linkAttr || "href");
      link = absoluteUrl(site.url, href);
    }

    let image = null;
    if (sel.image) {
      const $img = $el.is(sel.image) ? $el : $el.find(sel.image).first();
      const src = $img.attr(sel.imageAttr || "src");
      image = absoluteUrl(site.url, src);
    }

    events.push({
      id: hashId(`${site.id}|${link || title}`),
      siteId: site.id,
      siteName: site.name,
      title,
      dateText: dateText || null,
      start,
      end,
      link: link || site.url,
      image,
      scrapedAt: new Date().toISOString(),
    });
  });

  return events;
}

export async function scrapeAllSites(sites, options) {
  const results = await Promise.allSettled(sites.map((site) => scrapeSite(site, options)));
  const events = [];
  const seenIds = new Set();
  const errors = [];
  results.forEach((result, i) => {
    const site = sites[i];
    if (result.status === "fulfilled") {
      // Listing pages often repeat the same items in a featured carousel
      // before the main grid; drop repeats so cards don't render twice.
      for (const event of result.value) {
        if (seenIds.has(event.id)) continue;
        seenIds.add(event.id);
        events.push(event);
      }
    } else {
      errors.push({
        siteId: site.id,
        siteName: site.name,
        message: result.reason?.message || String(result.reason),
      });
    }
  });
  return { events, errors };
}
