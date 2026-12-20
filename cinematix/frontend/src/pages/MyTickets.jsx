import { useEffect, useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Ticket, Calendar, Clock, MapPin, ArrowLeft, ArrowRight, Star, CheckCircle2, X, Send } from "lucide-react";
import { api, money, isShowCompleted, formatBookingDateTime } from "../api";
import { useToast } from "../ToastContext";
import TicketCard from "../components/TicketCard";
import Poster from "../components/Poster";

export default function MyTickets() {
  const { showToast } = useToast();
  const [bookings, setBookings] = useState([]);
  const [myReviews, setMyReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState("upcoming");
  const [selectedTicket, setSelectedTicket] = useState(null);

  // Movie Rating / Review Modal State
  const [reviewBooking, setReviewBooking] = useState(null);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewHover, setReviewHover] = useState(0);
  const [reviewComment, setReviewComment] = useState("");
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadBookings = () => {
    setLoading(true);
    Promise.all([
      api("/bookings/my"),
      api("/feedback/my").catch(() => ({ feedbacks: [] }))
    ])
      .then(([bData, fData]) => {
        setBookings(bData.bookings || []);
        setMyReviews(fData.feedbacks || []);
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadBookings();
  }, []);

  useEffect(() => {
    if (!selectedTicket) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") setSelectedTicket(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedTicket]);

  const handleCancelBooking = async (booking) => {
    if (!window.confirm(`Are you sure you want to cancel booking #${booking.bookingId || booking._id.slice(-6)}? Your payment of ₹${booking.totalAmount} will be refunded and your seats will be released.`)) {
      return;
    }

    try {
      const data = await api(`/bookings/${booking._id}/cancel`, { method: "PUT" });
      showToast(data.message || "Booking cancelled and refund processed", "success");
      loadBookings();
      if (selectedTicket?._id === booking._id) {
        setSelectedTicket(null);
      }
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  // Map bookingId -> existing review
  const reviewByBookingId = useMemo(() => {
    const map = {};
    myReviews.forEach((r) => {
      const bId = r.booking?._id || r.booking;
      if (bId) map[bId.toString()] = r;
    });
    return map;
  }, [myReviews]);

  const checkCompleted = (b) => {
    if (b.bookingStatus === "cancelled") return false;
    return Boolean(b.isShowCompleted) || isShowCompleted(b.show?.date, b.show?.time);
  };

  const upcomingCount = useMemo(
    () => bookings.filter((b) => b.bookingStatus !== "cancelled" && !checkCompleted(b)).length,
    [bookings]
  );

  const pastCount = useMemo(
    () => bookings.filter((b) => b.bookingStatus === "cancelled" || checkCompleted(b)).length,
    [bookings]
  );

  const filteredBookings = useMemo(() => {
    return bookings.filter((b) => {
      const isCancelled = b.bookingStatus === "cancelled";
      const isPast = checkCompleted(b);

      if (activeTab === "upcoming") {
        return !isCancelled && !isPast;
      }
      return isCancelled || isPast;
    });
  }, [bookings, activeTab]);

  const openReviewModal = (booking) => {
    const existing = reviewByBookingId[booking._id];
    setReviewBooking(booking);
    setReviewRating(existing ? existing.overallRating : 5);
    setReviewComment(existing ? existing.comment : "");
    setReviewHover(0);
  };

  const handleSubmitMovieReview = async (e) => {
    e.preventDefault();
    if (!reviewBooking) return;
    if (!reviewComment.trim()) {
      showToast("Please write a short review about the movie", "error");
      return;
    }

    const movieId = reviewBooking.show?.movie?._id || reviewBooking.show?.movie;
    setSubmittingReview(true);
    try {
      const res = await api("/feedback", {
        method: "POST",
        body: {
          movie: movieId || null,
          booking: reviewBooking._id,
          overallRating: reviewRating,
          category: "Movie Review",
          comment: reviewComment.trim()
        }
      });
      showToast(res.message || "Thank you for reviewing the movie!", "success");
      setReviewBooking(null);
      loadBookings();
    } catch (err) {
      showToast(err.message || "Failed to submit review", "error");
    } finally {
      setSubmittingReview(false);
    }
  };

  return (
    <div className="main-content" style={{ maxWidth: "960px", margin: "0 auto" }}>
      {/* Header */}
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "28px", flexWrap: "wrap", gap: "16px" }}>
        <div>
          <h1 style={{ fontSize: "30px", fontWeight: "800", color: "#fff", marginBottom: "4px" }}>
            My Bookings
          </h1>
          <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>
            View upcoming passes, completed show history, and rate movies you have watched.
          </p>
        </div>

        <div className="tabs-group" style={{ margin: 0 }}>
          <button
            className={`tab-btn ${activeTab === "upcoming" ? "active" : ""}`}
            onClick={() => setActiveTab("upcoming")}
          >
            Upcoming ({upcomingCount})
          </button>
          <button
            className={`tab-btn ${activeTab === "past" ? "active" : ""}`}
            onClick={() => setActiveTab("past")}
          >
            Past Bookings ({pastCount})
          </button>
        </div>
      </div>

      {loading ? (
        <div style={{ textAlign: "center", padding: "60px 0", color: "var(--text-muted)" }}>
          Loading your bookings...
        </div>
      ) : error ? (
        <div className="alert">{error}</div>
      ) : filteredBookings.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "80px 20px",
            background: "var(--bg-card)",
            borderRadius: "var(--radius-lg)",
            border: "1px solid var(--border-subtle)"
          }}
        >
          <Ticket size={40} color="var(--text-dim)" style={{ marginBottom: "14px" }} />
          <h3 style={{ color: "#fff", marginBottom: "8px" }}>
            {activeTab === "upcoming" ? "No upcoming bookings" : "No past bookings"}
          </h3>
          <p style={{ color: "var(--text-muted)", fontSize: "14px", marginBottom: "20px" }}>
            {activeTab === "upcoming"
              ? "You haven't booked any movies for upcoming showtimes yet."
              : "Completed shows and cancelled bookings will appear here automatically."}
          </p>
          <Link to="/" className="btn btn-primary">
            Explore Now Showing Movies <ArrowRight size={15} />
          </Link>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          {filteredBookings.map((booking) => {
            const show = booking.show || {};
            const movie = show.movie || {};
            const theatre = booking.theatre || show.theatre || {};
            const isCancelled = booking.bookingStatus === "cancelled";
            const isCompleted = checkCompleted(booking);
            const bookingCode = booking.bookingId || `#${(booking._id || "").slice(-6).toUpperCase()}`;
            const paymentLabel =
              booking.paymentStatus === "refunded"
                ? "Refunded"
                : booking.paymentStatus === "paid"
                ? "Paid"
                : booking.paymentStatus || "Paid";
            const existingReview = reviewByBookingId[booking._id];

            return (
              <div
                key={booking._id}
                style={{
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "var(--radius-lg)",
                  padding: "20px",
                  display: "flex",
                  gap: "20px",
                  alignItems: "center",
                  flexWrap: "wrap"
                }}
              >
                <Poster
                  movie={movie}
                  style={{
                    width: "84px",
                    height: "120px",
                    borderRadius: "var(--radius-md)",
                    objectFit: "cover",
                    flexShrink: 0
                  }}
                />

                <div style={{ flex: 1, minWidth: "240px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "4px", flexWrap: "wrap" }}>
                    <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#fff" }}>
                      {movie.title || "Movie Ticket"}
                    </h3>

                    {isCancelled ? (
                      <span
                        className="role-tag"
                        style={{
                          background: "rgba(239, 68, 68, 0.15)",
                          color: "#f87171",
                          border: "1px solid #ef4444"
                        }}
                      >
                        Cancelled
                      </span>
                    ) : isCompleted ? (
                      <span
                        className="role-tag"
                        style={{
                          background: "rgba(139, 92, 246, 0.18)",
                          color: "#c4b5fd",
                          border: "1px solid rgba(139, 92, 246, 0.45)",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "4px"
                        }}
                      >
                        <CheckCircle2 size={12} /> Show Completed
                      </span>
                    ) : (
                      <span
                        className="role-tag"
                        style={{
                          background: "rgba(34, 197, 94, 0.15)",
                          color: "#4ade80",
                          border: "1px solid #22c55e"
                        }}
                      >
                        Confirmed
                      </span>
                    )}

                    <span
                      style={{
                        fontFamily: "var(--font-mono)",
                        fontSize: "11px",
                        color: "var(--amber-accent)",
                        background: "rgba(245, 158, 11, 0.1)",
                        padding: "2px 8px",
                        borderRadius: "4px",
                        border: "1px solid rgba(245, 158, 11, 0.25)"
                      }}
                    >
                      ID: {bookingCode}
                    </span>
                  </div>

                  <div style={{ fontSize: "12px", color: "var(--text-dim)", marginBottom: "6px" }}>
                    {movie.language || "English"} {movie.duration ? `• ${movie.duration}` : ""}
                    {Array.isArray(movie.genres) && movie.genres.length > 0 ? ` • ${movie.genres.slice(0, 2).join(", ")}` : ""}
                  </div>

                  <div style={{ fontSize: "13px", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "4px", marginBottom: "10px" }}>
                    <MapPin size={13} color="var(--red-primary)" />
                    {theatre.name || "Cinema"}
                    {theatre.location ? `, ${theatre.location}` : ""} • {show.screenName || "Screen 1"}
                  </div>

                  <div style={{ fontSize: "12px", color: "var(--text-dim)", display: "flex", gap: "16px", flexWrap: "wrap", alignItems: "center" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                      <Calendar size={12} /> <strong>Date:</strong> {show.date || "—"}
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                      <Clock size={12} /> <strong>Time:</strong> {show.time || "—"}
                    </span>
                    <span>
                      <strong>Seats:</strong>{" "}
                      <span style={{ color: "#fff", fontFamily: "var(--font-mono)" }}>
                        {booking.seats?.join(", ") || "—"}
                      </span>
                    </span>
                    <span>
                      <strong>Amount:</strong>{" "}
                      <span style={{ color: "#fff", fontWeight: 700 }}>{money(booking.totalAmount)}</span>
                    </span>
                    <span>
                      <strong>Payment:</strong>{" "}
                      <span
                        style={{
                          color: paymentLabel === "Refunded" ? "#fbbf24" : "#4ade80",
                          fontWeight: 700
                        }}
                      >
                        {paymentLabel}
                      </span>
                    </span>
                    {booking.createdAt && (
                      <span>
                        <strong>Booked On:</strong>{" "}
                        <span style={{ color: "#e2e8f0" }}>
                          {formatBookingDateTime(booking.createdAt)}
                        </span>
                      </span>
                    )}
                  </div>
                </div>

                <div style={{ display: "flex", flexDirection: "column", gap: "8px", minWidth: "160px" }}>
                  <button
                    className="btn btn-secondary btn-sm"
                    onClick={() => setSelectedTicket(booking)}
                  >
                    View Ticket Pass
                  </button>

                  {isCompleted && !isCancelled && (
                    <button
                      className="btn btn-primary btn-sm"
                      style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
                      onClick={() => openReviewModal(booking)}
                    >
                      <Star size={13} fill={existingReview ? "#fff" : "transparent"} />
                      {existingReview ? `Reviewed (${existingReview.overallRating}★)` : "Rate & Review Movie"}
                    </button>
                  )}

                  {!isCancelled && !isCompleted && (
                    <button
                      className="btn btn-outline btn-sm"
                      style={{ color: "#f87171", borderColor: "#7f1d1d" }}
                      onClick={() => handleCancelBooking(booking)}
                    >
                      Cancel Booking
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Ticket Modal */}
      {selectedTicket && (
        <div className="modal-overlay" onClick={() => setSelectedTicket(null)}>
          <div style={{ maxWidth: "680px", width: "100%" }} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: "flex", justifyContent: "flex-start", marginBottom: "12px" }}>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSelectedTicket(null)}
              >
                <ArrowLeft size={16} /> Back
              </button>
            </div>
            <TicketCard booking={selectedTicket} onCancel={handleCancelBooking} />
          </div>
        </div>
      )}

      {/* Rate & Review Movie Modal */}
      {reviewBooking && (
        <div className="modal-overlay" onClick={() => setReviewBooking(null)}>
          <div
            className="modal-card"
            style={{
              maxWidth: "480px",
              width: "100%",
              background: "#0c101d",
              border: "1px solid rgba(255,255,255,0.12)",
              borderRadius: "16px",
              padding: "24px"
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <div>
                <h3 style={{ color: "#fff", fontSize: "18px", fontWeight: "800", margin: 0 }}>
                  Rate & Review Movie
                </h3>
                <p style={{ color: "var(--text-muted)", fontSize: "13px", margin: "4px 0 0" }}>
                  {reviewBooking.show?.movie?.title || "Completed Show"}
                </p>
              </div>
              <button
                onClick={() => setReviewBooking(null)}
                style={{ background: "none", border: "none", color: "var(--text-muted)", cursor: "pointer" }}
              >
                <X size={18} />
              </button>
            </div>

            <form onSubmit={handleSubmitMovieReview}>
              <div style={{ marginBottom: "16px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "700", color: "#fff", marginBottom: "8px" }}>
                  Your Rating ({reviewHover || reviewRating} / 5 Stars)
                </label>
                <div style={{ display: "flex", gap: "8px" }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      onMouseEnter={() => setReviewHover(star)}
                      onMouseLeave={() => setReviewHover(0)}
                      style={{ background: "none", border: "none", cursor: "pointer", padding: "2px" }}
                    >
                      <Star
                        size={28}
                        fill={(reviewHover || reviewRating) >= star ? "#f59e0b" : "transparent"}
                        color={(reviewHover || reviewRating) >= star ? "#f59e0b" : "rgba(255,255,255,0.25)"}
                      />
                    </button>
                  ))}
                </div>
              </div>

              <div style={{ marginBottom: "18px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "700", color: "#fff", marginBottom: "6px" }}>
                  Your Review *
                </label>
                <textarea
                  rows={4}
                  required
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share your thoughts on the story, performances, and theatre screening..."
                  style={{
                    width: "100%",
                    padding: "12px",
                    background: "#131828",
                    border: "1px solid rgba(255,255,255,0.15)",
                    borderRadius: "8px",
                    color: "#fff",
                    fontSize: "14px",
                    resize: "vertical"
                  }}
                />
              </div>

              <div style={{ display: "flex", gap: "10px", justifyContent: "flex-end" }}>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => setReviewBooking(null)}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary btn-sm"
                  disabled={submittingReview}
                  style={{ display: "flex", alignItems: "center", gap: "6px" }}
                >
                  <Send size={14} />
                  {submittingReview ? "Submitting..." : "Submit Review"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
