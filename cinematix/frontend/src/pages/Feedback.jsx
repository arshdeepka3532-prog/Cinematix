import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Star, MessageSquare, CheckCircle, Send, Clock, User, Sparkles, ThumbsUp } from "lucide-react";
import { api } from "../api";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";

// Interactive Star Rating Component
function StarSelector({ value, onChange, label, description }) {
  const [hovered, setHovered] = useState(0);

  return (
    <div style={{ marginBottom: "18px" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "4px" }}>
        <label style={{ fontSize: "14px", fontWeight: "700", color: "#fff" }}>
          {label}
        </label>
        <span style={{ fontSize: "13px", fontWeight: "700", color: "#f59e0b" }}>
          {hovered || value} / 5 Stars
        </span>
      </div>
      {description && (
        <div style={{ fontSize: "12px", color: "var(--text-muted, #94a3b8)", marginBottom: "8px" }}>
          {description}
        </div>
      )}
      <div style={{ display: "flex", gap: "6px" }}>
        {[1, 2, 3, 4, 5].map((star) => (
          <button
            key={star}
            type="button"
            onClick={() => onChange(star)}
            onMouseEnter={() => setHovered(star)}
            onMouseLeave={() => setHovered(0)}
            style={{
              background: "none",
              border: "none",
              cursor: "pointer",
              padding: "4px",
              transition: "transform 0.15s ease",
              transform: (hovered >= star || value >= star) ? "scale(1.15)" : "scale(1)"
            }}
          >
            <Star
              size={24}
              fill={(hovered >= star || (!hovered && value >= star)) ? "#f59e0b" : "transparent"}
              color={(hovered >= star || (!hovered && value >= star)) ? "#f59e0b" : "rgba(255, 255, 255, 0.25)"}
            />
          </button>
        ))}
      </div>
    </div>
  );
}

