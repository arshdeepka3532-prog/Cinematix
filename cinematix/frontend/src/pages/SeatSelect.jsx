import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { ChevronLeft, ShieldAlert, ArrowRight, Clock, MapPin, Sparkles, Lock, RefreshCw } from "lucide-react";
import { api, money, isShowCompleted } from "../api";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";

const MAX_SEATS = 10;

export default function SeatSelect() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [show, setShow] = useState(null);
  const [selectedSeats, setSelectedSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [lastRefreshed, setLastRefreshed] = useState(Date.now());

  const loadShow = (silent = false) => {
    if (!silent) setLoading(true);
    api(`/shows/${id}`)
      .then((data) => {
        setShow(data);
        setLastRefreshed(Date.now());
      })
      .catch((err) => {
        if (!silent) setError(err.message);
      })
      .finally(() => {
        if (!silent) setLoading(false);
      });
  };

  useEffect(() => {
    loadShow(false);
    // Poll/refresh every 12s to sync real-time seat availability across customers
    const timer = setInterval(() => loadShow(true), 12000);
    return () => clearInterval(timer);
  }, [id]);

  // Group seats by Row letter (A, B, C...)
  const seatRows = useMemo(() => {
    if (!show || !show.seats) return [];
    const map = {};

    for (const seat of show.seats) {
      const rowLetter = seat.seatNumber.charAt(0);
      if (!map[rowLetter]) {
        map[rowLetter] = [];
      }
      map[rowLetter].push(seat);
    }

    return Object.entries(map).sort(([a], [b]) => a.localeCompare(b));
  }, [show]);

  // Check if show is already completed
  const isCompleted = useMemo(() => {
    if (!show) return false;
    return isShowCompleted(show.date, show.time);
  }, [show]);

  // Check if all seats are booked
  const isHousefull = useMemo(() => {
    if (!show || !show.seats || show.seats.length === 0) return false;
    return show.seats.filter((s) => s.status === "available").length === 0;
  }, [show]);

  const toggleSeat = (seat) => {
    if (isCompleted) {
      showToast("This show has already been completed. You cannot book tickets for a completed show.", "error");
      return;
    }

    if (isHousefull) {
      showToast("This show is Housefull. No more seats are available.", "error");
      return;
    }

    if (seat.status === "booked") {
      showToast(`Seat ${seat.seatNumber} is already booked`, "error");
      return;
    }

    if (seat.status === "locked" && seat.lockedBy && seat.lockedBy !== user?.id) {
      showToast(`Seat ${seat.seatNumber} is temporarily reserved by another customer`, "error");
      return;
    }

    setSelectedSeats((prev) => {
      if (prev.includes(seat.seatNumber)) {
        return prev.filter((s) => s !== seat.seatNumber);
      }

      if (prev.length >= MAX_SEATS) {
        showToast(`You can select at most ${MAX_SEATS} seats per transaction`, "error");
        return prev;
      }

      return [...prev, seat.seatNumber];
    });
  };

  const handleProceed = () => {
    if (isCompleted) {
      showToast("This show has already been completed. You cannot book tickets for a completed show.", "error");
      return;
    }

    if (selectedSeats.length === 0) {
      showToast("Please choose at least one seat to proceed", "error");
      return;
    }

    if (!user) {
      showToast("Please sign in with your customer account to continue", "info");
      navigate("/login", { state: { from: `/book/${id}` } });
      return;
    }

    if (user.role === "admin" || user.role === "owner") {
      showToast(
        `${user.role === "admin" ? "Administrators" : "Theatre owners"} cannot book movie tickets. Please sign in with a Customer account.`,
        "error"
      );
      return;
    }

    // Navigate to Summary & Payment with selected seats
    navigate(`/book/${id}/summary`, {
      state: {
        showId: id,
        seats: selectedSeats
      }
    });
  };

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "100px 20px", color: "var(--text-muted)" }}>
        Loading real-time seat configuration...
      </div>
    );
  }

  if (error || !show) {
    return (
      <div className="main-content" style={{ textAlign: "center", padding: "60px 20px" }}>
        <h2 style={{ color: "#fff", marginBottom: "12px" }}>Show Not Found</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "20px" }}>{error || "Show schedule unavailable."}</p>
        <Link to="/" className="btn btn-primary">Back to Movies</Link>
      </div>
    );
  }

  const movie = show.movie || {};
  const theatre = show.theatre || {};
  const totalAmount = show.price * selectedSeats.length;
  const isRestrictedRole = user?.role === "admin" || user?.role === "owner";

  return (
    <div className="main-content">
      {/* Show Completed Alert Banner */}
      {isCompleted && (
        <div
          style={{
            background: "rgba(139, 92, 246, 0.16)",
            border: "2px solid #8b5cf6",
            color: "#fff",
            padding: "16px 20px",
            borderRadius: "var(--radius-lg)",
            marginBottom: "20px",
            textAlign: "center",
            boxShadow: "0 0 25px rgba(139, 92, 246, 0.22)"
          }}
        >
          <div style={{ display: "inline-block", background: "#7c3aed", color: "#fff", padding: "3px 10px", borderRadius: "4px", fontWeight: "900", letterSpacing: "1px", textTransform: "uppercase", fontSize: "12px", marginBottom: "6px" }}>
            SHOW COMPLETED
          </div>
          <h3 style={{ fontSize: "17px", fontWeight: "800", margin: "4px 0" }}>
            This show has already been completed
          </h3>
          <p style={{ color: "#ddd6fe", fontSize: "13px", margin: 0 }}>
            You cannot book tickets for a completed show. Please go back and select an upcoming showtime.
          </p>
        </div>
      )}

      {/* Housefull Alert Banner */}
      {!isCompleted && isHousefull && (
        <div
          style={{
            background: "rgba(239, 68, 68, 0.2)",
            border: "2px solid #ef4444",
            color: "#fff",
            padding: "16px 20px",
            borderRadius: "var(--radius-lg)",
            marginBottom: "20px",
            textAlign: "center",
            boxShadow: "0 0 25px rgba(239, 68, 68, 0.25)"
          }}
        >
          <div style={{ display: "inline-block", background: "#ef4444", color: "#fff", padding: "3px 10px", borderRadius: "4px", fontWeight: "900", letterSpacing: "1px", textTransform: "uppercase", fontSize: "13px", marginBottom: "6px" }}>
            HOUSEFULL
          </div>
          <h3 style={{ fontSize: "17px", fontWeight: "800", margin: "4px 0" }}>
            All seats for this show have been booked
          </h3>
          <p style={{ color: "#fca5a5", fontSize: "13px", margin: 0 }}>
            Further bookings for this screening are currently disabled. Please select another showtime or date.
          </p>
        </div>
      )}

      {/* Role-Based Alert for Admin & Owner */}
      {isRestrictedRole && (
        <div
          style={{
            background: "rgba(239, 68, 68, 0.15)",
            border: "1px solid rgba(239, 68, 68, 0.4)",
            color: "#fca5a5",
            padding: "14px 20px",
            borderRadius: "var(--radius-md)",
            marginBottom: "20px",
            display: "flex",
            alignItems: "center",
            gap: "12px",
            fontSize: "14px",
            fontWeight: 600
          }}
        >
          <ShieldAlert size={20} color="#ef4444" style={{ flexShrink: 0 }} />
          <div>
            <strong>Booking Restricted: </strong>
            {user?.role === "admin"
              ? "You are logged in with an Administrator account. Admins can view seat charts and configuration, but cannot book tickets."
              : "You are logged in with a Theatre Owner account. Theatre owners cannot book movie tickets through this portal."}
            <div style={{ marginTop: "4px", fontSize: "12px", color: "#fecaca" }}>
              To book tickets, please log out and sign in with a registered Customer account.
            </div>
          </div>
        </div>
      )}

      {/* Header Bar */}
      <div className="seat-header">
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <button
            className="btn btn-secondary btn-sm"
            onClick={() => navigate(-1)}
            style={{ borderRadius: "50%", width: "36px", height: "36px", padding: 0, display: "flex", alignItems: "center", justifyContent: "center" }}
            title="Go Back"
          >
            <ChevronLeft size={18} />
          </button>

          <div>
            <h1 style={{ fontSize: "20px", fontWeight: "800", color: "#fff", marginBottom: "2px" }}>
              {theatre.name}
            </h1>
            <div style={{ fontSize: "13px", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "6px", flexWrap: "wrap" }}>
              <span style={{ color: "var(--red-primary)", fontWeight: "700" }}>{movie.title}</span>
              <span>•</span>
              <span>{show.date}</span>
              <span>•</span>
              <span style={{ color: "#fff", fontWeight: "600" }}>{show.time}</span>
              <span>•</span>
              <span>{show.screenName || "Screen 1"}</span>
            </div>
          </div>
        </div>

        <div style={{ textAlign: "right" }}>
          <div style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>TICKET FARE</div>
          <div style={{ fontSize: "20px", fontWeight: "800", color: "#fff" }}>
            ₹{show.price} <span style={{ fontSize: "12px", color: "var(--text-muted)", fontWeight: "normal" }}>/ seat</span>
          </div>
        </div>
      </div>

      {/* Real-time Concurrency Protection Banner */}
      <div
        style={{
          background: "rgba(56, 189, 248, 0.08)",
          border: "1px solid rgba(56, 189, 248, 0.2)",
          borderRadius: "var(--radius-md)",
          padding: "10px 16px",
          marginBottom: "24px",
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          fontSize: "12px",
          color: "#bae6fd",
          flexWrap: "wrap",
          gap: "8px"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Lock size={14} color="#38bdf8" />
          <span>Real-time concurrency active: Temporary 10-minute seat locking ensures no duplicate bookings across customers.</span>
        </div>
        <div style={{ display: "flex", alignItems: "center", gap: "6px", color: "var(--text-dim)", fontSize: "11px" }}>
          <RefreshCw size={12} className="spin-slow" />
          <span>Live synced</span>
        </div>
      </div>

      {/* Screen Visualization */}
      <div className="screen-container">
        <div className="screen-beam" />
        <div className="screen-text">ALL EYES THIS WAY · SCREEN</div>
      </div>

      {/* Interactive Seat Map */}
      <div className="seat-grid-wrap">
        {seatRows.map(([rowLetter, seats]) => {
          // Categorize rows visually
          const isPremium = ["A", "B"].includes(rowLetter.toUpperCase());
          const isGold = ["C", "D", "E"].includes(rowLetter.toUpperCase());
          const categoryName = isPremium ? "Platinum Tier" : isGold ? "Gold Tier" : "Silver Tier";

          return (
            <div key={rowLetter} className="seat-row" title={categoryName}>
              <span className="seat-row-label">{rowLetter}</span>

              {seats.map((seat) => {
                const isSelected = selectedSeats.includes(seat.seatNumber);
                const isBooked = seat.status === "booked";
                const isLocked = seat.status === "locked" && seat.lockedBy && seat.lockedBy !== user?.id;

                let seatTitle = `Seat ${seat.seatNumber} — ₹${show.price} (${categoryName})`;
                if (isBooked) seatTitle += " [Sold Out]";
                if (isLocked) seatTitle += " [Reserved by another user]";

                return (
                  <button
                    key={seat.seatNumber}
                    className={`seat-btn ${isSelected ? "selected" : ""} ${isBooked ? "booked" : ""} ${isLocked ? "locked" : ""}`}
                    disabled={isBooked || isLocked || isCompleted}
                    onClick={() => toggleSeat(seat)}
                    title={seatTitle}
                  >
                    {seat.seatNumber.slice(1)}
                  </button>
                );
              })}

              <span className="seat-row-label">{rowLetter}</span>
            </div>
          );
        })}
      </div>

      {/* Seat Legend */}
      <div className="seat-legend" style={{ margin: "28px auto", maxWidth: "600px", justifyContent: "center" }}>
        <div className="legend-item">
          <div className="legend-box available" />
          <span>Available</span>
        </div>
        <div className="legend-item">
          <div className="legend-box selected" />
          <span>Selected</span>
        </div>
        <div className="legend-item">
          <div className="legend-box" style={{ background: "rgba(245, 158, 11, 0.4)", border: "1px solid #f59e0b" }} />
          <span>Reserved (Locked)</span>
        </div>
        <div className="legend-item">
          <div className="legend-box booked" />
          <span>Sold Out</span>
        </div>
      </div>

      {/* Bottom Floating Proceed Bar */}
      <div
        style={{
          background: "var(--bg-card)",
          border: "1px solid var(--border-subtle)",
          borderRadius: "var(--radius-lg)",
          padding: "18px 24px",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "16px",
          boxShadow: "var(--shadow-lg)"
        }}
      >
        <div>
          <div style={{ fontSize: "12px", color: "var(--text-muted)", textTransform: "uppercase" }}>
            Selected Seats ({selectedSeats.length} / {MAX_SEATS} max):
          </div>
          <div style={{ fontSize: "16px", fontWeight: "700", color: "#fff", fontFamily: "var(--font-mono)" }}>
            {selectedSeats.length > 0 ? selectedSeats.sort().join(", ") : "Please select seats on the layout"}
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
          <div style={{ textAlign: "right" }}>
            <div style={{ fontSize: "11px", color: "var(--text-muted)" }}>TOTAL PAYABLE</div>
            <div style={{ fontSize: "22px", fontWeight: "800", color: "var(--green-accent)", fontFamily: "var(--font-mono)" }}>
              {money(totalAmount)}
            </div>
          </div>

          <button
            className="btn btn-primary btn-lg"
            disabled={selectedSeats.length === 0 || isRestrictedRole || isHousefull || isCompleted}
            onClick={handleProceed}
            title={
              isCompleted
                ? "This show has already been completed"
                : isHousefull
                  ? "This show is Housefull"
                  : isRestrictedRole
                    ? "Admin/Owner accounts cannot book tickets"
                    : "Proceed to booking summary"
            }
          >
            {isCompleted ? (
              "Show Completed — Booking Closed"
            ) : isHousefull ? (
              "Show Housefull"
            ) : isRestrictedRole ? (
              "Booking Disabled (Admin/Owner)"
            ) : (
              <>
                Proceed to Payment <ArrowRight size={18} />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
