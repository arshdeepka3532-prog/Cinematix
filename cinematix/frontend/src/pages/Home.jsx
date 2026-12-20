import { useEffect, useState, useMemo, useRef } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Search,
  Star,
  Play,
  Sparkles,
  Film,
  Clock,
  Calendar,
  ArrowRight,
  TrendingUp,
  MapPin,
  ChevronLeft,
  ChevronRight,
  ShieldCheck,
  Headphones,
  CreditCard,
  Ticket,
  Tv
} from "lucide-react";
import { api, isLocationFiltered, buildLocationQuery } from "../api";
import { useAuth } from "../AuthContext";
import Poster from "../components/Poster";
import TrailerModal from "../components/TrailerModal";

const POPULAR_LOCATIONS = [
  { label: "All Locations", state: "All States", district: "All Districts", city: "All Cities" },
  { label: "Himachal Pradesh", state: "Himachal Pradesh", district: "All Districts", city: "All Cities" },
  { label: "Shimla", state: "Himachal Pradesh", district: "Shimla", city: "Shimla" },
  { label: "Dharamshala", state: "Himachal Pradesh", district: "Kangra", city: "Dharamshala" },
  { label: "Manali", state: "Himachal Pradesh", district: "Kullu", city: "Manali" },
  { label: "Solan", state: "Himachal Pradesh", district: "Solan", city: "Solan" },
  { label: "Chandigarh", state: "Punjab", district: "Chandigarh", city: "Chandigarh" },
  { label: "Delhi-NCR", state: "Delhi", district: "All Districts", city: "All Cities" },
  { label: "Mumbai", state: "Maharashtra", district: "Mumbai", city: "All Cities" }
];