export default function Feedback() {
  const { user } = useAuth();
  const { showToast } = useToast();

  const [overallRating, setOverallRating] = useState(5);
  const [bookingRating, setBookingRating] = useState(5);
  const [paymentRating, setPaymentRating] = useState(5);
  const [platformRating, setPlatformRating] = useState(5);
  const [category, setCategory] = useState("General");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  // Past feedback list
  const [pastFeedbacks, setPastFeedbacks] = useState([]);
  const [loadingPast, setLoadingPast] = useState(false);

  const loadMyFeedback = () => {
    if (!user) return;
    setLoadingPast(true);
    api("/feedback/my")
      .then((data) => setPastFeedbacks(data.feedbacks || []))
      .catch((err) => console.warn("Failed to load feedback history:", err.message))
      .finally(() => setLoadingPast(false));
  };

  useEffect(() => {
    loadMyFeedback();
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) {
      showToast?.("Please sign in to submit your feedback", "info");
      return;
    }
    if (!comment.trim()) {
      showToast?.("Please write a brief comment describing your experience", "error");
      return;
    }

    setSubmitting(true);
    try {
      await api("/feedback", {
        method: "POST",
        body: {
          overallRating,
          bookingRating,
          paymentRating,
          platformRating,
          category,
          comment: comment.trim()
        }
      });

      showToast?.("Thank you! Your feedback has been submitted to the CinemaTix team.", "success");
      setSubmitted(true);
      setComment("");
      loadMyFeedback();
    } catch (err) {
      showToast?.(err.message || "Failed to submit feedback", "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="main-content" style={{ maxWidth: "1000px", margin: "0 auto", padding: "40px 20px" }}>
      {/* Header */}
      <div style={{ textAlign: "center", marginBottom: "36px" }}>
        <div
          style={{
            display: "inline-flex",
            alignItems: "center",
            gap: "8px",
            padding: "6px 14px",
            borderRadius: "20px",
            background: "rgba(229, 9, 20, 0.12)",
            border: "1px solid rgba(229, 9, 20, 0.3)",
            color: "var(--red-primary, #e50914)",
            fontSize: "12px",
            fontWeight: "700",
            marginBottom: "12px"
          }}
        >
          <Sparkles size={14} /> Customer Voice & Platform Experience
        </div>
        <h1 style={{ fontSize: "32px", fontWeight: "800", color: "#fff", marginBottom: "8px" }}>
          Customer Ratings & Feedback
        </h1>
        <p style={{ color: "var(--text-muted, #94a3b8)", fontSize: "15px", maxWidth: "540px", margin: "0 auto" }}>
          Help us improve your cinema journey. Rate our platform, ticket booking, payment flow, and share your suggestions.
        </p>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: pastFeedbacks.length > 0 ? "1.2fr 0.8fr" : "1fr", gap: "32px" }}>
        {/* Form Card */}
        <div
          style={{
            background: "#0c101d",
            border: "1px solid rgba(255, 255, 255, 0.1)",
            borderRadius: "16px",
            padding: "32px",
            boxShadow: "0 20px 40px rgba(0, 0, 0, 0.6)"
          }}
        >
          {submitted ? (
            <div style={{ textAlign: "center", padding: "40px 20px" }}>
              <div
                style={{
                  width: "60px",
                  height: "60px",
                  borderRadius: "50%",
                  background: "rgba(34, 197, 94, 0.15)",
                  border: "1px solid #22c55e",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  margin: "0 auto 16px auto",
                  color: "#22c55e"
                }}
              >
                <CheckCircle size={32} />
              </div>
              <h2 style={{ color: "#fff", fontSize: "22px", fontWeight: "700", marginBottom: "8px" }}>
                Feedback Submitted!
              </h2>
              <p style={{ color: "var(--text-muted, #94a3b8)", fontSize: "14px", marginBottom: "24px" }}>
                Your insights directly help the CinemaTix administration improve theatre screenings, booking convenience, and payments.
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSubmitted(false)}
              >
                Submit Another Feedback
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit}>
              <h3 style={{ color: "#fff", fontSize: "18px", fontWeight: "700", marginBottom: "20px", display: "flex", alignItems: "center", gap: "8px" }}>
                <MessageSquare size={18} color="var(--red-primary, #e50914)" />
                Rate Your Experience
              </h3>

              {!user && (
                <div
                  style={{
                    background: "rgba(56, 189, 248, 0.08)",
                    border: "1px solid rgba(56, 189, 248, 0.25)",
                    borderRadius: "10px",
                    padding: "12px 14px",
                    marginBottom: "20px",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    flexWrap: "wrap",
                    fontSize: "13px",
                    color: "var(--text-main, #e2e8f0)"
                  }}
                >
                  <span>Sign in to submit your feedback and view your past submissions.</span>
                  <Link
                    to="/login"
                    state={{ from: "/feedback" }}
                    className="btn btn-primary btn-sm"
                  >
                    Sign In
                  </Link>
                </div>
              )}

              {/* Category */}
              <div style={{ marginBottom: "20px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "700", color: "#fff", marginBottom: "6px" }}>
                  Feedback Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "10px 14px",
                    background: "#131828",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                    borderRadius: "8px",
                    color: "#fff",
                    fontSize: "14px"
                  }}
                >
                  <option value="General">General Platform Experience</option>
                  <option value="Booking">Seat Selection & Ticket Booking</option>
                  <option value="Payment">Payment & Checkout Gateway</option>
                  <option value="Theatre Experience">Theatre & Screen Quality</option>
                  <option value="App UI">Website UI & Performance</option>
                </select>
              </div>

              {/* Star Ratings Grid */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "16px", marginBottom: "8px" }}>
                <StarSelector
                  label="Overall Rating"
                  description="Your overall impression of CinemaTix"
                  value={overallRating}
                  onChange={setOverallRating}
                />
                <StarSelector
                  label="Ticket Booking"
                  description="Ease of finding shows and picking seats"
                  value={bookingRating}
                  onChange={setBookingRating}
                />
                <StarSelector
                  label="Payment Flow"
                  description="Speed and clarity of payment processing"
                  value={paymentRating}
                  onChange={setPaymentRating}
                />
                <StarSelector
                  label="Platform & UI"
                  description="Design, responsiveness and navigation"
                  value={platformRating}
                  onChange={setPlatformRating}
                />
              </div>

              {/* Written Comment */}
              <div style={{ marginBottom: "24px" }}>
                <label style={{ display: "block", fontSize: "13px", fontWeight: "700", color: "#fff", marginBottom: "6px" }}>
                  Written Feedback & Suggestions *
                </label>
                <textarea
                  rows={4}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Tell us what you liked, what can be improved, or any issues you encountered during booking..."
                  style={{
                    width: "100%",
                    padding: "12px 14px",
                    background: "#131828",
                    border: "1px solid rgba(255, 255, 255, 0.15)",
                    borderRadius: "8px",
                    color: "#fff",
                    fontSize: "14px",
                    lineHeight: 1.5,
                    resize: "vertical"
                  }}
                />
                <div style={{ fontSize: "11px", color: "var(--text-dim, #64748b)", marginTop: "4px", textAlign: "right" }}>
                  {comment.length} / 1500 characters
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="btn btn-primary btn-block btn-lg"
                style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px" }}
              >
                <Send size={16} />
                {submitting ? "Submitting Your Review..." : "Submit Feedback"}
              </button>
            </form>
          )}
        </div>

        {/* History Column */}
        {pastFeedbacks.length > 0 && (
          <div>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "16px" }}>
              <h3 style={{ color: "#fff", fontSize: "18px", fontWeight: "700" }}>
                My Previous Submissions
              </h3>
              <span style={{ fontSize: "12px", color: "var(--text-muted, #94a3b8)" }}>
                {pastFeedbacks.length} submitted
              </span>
            </div>

            <div style={{ display: "flex", flexDirection: "column", gap: "12px" }}>
              {pastFeedbacks.map((fb) => (
                <div
                  key={fb._id}
                  style={{
                    background: "#0c101d",
                    border: "1px solid rgba(255, 255, 255, 0.08)",
                    borderRadius: "12px",
                    padding: "16px"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "8px" }}>
                    <span
                      style={{
                        background: "rgba(229, 9, 20, 0.12)",
                        color: "var(--red-primary, #e50914)",
                        fontSize: "11px",
                        fontWeight: "700",
                        padding: "2px 8px",
                        borderRadius: "4px"
                      }}
                    >
                      {fb.category}
                    </span>
                    <div style={{ display: "flex", alignItems: "center", gap: "3px" }}>
                      {[1, 2, 3, 4, 5].map((st) => (
                        <Star
                          key={st}
                          size={13}
                          fill={fb.overallRating >= st ? "#f59e0b" : "transparent"}
                          color={fb.overallRating >= st ? "#f59e0b" : "rgba(255,255,255,0.2)"}
                        />
                      ))}
                    </div>
                  </div>

                  <p style={{ color: "var(--text-main, #e2e8f0)", fontSize: "13px", lineHeight: 1.5, marginBottom: "10px" }}>
                    "{fb.comment}"
                  </p>

                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "11px", color: "var(--text-dim, #64748b)" }}>
                    <div style={{ display: "flex", gap: "8px" }}>
                      <span>Booking: {fb.bookingRating}★</span>
                      <span>Payment: {fb.paymentRating}★</span>
                      <span>UI: {fb.platformRating}★</span>
                    </div>
                    <span>{new Date(fb.createdAt).toLocaleDateString("en-IN", { day: "2-digit", month: "short" })}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
