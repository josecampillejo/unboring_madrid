import { useEffect, useMemo, useState } from "react";
import EventCard from "./components/EventCard";
import { getWeekDays, eventCoversDay } from "./utils/week";
import { getFavorites, toggleFavorite } from "./utils/favorites";
import "./App.css";

export default function App() {
  const [data, setData] = useState({ weekStart: null, generatedAt: null, events: [], errors: [] });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeFilter, setActiveFilter] = useState("todos");
  const [favorites, setFavorites] = useState([]);

  const weekDays = useMemo(() => getWeekDays(), []);

  useEffect(() => {
    setFavorites(getFavorites());
    fetch("/api/get-events")
      .then((res) => {
        if (!res.ok) throw new Error("No se pudieron cargar los planes");
        return res.json();
      })
      .then(setData)
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  function handleToggleFavorite(id) {
    setFavorites(toggleFavorite(id));
  }

  const filteredEvents = useMemo(() => {
    const events = data.events || [];
    let list;
    if (activeFilter === "todos") {
      list = events;
    } else if (activeFilter === "favoritos") {
      list = events.filter((e) => favorites.includes(e.id));
    } else {
      list = events.filter((e) => eventCoversDay(e, activeFilter));
    }
    return [...list].sort((a, b) => (a.start || "9999").localeCompare(b.start || "9999"));
  }, [data.events, activeFilter, favorites]);

  return (
    <div className="page">
      <header className="page-header">
        <h1>Planes en Madrid</h1>
        <p className="page-subtitle">
          Exposiciones, pop-ups y estrenos culturales. Se actualiza cada lunes.
          {data.weekStart && <span className="week-badge"> Semana del {data.weekStart}</span>}
        </p>
      </header>

      <nav className="filter-bar">
        <button
          className={`filter-chip ${activeFilter === "todos" ? "active" : ""}`}
          onClick={() => setActiveFilter("todos")}
        >
          Todos
        </button>
        {weekDays.map((day) => (
          <button
            key={day.iso}
            className={`filter-chip ${activeFilter === day.iso ? "active" : ""} ${day.isToday ? "is-today" : ""}`}
            onClick={() => setActiveFilter(day.iso)}
          >
            {day.shortLabel}
          </button>
        ))}
        <button
          className={`filter-chip favorites-chip ${activeFilter === "favoritos" ? "active" : ""}`}
          onClick={() => setActiveFilter("favoritos")}
        >
          ♥ Favoritos {favorites.length > 0 && `(${favorites.length})`}
        </button>
      </nav>

      {loading && <p className="status-message">Cargando planes…</p>}
      {error && <p className="status-message error">{error}</p>}

      {!loading && !error && filteredEvents.length === 0 && (
        <p className="status-message">
          {activeFilter === "favoritos"
            ? "Todavía no has guardado ningún plan en favoritos."
            : "No hay planes para este filtro por ahora."}
        </p>
      )}

      <section className="event-grid">
        {filteredEvents.map((event) => (
          <EventCard
            key={event.id}
            event={event}
            isFavorite={favorites.includes(event.id)}
            onToggleFavorite={handleToggleFavorite}
          />
        ))}
      </section>

      <footer className="page-footer">
        <a href="/admin">Gestionar webs de centros culturales</a>
      </footer>
    </div>
  );
}