export default function Home() {
  const navigate = useNavigate();
  const {
    selectedState,
    selectedDistrict,
    selectedCity,
    changeLocation
  } = useAuth();

  const [movies, setMovies] = useState([]);
  const [genres, setGenres] = useState([]);
  const [languages, setLanguages] = useState(["All", "Hindi", "English"]);
  const [activeTab, setActiveTab] = useState("now_showing");
  const [selectedGenre, setSelectedGenre] = useState("all");
  const [selectedLanguage, setSelectedLanguage] = useState("all");
  const [searchTerm, setSearchTerm] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTrailer, setActiveTrailer] = useState(null);
  const [locationMovieIds, setLocationMovieIds] = useState(null);

  // Carousel slider state
  const [carouselIndex, setCarouselIndex] = useState(0);
  const sliderRef = useRef(null);

  useEffect(() => {
    setLoading(true);
    api("/movies")
      .then((data) => {
        setMovies(data.movies || []);
        if (data.genres && data.genres.length > 0) {
          setGenres(["All", ...data.genres]);
        }
        if (data.languages && data.languages.length > 0) {
          setLanguages(["All", ...data.languages]);
        }
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (!isLocationFiltered({ state: selectedState, district: selectedDistrict, city: selectedCity })) {
      setLocationMovieIds(null);
      return;
    }

    let cancelled = false;
    const query = buildLocationQuery({
      state: selectedState,
      district: selectedDistrict,
      city: selectedCity
    });
    const summaryUrl = query ? `/shows${query}&summary=true` : "/shows?summary=true";

    api(summaryUrl)
      .then((data) => {
        if (cancelled) return;
        const ids = new Set(
          (data.shows || [])
            .map((s) => s.movie?._id || s.movie)
            .filter(Boolean)
            .map((id) => String(id))
        );
        setLocationMovieIds(ids);
      })
      .catch(() => {
        if (!cancelled) setLocationMovieIds(new Set());
      });

    return () => {
      cancelled = true;
    };
  }, [selectedState, selectedDistrict, selectedCity]);

  // Top featured movies for BookMyShow Carousel (up to 5 items)
  const carouselMovies = useMemo(() => {
    const withMedia = movies.filter((m) => m.backdropPath || m.posterPath);
    if (locationMovieIds !== null) {
      const local = withMedia.filter((m) => locationMovieIds.has(String(m._id)));
      if (local.length > 0) return local.slice(0, 5);
    }
    return withMedia.slice(0, 5);
  }, [movies, locationMovieIds]);

  // Auto-advance hero carousel every 6s
  useEffect(() => {
    if (carouselMovies.length <= 1) return;
    const timer = setInterval(() => {
      setCarouselIndex((prev) => (prev + 1) % carouselMovies.length);
    }, 6000);
    return () => clearInterval(timer);
  }, [carouselMovies.length]);

  // Recommended Movies (Top rated / trending)
  const recommendedMovies = useMemo(() => {
    return [...movies]
      .filter((m) => {
        if (m.status === "upcoming") return false;
        if (locationMovieIds !== null && !locationMovieIds.has(String(m._id))) return false;
        return true;
      })
      .sort((a, b) => (b.rating || 0) - (a.rating || 0))
      .slice(0, 5);
  }, [movies, locationMovieIds]);

  // Filter movies for Tabbed Section (Now Showing vs Upcoming)
  const filteredTabMovies = useMemo(() => {
    return movies.filter((m) => {
      if (activeTab === "now_showing" && m.status === "upcoming") return false;
      if (activeTab === "upcoming" && m.status !== "upcoming") return false;

      if (activeTab === "now_showing" && locationMovieIds !== null) {
        if (!locationMovieIds.has(String(m._id))) return false;
      }

      if (selectedGenre.toLowerCase() !== "all") {
        const has = (m.genres || []).some(
          (g) => g.toLowerCase() === selectedGenre.toLowerCase()
        );
        if (!has) return false;
      }

      if (selectedLanguage.toLowerCase() !== "all") {
        const lang = (m.language || "English").toLowerCase();
        if (lang !== selectedLanguage.toLowerCase()) return false;
      }

      if (searchTerm.trim()) {
        const term = searchTerm.toLowerCase();
        const matchesTitle = m.title?.toLowerCase().includes(term);
        const matchesOverview = m.overview?.toLowerCase().includes(term);
        const matchesGenre = (m.genres || []).some((g) => g.toLowerCase().includes(term));
        if (!matchesTitle && !matchesOverview && !matchesGenre) return false;
      }

      return true;
    });
  }, [movies, activeTab, selectedGenre, selectedLanguage, searchTerm, locationMovieIds]);

  const activeHeroMovie = carouselMovies[carouselIndex] || carouselMovies[0] || movies[0];

  return (
    <div>
      <div className="main-content" style={{ paddingTop: "24px" }}>
        {/* 2. City Selector Quick Bar */}
        <div
          style={{
            background: "var(--bg-card)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "var(--radius-lg)",
            padding: "12px 20px",
            marginBottom: "24px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "12px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "8px", fontSize: "14px", color: "var(--text-muted)" }}>
            <MapPin size={18} color="var(--red-primary)" />
            <span>
              Showing movies in{" "}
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
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
            <span style={{ fontSize: "12px", color: "var(--text-dim)", marginRight: "4px" }}>Quick Pick:</span>
            {POPULAR_LOCATIONS.map((loc) => {
              const isSelected =
                (loc.city !== "All Cities" && selectedCity === loc.city) ||
                (loc.city === "All Cities" && loc.state !== "All States" && selectedState === loc.state && selectedDistrict === loc.district) ||
                (loc.state === "All States" && selectedState === "All States" && selectedCity === "All Cities");

              return (
                <button
                  key={loc.label}
                  onClick={() => changeLocation(loc)}
                  style={{
                    fontSize: "12px",
                    padding: "4px 10px",
                    borderRadius: "20px",
                    border: "1px solid",
                    borderColor: isSelected ? "var(--red-primary)" : "var(--border-subtle)",
                    background: isSelected ? "rgba(229, 9, 20, 0.15)" : "var(--bg-surface)",
                    color: isSelected ? "#fff" : "var(--text-muted)",
                    cursor: "pointer",
                    fontWeight: isSelected ? "700" : "500",
                    transition: "all 0.15s ease"
                  }}
                >
                  {loc.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. BookMyShow Iconic Hero Carousel */}
        {activeHeroMovie && (
          <div
            style={{
              position: "relative",
              borderRadius: "16px",
              overflow: "hidden",
              marginBottom: "36px",
              boxShadow: "var(--shadow-lg)",
              background: "#0d1322",
              border: "1px solid var(--border-subtle)"
            }}
          >
            {/* Backdrop Hero with smooth gradient overlay */}
            <div
              style={{
                height: "380px",
                width: "100%",
                backgroundSize: "cover",
                backgroundPosition: "center top",
                backgroundImage: `url(${activeHeroMovie.backdropPath || activeHeroMovie.posterPath})`,
                position: "relative"
              }}
            >
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  background:
                    "linear-gradient(90deg, #0a0e17 0%, rgba(10, 14, 23, 0.92) 40%, rgba(10, 14, 23, 0.45) 75%, rgba(10, 14, 23, 0.8) 100%)"
                }}
              />

              {/* Slide Content */}
              <div
                style={{
                  position: "absolute",
                  inset: 0,
                  padding: "40px 48px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: "32px",
                  zIndex: 2
                }}
              >
                <div style={{ maxWidth: "580px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "12px" }}>
                    <span
                      style={{
                        background: "var(--red-primary)",
                        color: "#fff",
                        fontSize: "11px",
                        fontWeight: "800",
                        textTransform: "uppercase",
                        padding: "3px 8px",
                        borderRadius: "4px",
                        letterSpacing: "0.5px"
                      }}
                    >
                      Featured Blockbuster
                    </span>

                    {activeHeroMovie.rating > 0 && (
                      <span
                        style={{
                          background: "rgba(0,0,0,0.7)",
                          color: "#f59e0b",
                          fontSize: "12px",
                          fontWeight: "700",
                          padding: "3px 8px",
                          borderRadius: "4px",
                          display: "flex",
                          alignItems: "center",
                          gap: "4px",
                          border: "1px solid rgba(245, 158, 11, 0.3)"
                        }}
                      >
                        <Star size={12} fill="#f59e0b" color="#f59e0b" />
                        {activeHeroMovie.rating.toFixed(1)}/10 IMDb
                      </span>
                    )}

                    <span style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                      {activeHeroMovie.language || "English"}
                    </span>
                  </div>

                  <h1
                    style={{
                      fontSize: "36px",
                      fontWeight: "900",
                      color: "#fff",
                      lineHeight: 1.15,
                      marginBottom: "12px",
                      textShadow: "0 2px 10px rgba(0,0,0,0.5)"
                    }}
                  >
                    {activeHeroMovie.title}
                  </h1>

                  <div
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      fontSize: "13px",
                      color: "var(--text-muted)",
                      marginBottom: "14px"
                    }}
                  >
                    <span style={{ display: "flex", alignItems: "center", gap: "4px" }}>
                      <Clock size={13} /> {activeHeroMovie.duration || "2h 15m"}
                    </span>
                    <span>•</span>
                    <span>
                      {Array.isArray(activeHeroMovie.genres)
                        ? activeHeroMovie.genres.join(", ")
                        : activeHeroMovie.genres || "Action, Drama"}
                    </span>
                    <span>•</span>
                    <span>2D, 3D, IMAX 3D</span>
                  </div>

                  <p
                    style={{
                      fontSize: "14px",
                      color: "#cbd5e1",
                      lineHeight: 1.5,
                      marginBottom: "24px",
                      maxHeight: "64px",
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      display: "-webkit-box",
                      WebkitLineClamp: 3,
                      WebkitBoxOrient: "vertical"
                    }}
                  >
                    {activeHeroMovie.overview || "Experience the magic of cinema on the biggest screens with Dolby Atmos sound."}
                  </p>

                  <div style={{ display: "flex", gap: "14px", flexWrap: "wrap" }}>
                    <Link
                      to={`/movies/${activeHeroMovie._id}`}
                      className="btn btn-primary btn-lg"
                      style={{ padding: "12px 28px", fontSize: "15px", fontWeight: "700" }}
                    >
                      Book Tickets
                    </Link>

                    {activeHeroMovie.trailerUrl && (
                      <button
                        className="btn btn-secondary btn-lg"
                        style={{ padding: "12px 20px" }}
                        onClick={() => setActiveTrailer(activeHeroMovie)}
                      >
                        <Play size={16} fill="#fff" /> Watch Trailer
                      </button>
                    )}
                  </div>
                </div>

                {/* Right side poster display */}
                <div style={{ flexShrink: 0 }}>
                  <Poster
                    movie={activeHeroMovie}
                    style={{
                      width: "160px",
                      height: "240px",
                      borderRadius: "12px",
                      objectFit: "cover",
                      boxShadow: "0 10px 30px rgba(0,0,0,0.7)",
                      border: "1px solid rgba(255,255,255,0.15)"
                    }}
                  />
                </div>
              </div>
            </div>

            {/* Slider Controls (Prev / Next Buttons) */}
            {carouselMovies.length > 1 && (
              <>
                <button
                  onClick={() =>
                    setCarouselIndex(
                      (prev) => (prev - 1 + carouselMovies.length) % carouselMovies.length
                    )
                  }
                  style={{
                    position: "absolute",
                    top: "50%",
                    left: "14px",
                    transform: "translateY(-50%)",
                    width: "40px",
                    height: "40px",
                    borderRadius: "50%",
                    background: "rgba(10, 14, 23, 0.75)",
                    border: "1px solid var(--border-subtle)",
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    zIndex: 10,
                    backdropFilter: "blur(6px)",
                    transition: "all 0.15s"
                  }}
                  title="Previous Movie"
                >
                  <ChevronLeft size={20} />
                </button>

                <button
                  onClick={() =>
                    setCarouselIndex((prev) => (prev + 1) % carouselMovies.length)
                  }
                  style={{
                    position: "absolute",
                    top: "50%",
                    right: "14px",
                    transform: "translateY(-50%)",
                    width: "40px",
                    height: "40px",
                    borderRadius: "50%",
                    background: "rgba(10, 14, 23, 0.75)",
                    border: "1px solid var(--border-subtle)",
                    color: "#fff",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    cursor: "pointer",
                    zIndex: 10,
                    backdropFilter: "blur(6px)",
                    transition: "all 0.15s"
                  }}
                  title="Next Movie"
                >
                  <ChevronRight size={20} />
                </button>

                {/* Indicator Dots */}
                <div
                  style={{
                    position: "absolute",
                    bottom: "16px",
                    left: "50%",
                    transform: "translateX(-50%)",
                    display: "flex",
                    gap: "8px",
                    zIndex: 10
                  }}
                >
                  {carouselMovies.map((_, i) => (
                    <button
                      key={i}
                      onClick={() => setCarouselIndex(i)}
                      style={{
                        width: i === carouselIndex ? "28px" : "8px",
                        height: "8px",
                        borderRadius: "4px",
                        background: i === carouselIndex ? "var(--red-primary)" : "rgba(255,255,255,0.4)",
                        transition: "all 0.3s ease",
                        cursor: "pointer"
                      }}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* 4. BookMyShow Core: RECOMMENDED MOVIES ROW */}
        {recommendedMovies.length > 0 && !searchTerm && (
          <section style={{ marginBottom: "44px" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: "20px"
              }}
            >
              <div>
                <h2
                  style={{
                    fontSize: "24px",
                    fontWeight: "800",
                    color: "#fff",
                    letterSpacing: "-0.5px"
                  }}
                >
                  Recommended Movies
                </h2>
                <div style={{ fontSize: "13px", color: "var(--text-muted)" }}>
                  Hand-picked blockbusters screening now in cinemas
                </div>
              </div>

              <Link
                to="/movies"
                style={{
                  fontSize: "14px",
                  fontWeight: "700",
                  color: "var(--red-primary)",
                  display: "flex",
                  alignItems: "center",
                  gap: "4px"
                }}
              >
                See All <ArrowRight size={14} />
              </Link>
            </div>

            {/* Horizontal BookMyShow Movie Cards */}
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fill, minmax(210px, 1fr))",
                gap: "22px"
              }}
            >
              {recommendedMovies.slice(0, 5).map((m) => {
                const votes = Math.round(((m.rating || 8) * 4.3 + 12) * 10) / 10;
                return (
                  <div
                    key={m._id}
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      cursor: "pointer"
                    }}
                    onClick={() => navigate(`/movies/${m._id}`)}
                  >
                    {/* Poster Wrap with rounded corners & rating overlay */}
                    <div
                      style={{
                        position: "relative",
                        borderRadius: "12px",
                        overflow: "hidden",
                        aspectRatio: "2/3",
                        background: "var(--bg-surface)",
                        boxShadow: "0 6px 18px rgba(0,0,0,0.35)",
                        transition: "transform 0.2s ease, box-shadow 0.2s ease"
                      }}
                      onMouseEnter={(e) => {
                        e.currentTarget.style.transform = "translateY(-4px)";
                        e.currentTarget.style.boxShadow = "0 12px 28px rgba(0,0,0,0.5)";
                      }}
                      onMouseLeave={(e) => {
                        e.currentTarget.style.transform = "none";
                        e.currentTarget.style.boxShadow = "0 6px 18px rgba(0,0,0,0.35)";
                      }}
                    >
                      <Poster
                        movie={m}
                        style={{
                          width: "100%",
                          height: "100%",
                          objectFit: "cover"
                        }}
                      />

                      {/* Bottom BookMyShow Rating Strip */}
                      <div
                        style={{
                          position: "absolute",
                          bottom: 0,
                          left: 0,
                          right: 0,
                          background: "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.7) 70%, transparent 100%)",
                          padding: "18px 10px 8px",
                          display: "flex",
                          justifyContent: "space-between",
                          alignItems: "center"
                        }}
                      >
                        <div style={{ display: "flex", alignItems: "center", gap: "5px" }}>
                          <Star size={13} fill="#f59e0b" color="#f59e0b" />
                          <span style={{ fontSize: "13px", fontWeight: "800", color: "#fff" }}>
                            {m.rating ? m.rating.toFixed(1) : "8.5"}/10
                          </span>
                        </div>
                        <span style={{ fontSize: "11px", color: "var(--text-muted)" }}>
                          {votes}K Votes
                        </span>
                      </div>
                    </div>

                    {/* Movie Info */}
                    <div style={{ paddingTop: "10px" }}>
                      <h3
                        style={{
                          fontSize: "16px",
                          fontWeight: "800",
                          color: "#fff",
                          marginBottom: "3px",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis"
                        }}
                        title={m.title}
                      >
                        {m.title}
                      </h3>

                      <div
                        style={{
                          fontSize: "13px",
                          color: "var(--text-muted)",
                          whiteSpace: "nowrap",
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                          marginBottom: "4px"
                        }}
                      >
                        {Array.isArray(m.genres) ? m.genres.join(" / ") : m.genres || "Action / Drama"}
                      </div>

                      <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                        <span
                          style={{
                            fontSize: "11px",
                            background: "rgba(255,255,255,0.06)",
                            border: "1px solid var(--border-subtle)",
                            padding: "2px 6px",
                            borderRadius: "4px",
                            color: "var(--text-dim)",
                            fontWeight: "600"
                          }}
                        >
                          {m.language || "English"}
                        </span>
                        <span style={{ fontSize: "11px", color: "var(--text-dim)" }}>
                          {m.duration || "2h 15m"}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* 5. BookMyShow Live Stream / Endless Entertainment Banner */}
        <div
          style={{
            background: "linear-gradient(135deg, #1e1b4b 0%, #311042 50%, #1e1b4b 100%)",
            border: "1px solid rgba(139, 92, 246, 0.3)",
            borderRadius: "16px",
            padding: "24px 32px",
            marginBottom: "44px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            flexWrap: "wrap",
            gap: "20px"
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "18px" }}>
            <div
              style={{
                width: "56px",
                height: "56px",
                borderRadius: "50%",
                background: "rgba(139, 92, 246, 0.2)",
                border: "1px solid #8b5cf6",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#c084fc",
                flexShrink: 0
              }}
            >
              <Tv size={28} />
            </div>

            <div>
              <div
                style={{
                  fontSize: "11px",
                  fontWeight: "800",
                  letterSpacing: "1.5px",
                  textTransform: "uppercase",
                  color: "#c084fc",
                  marginBottom: "2px"
                }}
              >
                CINEMATIX THEATRE EXPERIENCES
              </div>
              <h3 style={{ fontSize: "20px", fontWeight: "800", color: "#fff" }}>
                Discover Verified Cinemas Near You
              </h3>
              <p style={{ fontSize: "13px", color: "#cbd5e1" }}>
                Book tickets for IMAX, 4DX, and Dolby Atmos screenings across approved partner multiplexes.
              </p>
            </div>
          </div>

          <Link to="/theatres" className="btn btn-primary" style={{ padding: "10px 22px" }}>
            Explore Verified Theatres
          </Link>
        </div>

        {/* 6. Tabs & Explore Section (Now Showing vs Upcoming) */}
        <section style={{ marginBottom: "50px" }}>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginBottom: "20px",
              flexWrap: "wrap",
              gap: "16px"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "16px", flexWrap: "wrap" }}>
              <div className="tabs-group" style={{ margin: 0 }}>
                <button
                  className={`tab-btn ${activeTab === "now_showing" ? "active" : ""}`}
                  onClick={() => setActiveTab("now_showing")}
                >
                  Now Showing
                </button>
                <button
                  className={`tab-btn ${activeTab === "upcoming" ? "active" : ""}`}
                  onClick={() => setActiveTab("upcoming")}
                >
                  Upcoming Releases
                </button>
              </div>

              {/* Language Filter Dropdown */}
              <select
                value={selectedLanguage}
                onChange={(e) => setSelectedLanguage(e.target.value)}
                style={{
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "20px",
                  padding: "6px 14px",
                  color: "#fff",
                  fontSize: "12px",
                  fontWeight: "600",
                  outline: "none",
                  cursor: "pointer"
                }}
              >
                <option value="all">All Languages</option>
                {languages.filter((l) => l !== "All").map((lang) => (
                  <option key={lang} value={lang}>
                    {lang}
                  </option>
                ))}
              </select>

              {/* In-tab Search */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  background: "var(--bg-surface)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "20px",
                  padding: "4px 12px",
                  gap: "8px"
                }}
              >
                <Search size={14} color="var(--text-dim)" />
                <input
                  type="text"
                  placeholder="Filter by title..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  style={{
                    background: "none",
                    border: "none",
                    outline: "none",
                    color: "#fff",
                    fontSize: "12px",
                    width: "160px"
                  }}
                />
              </div>
            </div>

            <Link
              to="/movies"
              style={{
                fontSize: "13px",
                fontWeight: "700",
                color: "var(--red-primary)",
                display: "flex",
                alignItems: "center",
                gap: "4px"
              }}
            >
              Explore Full Catalog <ArrowRight size={14} />
            </Link>
          </div>

          {/* Genre Filter Chips */}
          {genres.length > 0 && (
            <div className="filter-chips-bar" style={{ marginBottom: "24px" }}>
              {genres.map((g) => (
                <button
                  key={g}
                  className={`filter-chip ${selectedGenre.toLowerCase() === g.toLowerCase() ? "active" : ""}`}
                  onClick={() => setSelectedGenre(g)}
                >
                  {g}
                </button>
              ))}
            </div>
          )}

          {/* Movie Grid */}
          {loading ? (
            <div style={{ textAlign: "center", padding: "80px 0", color: "var(--text-muted)" }}>
              Loading movies...
            </div>
          ) : error ? (
            <div className="alert">{error}</div>
          ) : filteredTabMovies.length === 0 ? (
            <div
              style={{
                textAlign: "center",
                padding: "80px 20px",
                background: "var(--bg-card)",
                borderRadius: "var(--radius-lg)",
                border: "1px solid var(--border-subtle)"
              }}
            >
              <Film size={44} color="var(--text-dim)" style={{ marginBottom: "12px" }} />
              <h3 style={{ color: "#fff", marginBottom: "8px" }}>
                {activeTab === "now_showing" && locationMovieIds !== null
                  ? "No shows scheduled in this location"
                  : "No movies found"}
              </h3>
              <p style={{ color: "var(--text-muted)", fontSize: "14px", marginBottom: locationMovieIds !== null ? "16px" : 0 }}>
                {activeTab === "now_showing" && locationMovieIds !== null
                  ? "No theatres have active shows for the selected location right now."
                  : "Try adjusting your search query or selecting a different genre."}
              </p>
              {activeTab === "now_showing" && locationMovieIds !== null && (
                <button
                  className="btn btn-secondary btn-sm"
                  onClick={() => changeLocation({ state: "All States", district: "All Districts", city: "All Cities" })}
                >
                  Show All Locations
                </button>
              )}
            </div>
          ) : (
            <div className="movie-grid">
              {filteredTabMovies.map((movie) => (
                <div key={movie._id} className="movie-card">
                  <div className="movie-poster-wrap">
                    <Poster movie={movie} className="movie-poster" />

                    {/* BookMyShow Rating Pill */}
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

                    {/* Hover Overlay */}
                    <div className="movie-poster-overlay">
                      {movie.trailerUrl && (
                        <button
                          className="trailer-play-btn"
                          onClick={() => setActiveTrailer(movie)}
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
                      <span>{Array.isArray(movie.genres) ? movie.genres.slice(0, 2).join(", ") : movie.genres || "Action"}</span>
                      <span>•</span>
                      <span>{movie.duration || "2h 15m"}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* 7. BookMyShow Features / Perks Strip */}
        <div
          style={{
            borderTop: "1px solid var(--border-subtle)",
            paddingTop: "36px",
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
            gap: "24px"
          }}
        >
          <div style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
            <div style={{ color: "var(--red-primary)", marginTop: "2px" }}>
              <ShieldCheck size={28} />
            </div>
            <div>
              <h4 style={{ fontSize: "15px", fontWeight: "700", color: "#fff", marginBottom: "3px" }}>
                100% Verified Tickets
              </h4>
              <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                Official ticketing partner with genuine digital boarding passes.
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
            <div style={{ color: "var(--green-accent)", marginTop: "2px" }}>
              <CreditCard size={28} />
            </div>
            <div>
              <h4 style={{ fontSize: "15px", fontWeight: "700", color: "#fff", marginBottom: "3px" }}>
                Instant Refund & Cancel
              </h4>
              <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                Hassle-free self-serve ticket cancellation with direct refunds.
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
            <div style={{ color: "var(--blue-accent)", marginTop: "2px" }}>
              <Headphones size={28} />
            </div>
            <div>
              <h4 style={{ fontSize: "15px", fontWeight: "700", color: "#fff", marginBottom: "3px" }}>
                24/7 Customer Help
              </h4>
              <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                Dedicated support for all your booking queries and questions.
              </p>
            </div>
          </div>

          <div style={{ display: "flex", gap: "14px", alignItems: "flex-start" }}>
            <div style={{ color: "var(--amber-accent)", marginTop: "2px" }}>
              <Ticket size={28} />
            </div>
            <div>
              <h4 style={{ fontSize: "15px", fontWeight: "700", color: "#fff", marginBottom: "3px" }}>
                Real-Time Seat Locking
              </h4>
              <p style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                Instant interactive seat maps with live availability and Housefull alerts.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Trailer Modal */}
      {activeTrailer && (
        <TrailerModal
          movie={activeTrailer}
          onClose={() => setActiveTrailer(null)}
        />
      )}
    </div>
  );
}
