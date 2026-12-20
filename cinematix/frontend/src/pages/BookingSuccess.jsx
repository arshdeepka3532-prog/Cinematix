import { useEffect, useState } from "react";
import { useParams, useLocation, Link, useNavigate } from "react-router-dom";
import { CheckCircle2, Ticket, ArrowLeft, Printer, Sparkles } from "lucide-react";
import { api, formatBookingDateTime } from "../api";
import TicketCard from "../components/TicketCard";

export default function BookingSuccess() {
  const { id } = useParams();
  const location = useLocation();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(location.state?.booking || null);
  const confirmationMessage =
    location.state?.confirmationMessage ||
    "Ticket booking confirmed! Your digital boarding pass is ready.";
  const [loading, setLoading] = useState(!booking);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!booking) {
      setLoading(true);
      api(`/bookings/${id}`)
        .then((data) => setBooking(data.booking))
        .catch((err) => setError(err.message))
        .finally(() => setLoading(false));
    }
  }, [id, booking]);

  if (loading) {
    return (
      <div style={{ textAlign: "center", padding: "100px 20px", color: "var(--text-muted)" }}>
        Confirming booking details...
      </div>
    );
  }

  if (error || !booking) {
    return (
      <div className="main-content" style={{ textAlign: "center", padding: "60px 20px" }}>
        <h2 style={{ color: "#fff", marginBottom: "12px" }}>Booking Confirmation</h2>
        <p style={{ color: "var(--text-muted)", marginBottom: "20px" }}>{error || "Unable to load booking details."}</p>
        <Link to="/tickets" className="btn btn-primary">Go to My Tickets</Link>
      </div>
    );
  }

  return (
    <div className="main-content" style={{ maxWidth: "760px", margin: "0 auto" }}>
      <div style={{ marginBottom: "16px" }}>
        <button
          type="button"
          className="btn btn-secondary btn-sm"
          onClick={() => (window.history.length > 1 ? navigate(-1) : navigate("/tickets"))}
        >
          <ArrowLeft size={16} /> Back
        </button>
      </div>

      {/* 3.1 Success Banner */}
      <div style={{ textAlign: "center", marginBottom: "36px" }}>
        <div
          style={{
            width: "72px",
            height: "72px",
            borderRadius: "50%",
            background: "rgba(34, 197, 94, 0.15)",
            border: "2px solid #22c55e",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 16px",
            color: "var(--green-accent)",
            boxShadow: "0 0 24px rgba(34, 197, 94, 0.3)"
          }}
        >
          <CheckCircle2 size={40} />
        </div>

        <h1 style={{ fontSize: "32px", fontWeight: "800", color: "#fff", marginBottom: "8px" }}>
          Booking Confirmed!
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "16px", marginBottom: "14px" }}>
          Your tickets have been reserved and payment was successfully processed.
        </p>

        <div
          style={{
            background: "rgba(34, 197, 94, 0.12)",
            border: "1px solid rgba(34, 197, 94, 0.35)",
            borderRadius: "var(--radius-md)",
            padding: "10px 16px",
            marginBottom: "12px",
            fontSize: "14px",
            fontWeight: "600",
            color: "#4ade80"
          }}
        >
          {confirmationMessage}
          {booking.createdAt && (
            <div style={{ fontSize: "12px", color: "#bbf7d0", fontWeight: "500", marginTop: "4px" }}>
              Booked On: {formatBookingDateTime(booking.createdAt)}
            </div>
          )}
        </div>

        <div
          style={{
            display: "inline-block",
            background: "var(--bg-surface)",
            border: "1px solid var(--border-subtle)",
            borderRadius: "var(--radius-full)",
            padding: "6px 18px",
            marginTop: "12px",
            fontSize: "13px",
            color: "var(--text-main)"
          }}
        >
          Booking ID: <strong style={{ color: "var(--red-primary)", fontFamily: "var(--font-mono)" }}>{booking.bookingId || id}</strong>
        </div>
      </div>

      {/* The Printable Ticket Card */}
      <TicketCard booking={booking} />

      {/* Action Buttons */}
      <div
        style={{
          display: "flex",
          justifyContent: "center",
          gap: "16px",
          marginTop: "32px",
          flexWrap: "wrap"
        }}
      >
        <button className="btn btn-secondary" onClick={() => window.print()}>
          <Printer size={16} /> Print / Save Ticket
        </button>

        <Link to="/tickets" className="btn btn-primary">
          <Ticket size={16} /> View My Bookings
        </Link>

        <Link to="/" className="btn btn-outline">
          Book Another Movie
        </Link>
      </div>
    </div>
  );
}
