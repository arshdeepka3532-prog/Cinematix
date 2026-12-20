import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { MapPin, Film, Building2, Tv, ShieldCheck, Compass, RotateCcw } from "lucide-react";
import { api, buildLocationQuery, matchesTheatreLocation } from "../api";
import { useAuth } from "../AuthContext";

export default function Theatres() {
  const {
    selectedState,
    selectedDistrict,
    selectedCity,
    changeLocation
  } = useAuth();

  const [theatres, setTheatres] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    setLoading(true);
    setError("");
    const query = buildLocationQuery({
      state: selectedState,
      district: selectedDistrict,
      city: selectedCity
    });
    api(`/theatres${query}`)
      .then((data) => setTheatres(data.theatres || []))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [selectedState, selectedDistrict, selectedCity]);

  const filteredTheatres = theatres.filter((t) =>
    matchesTheatreLocation(t, {
      state: selectedState,
      district: selectedDistrict,
      city: selectedCity
    })
  );

  const isFiltered =
    selectedState !== "All States" ||
    selectedDistrict !== "All Districts" ||
    selectedCity !== "All Cities";

  const locationLabel = selectedCity !== "All Cities"
    ? `${selectedCity}, ${selectedDistrict !== "All Districts" ? selectedDistrict + ", " : ""}${selectedState !== "All States" ? selectedState : ""}`
    : selectedDistrict !== "All Districts"
    ? `${selectedDistrict}, ${selectedState !== "All States" ? selectedState : ""}`
    : selectedState !== "All States"
    ? selectedState
    : "All Locations";

  return (
    <div className="main-content">
      <div style={{ marginBottom: "24px", display: "flex", justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <h1 style={{ fontSize: "32px", fontWeight: "800", color: "#fff", marginBottom: "8px" }}>
            Cinema Theatres & Screens
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "15px" }}>
            Premium partner venues featuring 4DX, IMAX, and Dolby Atmos screens across Himachal Pradesh & India.
          </p>
        </div>

        {isFiltered && (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "10px",
              background: "rgba(229, 9, 20, 0.12)",
              border: "1px solid rgba(229, 9, 20, 0.3)",
              padding: "6px 14px",
              borderRadius: "20px"
            }}
          >
            <MapPin size={14} color="var(--red-primary, #e50914)" />
            <span style={{ fontSize: "13px", color: "#fff", fontWeight: "600" }}>
              {locationLabel}
            </span>
            <button
              onClick={() => changeLocation({ state: "All States", district: "All Districts", city: "All Cities" })}
              style={{
                background: "none",
                border: "none",
                color: "var(--red-primary, #e50914)",
                fontSize: "12px",
                fontWeight: "700",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: "3px",
                marginLeft: "6px"
              }}
            >
              <RotateCcw size={12} /> Clear Filter
            </button>
          </div>
        )}
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)" }}>
          Loading theatres...
        </div>
      ) : error ? (
        <div className="alert">{error}</div>
      ) : filteredTheatres.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "60px 20px",
            background: "var(--bg-card)",
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)"
          }}
        >
          <Building2 size={36} color="var(--text-dim)" style={{ marginBottom: "12px" }} />
          <h3 style={{ color: "#fff", marginBottom: "8px" }}>No theatres found for this location</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "14px", maxWidth: "420px", margin: "0 auto 16px auto" }}>
            We haven't partnered with cinemas in {locationLabel} yet.
          </p>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => changeLocation({ state: "All States", district: "All Districts", city: "All Cities" })}
          >
            View All Partner Theatres
          </button>
        </div>
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(360px, 1fr))", gap: "24px" }}>
          {filteredTheatres.map((theatre) => (
            <div key={theatre._id} className="theatre-card" style={{ margin: 0 }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "16px" }}>
                <div>
                  <h3 style={{ fontSize: "20px", fontWeight: "700", color: "#fff", marginBottom: "4px" }}>
                    {theatre.name}
                  </h3>
                  <div style={{ fontSize: "13px", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
                    <MapPin size={14} color="var(--red-primary)" />
                    {theatre.location || theatre.city}
                    {theatre.state && <span style={{ opacity: 0.7 }}>({theatre.district ? `${theatre.district}, ` : ""}{theatre.state})</span>}
                  </div>
                </div>

                <span className="role-tag" style={{ background: "rgba(34, 197, 94, 0.15)", color: "#4ade80", border: "1px solid #22c55e" }}>
                  Verified Venue
                </span>
              </div>

              <div style={{ marginBottom: "20px" }}>
                <div style={{ fontSize: "12px", color: "var(--text-dim)", textTransform: "uppercase", marginBottom: "8px" }}>
                  Auditoriums & Screens
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px" }}>
                  {(theatre.screens || []).map((screen, idx) => (
                    <div
                      key={screen._id || idx}
                      style={{
                        background: "var(--bg-surface)",
                        border: "1px solid var(--border-subtle)",
                        padding: "6px 12px",
                        borderRadius: "var(--radius-sm)",
                        fontSize: "12px",
                        color: "var(--text-main)"
                      }}
                    >
                      <strong style={{ color: "#fff" }}>{screen.name}</strong> • {screen.totalSeats} Seats ({screen.screenType || "2D"})
                    </div>
                  ))}
                </div>
              </div>

              <Link to={`/`} className="btn btn-secondary btn-sm btn-block">
                <Film size={14} /> View Now Playing Movies
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
