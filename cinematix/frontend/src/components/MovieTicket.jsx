import { Link } from "react-router-dom";
import Poster from "./Poster.jsx";
import { money } from "../api.js";

// One ticket-style card: a movie and all its shows for the chosen day.
// group = { movie, shows: [...] }

export default function MovieTicket({ group }) {
  const { movie, shows } = group;

  const cheapest = Math.min(...shows.map((s) => s.price));
  const first = shows[0];

  const year = movie.releaseDate
    ? movie.releaseDate.slice(0, 4)
    : "";

  return (
    <article className="ticket">
      <Poster movie={movie} className="ticket-poster" />

      <div className="ticket-main">
        <div>
          <h3 className="ticket-title">{movie.title}</h3>
          <div className="mono muted">
            {year}
            {year && movie.rating ? " · " : ""}
            {movie.rating ? `TMDB ${Number(movie.rating).toFixed(1)}` : ""}
          </div>
        </div>

        <div className="chips">
          {shows.map((show) => (
            <Link
              key={show._id}
              to={`/show/${show._id}`}
              className="time-chip"
              title={`${show.theatre?.name} · ${show.screenName}`}
            >
              {show.time}
              <small>{show.theatre?.name}</small>
            </Link>
          ))}
        </div>
      </div>

      <div className="ticket-stub">
        <div>
          <div className="mono muted small-label">FROM</div>
          <div className="ticket-price">{money(cheapest)}</div>
        </div>

        <Link to={`/show/${first._id}`} className="btn btn-red">
          Book
        </Link>
      </div>
    </article>
  );
}
