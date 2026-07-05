const MONTHS = {
  enero: 1,
  ene: 1,
  febrero: 2,
  feb: 2,
  marzo: 3,
  mar: 3,
  abril: 4,
  abr: 4,
  mayo: 5,
  may: 5,
  junio: 6,
  jun: 6,
  julio: 7,
  jul: 7,
  agosto: 8,
  ago: 8,
  septiembre: 9,
  setiembre: 9,
  sept: 9,
  sep: 9,
  octubre: 10,
  oct: 10,
  noviembre: 11,
  nov: 11,
  diciembre: 12,
  dic: 12,
};

// Longest names first so e.g. "septiembre" isn't cut short by the "sep" alias.
const MONTH_NAMES = Object.keys(MONTHS)
  .sort((a, b) => b.length - a.length)
  .join("|");

function stripAccents(text) {
  return text.normalize("NFD").replace(/[̀-ͯ]/g, "");
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function resolveYear(month, day, referenceDate) {
  let year = referenceDate.getFullYear();
  const candidate = new Date(year, month - 1, day);
  const diffDays = (candidate - referenceDate) / 86400000;
  // If the date without a year would already be more than ~2 months in the
  // past, assume it refers to next year instead (listings are usually current/future).
  if (diffDays < -60) year += 1;
  return year;
}

function toISO(year, month, day) {
  const d = new Date(Date.UTC(year, month - 1, day));
  if (Number.isNaN(d.getTime())) return null;
  return `${year}-${pad(month)}-${pad(day)}`;
}

/**
 * Best-effort parser for the free-text Spanish date strings found on cultural
 * center listing pages (e.g. "18 de julio de 2026", "Hasta el 30 de agosto",
 * "Del 10 al 20 de julio"). Returns null start/end when nothing recognizable
 * is found, so the event falls back to the "sin fecha" bucket in the UI.
 */
export function parseSpanishDate(rawText, referenceDate = new Date()) {
  if (!rawText) return { start: null, end: null, raw: rawText || "" };
  const text = stripAccents(rawText.toLowerCase());

  // "Del 26 jun 2026 al 09 oct 2026" style: abbreviated month, own year per date
  let m = text.match(
    new RegExp(
      `del?\\s+(\\d{1,2})\\s+(${MONTH_NAMES})\\s+(\\d{4})\\s+al\\s+(\\d{1,2})\\s+(${MONTH_NAMES})\\s+(\\d{4})`
    )
  );
  if (m) {
    const [, d1, month1Name, y1, d2, month2Name, y2] = m;
    return {
      start: toISO(Number(y1), MONTHS[month1Name], Number(d1)),
      end: toISO(Number(y2), MONTHS[month2Name], Number(d2)),
      raw: rawText,
    };
  }

  m = text.match(
    new RegExp(`del?\\s+(\\d{1,2})\\s+al\\s+(\\d{1,2})\\s+de\\s+(${MONTH_NAMES})(?:\\s+de\\s+(\\d{4}))?`)
  );
  if (m) {
    const [, d1, d2, monthName, yearStr] = m;
    const month = MONTHS[monthName];
    const year = yearStr ? Number(yearStr) : resolveYear(month, Number(d1), referenceDate);
    return { start: toISO(year, month, Number(d1)), end: toISO(year, month, Number(d2)), raw: rawText };
  }

  m = text.match(new RegExp(`hasta(?:\\s+el)?\\s+(\\d{1,2})\\s+de\\s+(${MONTH_NAMES})(?:\\s+de\\s+(\\d{4}))?`));
  if (m) {
    const [, d, monthName, yearStr] = m;
    const month = MONTHS[monthName];
    const year = yearStr ? Number(yearStr) : resolveYear(month, Number(d), referenceDate);
    return { start: null, end: toISO(year, month, Number(d)), raw: rawText };
  }

  m = text.match(/hasta(?:\s+el)?\s+(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (m) {
    const [, d, mo, y] = m;
    return { start: null, end: toISO(Number(y), Number(mo), Number(d)), raw: rawText };
  }

  m = text.match(new RegExp(`(\\d{1,2})\\s+de\\s+(${MONTH_NAMES})(?:\\s+de\\s+(\\d{4}))?`));
  if (m) {
    const [, d, monthName, yearStr] = m;
    const month = MONTHS[monthName];
    const year = yearStr ? Number(yearStr) : resolveYear(month, Number(d), referenceDate);
    const iso = toISO(year, month, Number(d));
    return { start: iso, end: iso, raw: rawText };
  }

  // "Domingo 5 julio" style (weekday + day + month, no "de", no year)
  m = text.match(new RegExp(`(\\d{1,2})\\s+(${MONTH_NAMES})(?:\\s+(\\d{4}))?`));
  if (m) {
    const [, d, monthName, yearStr] = m;
    const month = MONTHS[monthName];
    const year = yearStr ? Number(yearStr) : resolveYear(month, Number(d), referenceDate);
    const iso = toISO(year, month, Number(d));
    return { start: iso, end: iso, raw: rawText };
  }

  // "17/06/2026 - 11/07/2026" or "06.05.2026 - 28.06.2026" style range
  m = text.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})\s*(?:-|a|al)\s*(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (m) {
    const [, d1, mo1, y1, d2, mo2, y2] = m;
    return {
      start: toISO(Number(y1), Number(mo1), Number(d1)),
      end: toISO(Number(y2), Number(mo2), Number(d2)),
      raw: rawText,
    };
  }

  // "06.05 - 28.06.2026" style range: first date has no year, inherits the second's
  m = text.match(/(\d{1,2})[./-](\d{1,2})\s*(?:-|a|al)\s*(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (m) {
    const [, d1, mo1, d2, mo2, y2] = m;
    return {
      start: toISO(Number(y2), Number(mo1), Number(d1)),
      end: toISO(Number(y2), Number(mo2), Number(d2)),
      raw: rawText,
    };
  }

  m = text.match(/(\d{1,2})[./-](\d{1,2})[./-](\d{4})/);
  if (m) {
    const [, d, mo, y] = m;
    const iso = toISO(Number(y), Number(mo), Number(d));
    return { start: iso, end: iso, raw: rawText };
  }

  return { start: null, end: null, raw: rawText };
}
