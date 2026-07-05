const DAY_LABELS = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
const DAY_SHORT = ["Lun", "Mar", "Mié", "Jue", "Vie", "Sáb", "Dom"];

function toISO(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function getWeekDays(referenceDate = new Date()) {
  const day = referenceDate.getDay();
  const diff = day === 0 ? -6 : 1 - day;
  const monday = new Date(referenceDate.getFullYear(), referenceDate.getMonth(), referenceDate.getDate() + diff);

  return Array.from({ length: 7 }, (_, i) => {
    const date = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i);
    return {
      iso: toISO(date),
      label: DAY_LABELS[i],
      shortLabel: `${DAY_SHORT[i]} ${date.getDate()}`,
      isToday: toISO(date) === toISO(new Date()),
    };
  });
}

export function eventCoversDay(event, dayIso) {
  if (!event.start && !event.end) return false;
  const start = event.start || event.end;
  const end = event.end || event.start;
  return dayIso >= start && dayIso <= end;
}

export function formatDateRange(event) {
  if (event.dateText) return event.dateText;
  if (!event.start && !event.end) return "Fecha no disponible";
  if (event.start === event.end) return event.start;
  return `${event.start || "?"} — ${event.end || "?"}`;
}
