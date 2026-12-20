import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Search, Star, Play, Film, Clock, Filter, ArrowUpDown, Sparkles } from "lucide-react";
import { api } from "../api";
import Poster from "../components/Poster";
import TrailerModal from "../components/TrailerModal";

export default function Movies() {
  const [movies, setMovies] = useState([]);
  const [genres, setGenres] = useState([]);
  const [languages, setLanguages] = useState([]);
  const [search, setSearch] = useState("");
  const [selectedGenre, setSelectedGenre] = useState("all");
  const [selectedLanguage, setSelectedLanguage] = useState("all");
  const [selectedRating, setSelectedRating] = useState("all");
  const [selectedStatus, setSelectedStatus] = useState("all");
  const [sortBy, setSortBy] = useState("rating_desc");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [trailerMovie, setTrailerMovie] = useState(null);

  useEffect(() => {
    setLoading(true);
    api("/movies")
      .then((data) => {
        const fetchedMovies = data.movies || [];
        setMovies(fetchedMovies);

        if (data.genres) {
          setGenres(["All", ...data.genres]);
        }

        // Extract available unique languages
        const langSet = new Set(["All"]);
        fetchedMovies.forEach((m) => {
          if (m.language) langSet.add(m.language);
        });
        if (data.languages) {
          data.languages.forEach((l) => langSet.add(l));
        }
        setLanguages(Array.from(langSet));
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  const filteredMovies = useMemo(() => {
    let result = movies.filter((m) => {
      // Status filter
      if (selectedStatus === "now_showing" && m.status === "upcoming") return false;
      if (selectedStatus === "upcoming" && m.status !== "upcoming") return false;

      // Genre filter
      if (selectedGenre.toLowerCase() !== "all") {
        const has = (m.genres || []).some((g) => g.toLowerCase() === selectedGenre.toLowerCase());
        if (!has) return false;
      }

      // Language filter
      if (selectedLanguage.toLowerCase() !== "all") {
        const mLang = (m.language || "English").toLowerCase();
        if (mLang !== selectedLanguage.toLowerCase()) return false;
      }

      // Rating filter
      if (selectedRating !== "all") {
        const minRating = parseFloat(selectedRating);
        if ((m.rating || 0) < minRating) return false;
      }

      // Search keyword filter
      if (search.trim()) {
        const term = search.toLowerCase();
        const matchesTitle = m.title?.toLowerCase().includes(term);
        const matchesOverview = m.overview?.toLowerCase().includes(term);
        const matchesGenre = (m.genres || []).some((g) => g.toLowerCase().includes(term));
        const matchesCast = (m.cast || []).some((c) =>
          typeof c === "string" ? c.toLowerCase().includes(term) : c.name?.toLowerCase().includes(term)
        );
        if (!matchesTitle && !matchesOverview && !matchesGenre && !matchesCast) return false;
      }

      return true;
    });

    // Sort result
    result.sort((a, b) => {
      if (sortBy === "rating_desc") {
        return (b.rating || 0) - (a.rating || 0);
      }
      if (sortBy === "release_date") {
        return new Date(b.releaseDate || "1970-01-01") - new Date(a.releaseDate || "1970-01-01");
      }
      if (sortBy === "title_asc") {
        return (a.title || "").localeCompare(b.title || "");
      }
      return 0;
    });

    return result;
  }, [movies, selectedStatus, selectedGenre, selectedLanguage, selectedRating, search, sortBy]);

  const resetFilters = () => {
    setSearch("");
    setSelectedGenre("all");
    setSelectedLanguage("all");
    setSelectedRating("all");
    setSelectedStatus("all");
    setSortBy("rating_desc");
  };

  return (
    <div className="main-content">
      {/* Page Header */}
      <div style={{ marginBottom: "28px" }}>
        <h1 style={{ fontSize: "32px", fontWeight: "800", color: "#fff", marginBottom: "8px" }}>
          Movie Explorer
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "15px" }}>
          Discover the latest blockbusters, upcoming releases, and indie masterworks with advanced filtering.
        </p>
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-subtle)",
          borderRadius: "var(--radius-lg)",
          padding: "20px 24px",
          marginBottom: "32px",
          display: "flex",
          flexDirection: "column",
          gap: "18px"
        }}
      >
        {/* Row 1: Search & Status Tabs */}
        <div style={{ display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", flex: 1, minWidth: "280px" }}>
            <Search size={18} color="var(--red-primary)" />
            <input
              type="text"
              className="form-input"
              style={{ margin: 0, padding: "9px 14px" }}
              placeholder="Search movie title, cast, or keywords..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <div className="tabs-group" style={{ margin: 0 }}>
            <button
              className={`tab-btn ${selectedStatus === "all" ? "active" : ""}`}
              onClick={() => setSelectedStatus("all")}
            >
              All Movies
            </button>
            <button
              className={`tab-btn ${selectedStatus === "now_showing" ? "active" : ""}`}
              onClick={() => setSelectedStatus("now_showing")}
            >
              Now Showing
            </button>
            <button
              className={`tab-btn ${selectedStatus === "upcoming" ? "active" : ""}`}
              onClick={() => setSelectedStatus("upcoming")}
            >
              Upcoming
            </button>
          </div>
        </div>

        {/* Row 2: Dropdowns (Genre, Language, Rating, Sort) */}
        <div style={{ display: "flex", gap: "14px", flexWrap: "wrap", alignItems: "center", borderTop: "1px solid var(--border-subtle)", paddingTop: "16px" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ fontSize: "12px", color: "var(--text-dim)", fontWeight: "600" }}>GENRE:</span>
            <select
              className="form-input"
              style={{ margin: 0, padding: "7px 12px", width: "auto", fontSize: "13px" }}
              value={selectedGenre}
              onChange={(e) => setSelectedGenre(e.target.value)}
            >
              <option value="all">All Genres</option>
              {genres.filter((g) => g !== "All").map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ fontSize: "12px", color: "var(--text-dim)", fontWeight: "600" }}>LANGUAGE:</span>
            <select
              className="form-input"
              style={{ margin: 0, padding: "7px 12px", width: "auto", fontSize: "13px" }}
              value={selectedLanguage}
              onChange={(e) => setSelectedLanguage(e.target.value)}
            >
              <option value="all">All Languages</option>
              {languages.filter((l) => l !== "All").map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <span style={{ fontSize: "12px", color: "var(--text-dim)", fontWeight: "600" }}>RATING:</span>
            <select
              className="form-input"
              style={{ margin: 0, padding: "7px 12px", width: "auto", fontSize: "13px" }}
              value={selectedRating}
              onChange={(e) => setSelectedRating(e.target.value)}
            >
              <option value="all">All Ratings</option>
              <option value="7">7.0+ IMDb</option>
              <option value="8">8.0+ IMDb</option>
              <option value="8.5">8.5+ IMDb</option>
            </select>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginLeft: "auto" }}>
            <ArrowUpDown size={14} color="var(--text-dim)" />
            <span style={{ fontSize: "12px", color: "var(--text-dim)", fontWeight: "600" }}>SORT:</span>
            <select
              className="form-input"
              style={{ margin: 0, padding: "7px 12px", width: "auto", fontSize: "13px" }}
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
            >
              <option value="rating_desc">Highest Rated</option>
              <option value="release_date">Newest Releases</option>
              <option value="title_asc">Title (A - Z)</option>
            </select>
          </div>

          {(search || selectedGenre !== "all" || selectedLanguage !== "all" || selectedRating !== "all" || selectedStatus !== "all") && (
            <button
              onClick={resetFilters}
              style={{
                fontSize: "12px",
                color: "var(--red-primary)",
                background: "transparent",
                border: "none",
                cursor: "pointer",
                padding: "6px 8px",
                fontWeight: "600"
              }}
            >
              Reset Filters
            </button>
          )}
        </div>
      </div>

      {/* Movie Grid */}
      {loading ? (
        <div style={{ textAlign: "center", padding: "80px 0", color: "var(--text-muted)" }}>
          Loading catalog...
        </div>
      ) : error ? (
        <div className="alert">{error}</div>
      ) : filteredMovies.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "80px 20px",
            background: "var(--bg-card)",
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)"
          }}
        >
          <Film size={44} color="var(--text-dim)" style={{ marginBottom: "14px" }} />
          <h3 style={{ color: "#fff", marginBottom: "8px" }}>No matching movies found</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "14px", marginBottom: "16px" }}>
            No movies match your current search and filter criteria.
          </p>
          <button className="btn btn-secondary btn-sm" onClick={resetFilters}>
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="movie-grid">
          {filteredMovies.map((movie) => (
            <div key={movie._id} className="movie-card">
              <div className="movie-poster-wrap">
                <Poster movie={movie} className="movie-poster" />

                {movie.rating > 0 && (
                  <div className="movie-rating-badge">
                    <Star size={12} fill="#f59e0b" color="#f59e0b" />
                    <span>{movie.rating.toFixed(1)}</span>
                  </div>
                )}

                {/* Language Badge */}
                {movie.language && (
                  <div
                    style={{
                      position: "absolute",
                      top: "10px",
                      right: "10px",
                      background: "rgba(10, 14, 23, 0.85)",
                      color: "#e2e8f0",
                      fontSize: "11px",
                      fontWeight: "700",
                      padding: "3px 8px",
                      borderRadius: "4px",
                      border: "1px solid var(--border-subtle)",
                      zIndex: 2
                    }}
                  >
                    {movie.language}
                  </div>
                )}

                <div className="movie-poster-overlay">
                  {movie.trailerUrl && (
                    <button
                      className="trailer-play-btn"
                      onClick={() => setTrailerMovie(movie)}
                      title="Watch Trailer"
                    >
                      <Play size={18} fill="#fff" />
                    </button>
                  )}
                  <Link
                    to={`/movies/${movie._id}`}
                    className="btn btn-primary btn-sm"
                    style={{ width: "85%", textAlign: "center" }}
                  >
                    {movie.status === "upcoming" ? "View Details" : "Book Tickets"}
                  </Link>
                </div>
              </div>

              <div className="movie-card-info">
                <h3 className="movie-card-title" title={movie.title}>
                  <Link to={`/movies/${movie._id}`}>{movie.title}</Link>
                </h3>

                <div className="movie-card-meta">
                  <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                    <Clock size={12} /> {movie.duration || "2h 15m"}
                  </span>
                  <span>•</span>
                  <span>{Array.isArray(movie.genres) ? movie.genres.slice(0, 2).join(", ") : movie.genres || "Action"}</span>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Trailer Modal */}
      {trailerMovie && (
        <TrailerModal
          movie={trailerMovie}
          onClose={() => setTrailerMovie(null)}
        />
      )}
    </div>
  );
}
