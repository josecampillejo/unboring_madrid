import { formatDateRange } from "../utils/week";

export default function EventCard({ event, isFavorite, onToggleFavorite }) {
  return (
    <article className="event-card">
      <div className="event-card-image">
        {event.image ? (
          <img src={event.image} alt="" loading="lazy" />
        ) : (
          <div className="event-card-placeholder">{event.siteName?.[0] || "?"}</div>
        )}
        <button
          type="button"
          className={`favorite-btn ${isFavorite ? "is-favorite" : ""}`}
          onClick={() => onToggleFavorite(event.id)}
          aria-label={isFavorite ? "Quitar de favoritos" : "Guardar en favoritos"}
          title={isFavorite ? "Quitar de favoritos" : "Guardar en favoritos"}
        >
          {isFavorite ? "♥" : "♡"}
        </button>
      </div>
      <div className="event-card-body">
        <span className="event-card-site">{event.siteName}</span>
        <h3 className="event-card-title">{event.title}</h3>
        <p className="event-card-date">{formatDateRange(event)}</p>
        <a className="event-card-link" href={event.link} target="_blank" rel="noreferrer">
          Ver más →
        </a>
      </div>
    </article>
  );
}
