import { useEffect, useState, useMemo } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import { Star, Clock, Calendar, Play, MapPin, Film, Info, Users, Sparkles, ChevronRight, AlertCircle, Compass } from "lucide-react";
import { api, toDateKey, matchesTheatreLocation, isLocationFiltered, isShowCompleted } from "../api";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";
import Poster from "../components/Poster";
import TrailerModal from "../components/TrailerModal";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function MovieDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    selectedState,
    selectedDistrict,
    selectedCity,
    changeCity,
    changeLocation
  } = useAuth();

  const [movie, setMovie] = useState(null);
  const [shows, setShows] = useState([]);
  const [movieReviews, setMovieReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showTrailer, setShowTrailer] = useState(false);
  const [loadingTrailer, setLoadingTrailer] = useState(false);
  const [prefetchedTrailer, setPrefetchedTrailer] = useState(null);
  const [activeTab, setActiveTab] = useState("about");

  // Date selector: next 7 days
  const dateOptions = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date();
      d.setDate(d.getDate() + i);
      return {
        key: toDateKey(d),
        label: i === 0 ? "Today" : i === 1 ? "Tomorrow" : `${DAY_NAMES[d.getDay()]}, ${d.getDate()}`,
        dateNum: d.getDate(),
        month: d.toLocaleString("default", { month: "short" })
      };
    });
  }, []);

  const [selectedDate, setSelectedDate] = useState(dateOptions[0].key);

  // Load movie details and shows
  useEffect(() => {
    setLoading(true);
    setError("");

    Promise.all([
      api(`/movies/${id}`),
      api(`/shows?movie=${id}`),
      api(`/feedback/movie/${id}`).catch(() => ({ reviews: [] }))
    ])
      .then(([movieData, showsData, reviewsData]) => {
        setMovie(movieData);
        setShows(showsData.shows || []);
        setMovieReviews(reviewsData.reviews || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id]);

  // Group shows by Theatre for the selected date and location
  const theatresWithShows = useMemo(() => {
    const map = new Map();

    const filteredShows = shows.filter((s) => {
      // Date filter
      if (s.date !== selectedDate) return false;

      return matchesTheatreLocation(s.theatre, {
        state: selectedState,
        district: selectedDistrict,
        city: selectedCity
      });
    });

    for (const s of filteredShows) {
      if (!s.theatre) continue;
      const tId = s.theatre._id;
      if (!map.has(tId)) {
        map.set(tId, {
          theatre: s.theatre,
          shows: []
        });
      }
      map.get(tId).shows.push(s);
    }

    return Array.from(map.values());
  }, [shows, selectedDate, selectedState, selectedDistrict, selectedCity]);

  // Count shows in other locations if 0 in selected location
  const totalShowsForDateAnyCity = useMemo(() => {
    return shows.filter((s) => s.date === selectedDate).length;
  }, [shows, selectedDate]);

  // Verified trailer fetcher from TMDB (instant when already verified in DB)
  const handleWatchTrailer = async () => {
    if (movie?.trailerVerified) {
      setPrefetchedTrailer({
        trailerUrl: movie.trailerUrl || "",
        available: Boolean(movie.trailerUrl),
        verified: true
      });
      setShowTrailer(true);
      return;
    }

    setLoadingTrailer(true);
    try {
      const data = await api(`/movies/${id}/trailer`);
      setMovie((prev) => ({
        ...prev,
        trailerUrl: data?.available === false ? "" : (data?.trailerUrl || ""),
        trailerVerified: Boolean(data?.verified)
      }));
      setPrefetchedTrailer(data);
      setShowTrailer(true);
    } catch (e) {
      console.warn("Could not fetch trailer:", e.message);
      setPrefetchedTrailer({
        trailerUrl: "",
        available: false,
        tmdbUnavailable: true,
        message:
          e?.data?.message ||
          e?.message ||
          "Trailer service (TMDB) is temporarily unavailable. Please try again in a moment."
      });
      setShowTrailer(true);
    } finally {
      setLoadingTrailer(false);
    }
  };

  const scrollToBooking = () => {
    const el = document.getElementById("theatre-booking-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "100px 20px", color: "var(--text-muted)" }}>
        Loading movie details and showtimes...
      </div>
    );
  }

  if (error || !movie) {
    return (
      <div className="main-content" style={{ textAlign: "center", padding: "60px 20px" }}>
        <h2 style={{ color: "#fff", marginBottom: "12px" }}>Movie Not Found</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "20px" }}>{error || "Unable to find the requested movie."}</p>
        <Link to="/" className="btn btn-primary">Back to Home</Link>
      </div>
    );
  }

  return (
    <div className="main-content">
      {/* 1. Movie Detail Hero */}
      <div
        className="detail-backdrop-hero"
        style={{
          backgroundImage: movie.backdropPath ? `url(${movie.backdropPath})` : "none"
        }}
      >
        <div className="detail-backdrop-overlay" />

        <div className="detail-content">
          <Poster movie={movie} className="detail-poster" />

          <div className="detail-info">
            <div className="detail-badges">
              {movie.rating > 0 && (
                <div className="detail-badge rating">
                  <Star size={14} fill="#f59e0b" color="#f59e0b" />
                  <strong>{movie.rating.toFixed(1)}/10 IMDb</strong>
                </div>
              )}
              <div className="detail-badge">
                <Clock size={13} style={{ marginRight: "4px" }} />
                {movie.duration || "2h 15m"}
              </div>
              <div className="detail-badge">
                {movie.language || "English"}
              </div>
              <div className="detail-badge">
                {Array.isArray(movie.genres) ? movie.genres.join(", ") : movie.genres || "Action"}
              </div>
              <div className="detail-badge">
                {movie.releaseDate ? movie.releaseDate.split("-")[0] : "2026"}
              </div>
            </div>

            <h1 className="detail-title">{movie.title}</h1>

            <p style={{ fontSize: "14px", color: "var(--text-muted)", maxWidth: "680px", lineHeight: 1.6 }}>
              {movie.overview || "An exciting cinematic spectacle waiting for you on the big screen."}
            </p>

            <div className="detail-actions">
              <button className="btn btn-primary btn-lg" onClick={scrollToBooking}>
                Book Tickets
              </button>

              <button
                className="btn btn-secondary btn-lg"
                onClick={handleWatchTrailer}
                disabled={loadingTrailer}
                style={{ display: "flex", alignItems: "center", gap: "8px" }}
              >
                {loadingTrailer ? <Clock size={16} className="spin" /> : <Play size={16} fill="currentColor" />}
                {loadingTrailer ? "Loading Trailer..." : "Watch Trailer"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Tabs: About / Cast / Reviews */}
      <div style={{ marginBottom: "36px" }}>
        <div
          style={{
            display: "flex",
            gap: "24px",
            borderBottom: "1px solid var(--border-subtle)",
            marginBottom: "20px"
          }}
        >
          <button
            className={`nav-link ${activeTab === "about" ? "active" : ""}`}
            style={{ paddingBottom: "12px", fontSize: "15px" }}
            onClick={() => setActiveTab("about")}
          >
            About Movie
          </button>
          <button
            className={`nav-link ${activeTab === "cast" ? "active" : ""}`}
            style={{ paddingBottom: "12px", fontSize: "15px" }}
            onClick={() => setActiveTab("cast")}
          >
            Cast & Crew
          </button>
          <button
            className={`nav-link ${activeTab === "reviews" ? "active" : ""}`}
            style={{ paddingBottom: "12px", fontSize: "15px" }}
            onClick={() => setActiveTab("reviews")}
          >
            Audience Reviews
          </button>
        </div>

        {activeTab === "about" && (
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-lg)",
              padding: "24px",
              lineHeight: 1.7,
              color: "var(--text-muted)"
            }}
          >
            <h3 style={{ color: "#fff", marginBottom: "12px" }}>Synopsis</h3>
            <p style={{ marginBottom: "20px" }}>{movie.overview || "No synopsis available for this title."}</p>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: "16px", borderTop: "1px solid var(--border-subtle)", paddingTop: "16px" }}>
              <div>
                <span style={{ fontSize: "12px", color: "var(--text-dim)", textTransform: "uppercase" }}>Original Language</span>
                <div style={{ color: "#fff", fontWeight: "600", fontSize: "14px", marginTop: "2px" }}>{movie.language || "English"}</div>
              </div>
              <div>
                <span style={{ fontSize: "12px", color: "var(--text-dim)", textTransform: "uppercase" }}>Release Date</span>
                <div style={{ color: "#fff", fontWeight: "600", fontSize: "14px", marginTop: "2px" }}>{movie.releaseDate || "Now In Theatres"}</div>
              </div>
              <div>
                <span style={{ fontSize: "12px", color: "var(--text-dim)", textTransform: "uppercase" }}>Genres</span>
                <div style={{ color: "#fff", fontWeight: "600", fontSize: "14px", marginTop: "2px" }}>
                  {Array.isArray(movie.genres) ? movie.genres.join(", ") : movie.genres}
                </div>
              </div>
              <div>
                <span style={{ fontSize: "12px", color: "var(--text-dim)", textTransform: "uppercase" }}>Status</span>
                <div style={{ color: movie.status === "upcoming" ? "#38bdf8" : "#4ade80", fontWeight: "600", fontSize: "14px", marginTop: "2px", textTransform: "capitalize" }}>
                  {movie.status === "upcoming" ? "Coming Soon" : "Now Showing"}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === "cast" && (
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-lg)",
              padding: "24px"
            }}
          >
            <h3 style={{ color: "#fff", marginBottom: "16px" }}>Cast & Creative Profiles</h3>
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(200px, 1fr))", gap: "16px" }}>
              {(movie.cast && movie.cast.length > 0 ? movie.cast : [
                { name: "Lead Star", character: "Protagonist" },
                { name: "Director", character: "Direction & Screenplay" },
                { name: "Supporting Cast", character: "Key Character" }
              ]).map((c, i) => {
                const actorName = typeof c === "string" ? c : c.name || "Actor";
                const characterName = typeof c === "string" ? "Featured Cast" : c.character || c.role || "Actor";
                const profileImg = c.profilePath || c.profile_path;

                return (
                  <div
                    key={i}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "12px",
                      background: "var(--bg-surface)",
                      padding: "10px 14px",
                      borderRadius: "var(--radius-md)",
                      border: "1px solid var(--border-subtle)"
                    }}
                  >
                    {profileImg ? (
                      <img
                        src={profileImg.startsWith("http") ? profileImg : `https://image.tmdb.org/t/p/w185${profileImg}`}
                        alt={actorName}
                        style={{
                          width: "44px",
                          height: "44px",
                          borderRadius: "50%",
                          objectFit: "cover",
                          flexShrink: 0
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          width: "44px",
                          height: "44px",
                          borderRadius: "50%",
                          background: "var(--bg-card)",
                          border: "1px solid var(--border-subtle)",
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          color: "var(--text-dim)",
                          flexShrink: 0
                        }}
                      >
                        <Users size={18} />
                      </div>
                    )}
                    <div style={{ minWidth: 0, overflow: "hidden" }}>
                      <div style={{ fontWeight: "700", color: "#fff", fontSize: "13px", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {actorName}
                      </div>
                      <div style={{ fontSize: "11px", color: "var(--text-muted)", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                        {characterName}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {activeTab === "reviews" && (
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-lg)",
              padding: "24px"
            }}
          >
            <h3 style={{ color: "#fff", marginBottom: "16px" }}>Audience Score & Verified Reviews</h3>
            <div style={{ display: "flex", alignItems: "center", gap: "20px", marginBottom: "24px" }}>
              <div style={{ fontSize: "40px", fontWeight: "900", color: "#f59e0b" }}>
                {movie.rating ? movie.rating.toFixed(1) : "8.5"}
              </div>
              <div>
                <div style={{ display: "flex", gap: "4px" }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} size={18} fill="#f59e0b" color="#f59e0b" />
                  ))}
                </div>
                <div style={{ fontSize: "13px", color: "var(--text-muted)", marginTop: "6px" }}>
                  TMDB rating & {movieReviews.length} CinemaTix verified viewer review(s)
                </div>
              </div>
            </div>

            {movieReviews.length === 0 ? (
              <div style={{ fontSize: "13px", color: "var(--text-dim)", borderTop: "1px solid var(--border-subtle)", paddingTop: "16px" }}>
                No customer movie reviews yet. Customers who complete a screening can rate & review this movie from <strong>My Bookings</strong>.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: "12px", borderTop: "1px solid var(--border-subtle)", paddingTop: "16px" }}>
                {movieReviews.map((rev) => (
                  <div
                    key={rev._id}
                    style={{
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border-subtle)",
                      borderRadius: "var(--radius-md)",
                      padding: "14px 16px"
                    }}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
                      <strong style={{ color: "#fff", fontSize: "14px" }}>{rev.user?.name || "Verified Viewer"}</strong>
                      <div style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                        {[1, 2, 3, 4, 5].map((st) => (
                          <Star
                            key={st}
                            size={13}
                            fill={rev.overallRating >= st ? "#f59e0b" : "transparent"}
                            color={rev.overallRating >= st ? "#f59e0b" : "rgba(255,255,255,0.2)"}
                          />
                        ))}
                        <span style={{ fontSize: "12px", fontWeight: 700, color: "#f59e0b", marginLeft: 4 }}>
                          {rev.overallRating}.0
                        </span>
                      </div>
                    </div>
                    <p style={{ color: "var(--text-muted)", fontSize: "13px", lineHeight: 1.5, margin: 0 }}>
                      "{rev.comment}"
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      {/* 3. Theatre & Showtime Selection */}
      <section id="theatre-booking-section" style={{ paddingTop: "20px" }}>
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px", flexWrap: "wrap", gap: "10px" }}>
          <div>
            <h2 style={{ fontSize: "24px", fontWeight: "800", color: "#fff" }}>
              Select Theatre & Showtimes
            </h2>
            <div style={{ fontSize: "13px", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "6px", marginTop: "2px", flexWrap: "wrap" }}>
              <MapPin size={14} color="var(--red-primary)" />
              <span>
                Showing theatres in{" "}
                <strong style={{ color: "#fff" }}>
                  {selectedCity !== "All Cities"
                    ? selectedCity
                    : selectedDistrict !== "All Districts"
                      ? `${selectedDistrict}, ${selectedState}`
                      : selectedState !== "All States"
                        ? selectedState
                        : "All Locations"}
                </strong>
              </span>
              {(selectedState !== "All States" || selectedDistrict !== "All Districts" || selectedCity !== "All Cities") && (
                <button
                  onClick={() => changeLocation({ state: "All States", district: "All Districts", city: "All Cities" })}
                  style={{
                    background: "none",
                    border: "none",
                    color: "var(--red-primary)",
                    fontSize: "12px",
                    fontWeight: "600",
                    cursor: "pointer",
                    textDecoration: "underline",
                    padding: 0,
                    marginLeft: "8px"
                  }}
                >
                  Show all locations
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Date Selector Chips */}
        <div className="date-selector-bar">
          {dateOptions.map((d) => (
            <div
              key={d.key}
              className={`date-pill ${selectedDate === d.key ? "active" : ""}`}
              onClick={() => setSelectedDate(d.key)}
            >
              <span className="date-pill-day">{d.label.split(",")[0]}</span>
              <span className="date-pill-date">{d.dateNum}</span>
              <span style={{ fontSize: "11px", opacity: 0.8 }}>{d.month}</span>
            </div>
          ))}
        </div>

        {/* Theatres List */}
        {theatresWithShows.length === 0 ? (
          <div
            style={{
              background: "var(--bg-card)",
              border: "1px solid var(--border-subtle)",
              borderRadius: "var(--radius-lg)",
              padding: "60px 24px",
              textAlign: "center"
            }}
          >
            <Film size={40} color="var(--text-dim)" style={{ marginBottom: "14px" }} />
            <h3 style={{ color: "#fff", marginBottom: "8px" }}>No shows scheduled on {selectedDate}</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "14px", maxWidth: "450px", margin: "0 auto 16px auto" }}>
              {isLocationFiltered({ state: selectedState, district: selectedDistrict, city: selectedCity }) && totalShowsForDateAnyCity > 0
                ? `There are ${totalShowsForDateAnyCity} shows in other locations on this date, but none in ${
                    selectedCity !== "All Cities"
                      ? selectedCity
                      : selectedDistrict !== "All Districts"
                        ? selectedDistrict
                        : selectedState
                  }.`
                : "Theatres have not published schedules for this date yet. Try picking another date or city."}
            </p>

            {isLocationFiltered({ state: selectedState, district: selectedDistrict, city: selectedCity }) && totalShowsForDateAnyCity > 0 && (
              <div style={{ display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
                {selectedCity !== "All Cities" && (
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => changeCity("All Cities")}
                  >
                    Switch to All Cities
                  </button>
                )}
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => changeLocation({ state: "All States", district: "All Districts", city: "All Cities" })}
                >
                  Show All Locations
                </button>
              </div>
            )}
          </div>
        ) : (
          <div style={{ display: "flex", flexDirection: "column", gap: "16px" }}>
            {theatresWithShows.map(({ theatre, shows: tShows }) => (
              <div
                key={theatre._id}
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "var(--radius-lg)",
                  padding: "20px 24px"
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px", flexWrap: "wrap", gap: "12px" }}>
                  <div>
                    <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
                      <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#fff" }}>
                        {theatre.name}
                      </h3>
                      <span
                        style={{
                          background: "rgba(34, 197, 94, 0.15)",
                          color: "#4ade80",
                          border: "1px solid rgba(34, 197, 94, 0.3)",
                          fontSize: "11px",
                          fontWeight: "700",
                          padding: "2px 6px",
                          borderRadius: "4px"
                        }}
                      >
                        Verified Cinema
                      </span>
                    </div>

                    <div style={{ fontSize: "13px", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "6px", marginTop: "4px" }}>
                      <MapPin size={13} color="var(--red-primary)" />
                      <span>{theatre.location || theatre.city || "Cinema Hub"}</span>
                      {theatre.facilities && theatre.facilities.length > 0 && (
                        <>
                          <span>•</span>
                          <span>{theatre.facilities.slice(0, 3).join(", ")}</span>
                        </>
                      )}
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: "6px", flexWrap: "wrap" }}>
                    <span style={{ fontSize: "11px", background: "var(--bg-surface)", border: "1px solid var(--border-subtle)", padding: "3px 8px", borderRadius: "4px", color: "var(--text-dim)" }}>
                      4K Laser
                    </span>
                    <span style={{ fontSize: "11px", background: "var(--bg-surface)", border: "1px solid var(--border-subtle)", padding: "3px 8px", borderRadius: "4px", color: "var(--text-dim)" }}>
                      Dolby Atmos
                    </span>
                  </div>
                </div>

                {/* Showtimes Chips */}
                <div style={{ display: "flex", gap: "12px", flexWrap: "wrap", borderTop: "1px solid var(--border-subtle)", paddingTop: "14px" }}>
                  {tShows.map((s) => {
                    // Check available seat count
                    const availableCount = (s.seats || []).filter(
                      (st) => st.status === "available"
                    ).length;
                    const isCompleted = isShowCompleted(s.date, s.time);
                    const isFillingFast = !isCompleted && availableCount < 15 && availableCount > 0;
                    const isSoldOut = !isCompleted && availableCount === 0;
                    const isBlocked = isCompleted || isSoldOut;

                    return (
                      <button
                        key={s._id}
                        onClick={() => {
                          if (isCompleted) {
                            showToast(
                              "This show has already been completed. You cannot book tickets for a completed show.",
                              "error"
                            );
                            return;
                          }
                          navigate(`/book/${s._id}`);
                        }}
                        disabled={isSoldOut}
                        title={
                          isCompleted
                            ? "This show has already been completed"
                            : isSoldOut
                              ? "Show Housefull"
                              : `Book ${s.time}`
                        }
                        style={{
                          background: isBlocked ? "rgba(255,255,255,0.03)" : "var(--bg-surface)",
                          border: `1px solid ${
                            isCompleted
                              ? "rgba(139, 92, 246, 0.35)"
                              : isSoldOut
                                ? "var(--border-subtle)"
                                : "rgba(229, 9, 20, 0.35)"
                          }`,
                          borderRadius: "var(--radius-md)",
                          padding: "10px 16px",
                          cursor: isBlocked ? "not-allowed" : "pointer",
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "center",
                          gap: "3px",
                          minWidth: "110px",
                          transition: "all 0.2s",
                          opacity: isCompleted ? 0.72 : 1
                        }}
                        onMouseEnter={(e) => {
                          if (!isBlocked) {
                            e.currentTarget.style.borderColor = "var(--red-primary)";
                            e.currentTarget.style.transform = "translateY(-2px)";
                          }
                        }}
                        onMouseLeave={(e) => {
                          if (!isBlocked) {
                            e.currentTarget.style.borderColor = "rgba(229, 9, 20, 0.35)";
                            e.currentTarget.style.transform = "none";
                          }
                        }}
                      >
                        <span style={{ fontSize: "15px", fontWeight: "800", color: isBlocked ? "var(--text-dim)" : "#fff" }}>
                          {s.time}
                        </span>

                        <div style={{ display: "flex", alignItems: "center", gap: "6px", fontSize: "11px" }}>
                          <span style={{ color: "var(--text-dim)" }}>{s.screenName || "Screen 1"}</span>
                          <span style={{ color: isBlocked ? "var(--text-dim)" : "var(--green-accent)", fontWeight: "700" }}>
                            ₹{s.price}
                          </span>
                        </div>

                        {isCompleted && (
                          <span
                            style={{
                              fontSize: "10px",
                              color: "#c4b5fd",
                              background: "rgba(139, 92, 246, 0.18)",
                              border: "1px solid rgba(139, 92, 246, 0.4)",
                              padding: "1px 6px",
                              borderRadius: "3px",
                              fontWeight: "700",
                              textTransform: "uppercase"
                            }}
                          >
                            Completed
                          </span>
                        )}
                        {isFillingFast && (
                          <span style={{ fontSize: "10px", color: "var(--amber-accent)", fontWeight: "700" }}>
                            Filling Fast
                          </span>
                        )}
                        {isSoldOut && (
                          <span
                            style={{
                              fontSize: "10px",
                              color: "#fff",
                              background: "#ef4444",
                              padding: "1px 6px",
                              borderRadius: "3px",
                              fontWeight: "800",
                              letterSpacing: "0.5px",
                              textTransform: "uppercase"
                            }}
                          >
                            Housefull
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Trailer Modal */}
      {showTrailer && (
        <TrailerModal
          movie={movie}
          isOpen={showTrailer}
          prefetchedTrailer={prefetchedTrailer}
          onClose={() => setShowTrailer(false)}
        />
      )}
    </div>
  );
}
