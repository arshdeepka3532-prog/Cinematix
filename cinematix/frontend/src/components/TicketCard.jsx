import { useState } from "react";
import { Printer, Download, MapPin, Calendar, Clock, Film, QrCode, CheckCircle2, XCircle, AlertTriangle } from "lucide-react";
import { money, isShowCompleted, formatBookingDateTime } from "../api";
import Poster from "./Poster";

export default function TicketCard({ booking, onCancel }) {
  if (!booking) return null;

  const show = booking.show || {};
  const movie = show.movie || {};
  const theatre = booking.theatre || show.theatre || {};
  const isCancelled = booking.bookingStatus === "cancelled";
  const isCompleted =
    !isCancelled &&
    (Boolean(booking.isShowCompleted) || isShowCompleted(show.date, show.time));
  const bookingCode = booking.bookingId || `#${(booking._id || "").slice(-6).toUpperCase()}`;
  const bookedDateTime = formatBookingDateTime(booking.createdAt);

  // QR Code payload containing verifiable ticket token
  const qrData = `CMTX:${bookingCode}|MOVIE:${movie.title || "Movie"}|THEATRE:${theatre.name || "Cinema"}|SEATS:${booking.seats?.join(",")}|STATUS:${booking.bookingStatus}`;
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=180x180&data=${encodeURIComponent(qrData)}&color=ffffff&bgcolor=0f172a&margin=4`;

  const [qrLoaded, setQrLoaded] = useState(true);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="ticket-wrapper">
      {/* Header Bar */}
      <div className="ticket-header-strip">
        <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <Film size={18} color="#fff" />
          <span style={{ fontWeight: "800", letterSpacing: "1.5px", fontSize: "13px" }}>
            CINEMATIX DIGITAL BOARDING PASS
          </span>
        </div>
        <div style={{ fontFamily: "var(--font-mono)", fontSize: "13px", fontWeight: "800", color: "var(--amber-accent)" }}>
          {bookingCode}
        </div>
      </div>

      {/* Main Ticket Body */}
      <div className="ticket-body">
        <Poster
          movie={movie}
          style={{
            width: "120px",
            height: "170px",
            borderRadius: "var(--radius-md)",
            objectFit: "cover",
            boxShadow: "var(--shadow-md)",
            flexShrink: 0
          }}
        />

        <div className="ticket-details" style={{ flex: 1 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "10px" }}>
            <div>
              <h3 style={{ fontSize: "22px", fontWeight: "800", color: "#fff", marginBottom: "4px" }}>
                {movie.title || "Cinema Movie Ticket"}
              </h3>
              <div style={{ fontSize: "12px", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "6px" }}>
                <span>{movie.language || "English"}</span>
                <span>•</span>
                <span>{movie.duration || "2h 15m"}</span>
                <span>•</span>
                <span>{Array.isArray(movie.genres) ? movie.genres.join(", ") : movie.genres || "Action"}</span>
              </div>
            </div>

            <span
              className="role-tag"
              style={{
                background: isCancelled
                  ? "rgba(239, 68, 68, 0.2)"
                  : isCompleted
                  ? "rgba(139, 92, 246, 0.2)"
                  : "rgba(34, 197, 94, 0.2)",
                color: isCancelled ? "#f87171" : isCompleted ? "#c4b5fd" : "#4ade80",
                fontSize: "11px",
                fontWeight: "700",
                border: `1px solid ${isCancelled ? "#ef4444" : isCompleted ? "#8b5cf6" : "#22c55e"}`,
                display: "flex",
                alignItems: "center",
                gap: "4px"
              }}
            >
              {isCancelled ? (
                <>
                  <XCircle size={12} /> CANCELLED & REFUNDED
                </>
              ) : isCompleted ? (
                <>
                  <CheckCircle2 size={12} /> SHOW COMPLETED
                </>
              ) : (
                <>
                  <CheckCircle2 size={12} /> CONFIRMED
                </>
              )}
            </span>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px", marginTop: "12px", fontSize: "13px" }}>
            <div>
              <div style={{ color: "var(--text-dim)", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.5px" }}>THEATRE & SCREEN</div>
              <div style={{ fontWeight: "700", color: "#fff", display: "flex", alignItems: "center", gap: "4px", marginTop: "2px" }}>
                <MapPin size={13} color="var(--red-primary)" />
                {theatre.name || "Cinema Theatres"}
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-muted)" }}>
                {theatre.location || theatre.city || ""} • {show.screenName || "Screen 1"}
              </div>
            </div>

            <div>
              <div style={{ color: "var(--text-dim)", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.5px" }}>SHOWTIME</div>
              <div style={{ fontWeight: "700", color: "#fff", display: "flex", alignItems: "center", gap: "4px", marginTop: "2px" }}>
                <Calendar size={13} color="var(--blue-accent)" />
                {show.date || "Today"}
              </div>
              <div style={{ fontSize: "12px", color: "var(--text-muted)", display: "flex", alignItems: "center", gap: "4px" }}>
                <Clock size={12} />
                {show.time || "Showtime"}
              </div>
            </div>
          </div>

          {bookedDateTime && (
            <div
              style={{
                marginTop: "10px",
                fontSize: "12px",
                color: "var(--text-muted)",
                display: "flex",
                alignItems: "center",
                gap: "6px",
                flexWrap: "wrap"
              }}
            >
              <span style={{ color: "var(--text-dim)", fontSize: "11px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
                Booked On:
              </span>
              <strong style={{ color: "#e2e8f0" }}>{bookedDateTime}</strong>
            </div>
          )}

          <div
            style={{
              background: "var(--bg-surface)",
              borderRadius: "var(--radius-sm)",
              padding: "10px 14px",
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: "12px",
              border: "1px solid var(--border-subtle)"
            }}
          >
            <div>
              <span style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>SEAT NUMBER(S): </span>
              <strong style={{ fontFamily: "var(--font-mono)", color: "var(--green-accent)", fontSize: "16px", letterSpacing: "1px" }}>
                {booking.seats?.sort().join(", ") || "—"}
              </strong>
            </div>
            <div>
              <span style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase" }}>PAID: </span>
              <strong style={{ fontFamily: "var(--font-mono)", color: "#fff", fontSize: "16px" }}>
                {money(booking.totalAmount)}
              </strong>
            </div>
          </div>
        </div>

        {/* Digital QR Code Box */}
        <div
          style={{
            background: "#0f172a",
            border: "1px solid var(--border-subtle)",
            borderRadius: "var(--radius-md)",
            padding: "10px",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            width: "120px",
            flexShrink: 0,
            textAlign: "center"
          }}
        >
          {qrLoaded ? (
            <img
              src={qrUrl}
              alt={`QR Code for booking ${bookingCode}`}
              onError={() => setQrLoaded(false)}
              style={{
                width: "90px",
                height: "90px",
                borderRadius: "4px",
                imageRendering: "pixelated"
              }}
            />
          ) : (
            <div
              style={{
                width: "90px",
                height: "90px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                color: "var(--text-dim)"
              }}
            >
              <QrCode size={48} />
            </div>
          )}
          <span style={{ fontSize: "9px", color: "var(--text-dim)", marginTop: "6px", textTransform: "uppercase", letterSpacing: "0.5px" }}>
            Entrance QR
          </span>
        </div>
      </div>

      {/* Ticket Tear-off Stub */}
      <div className="ticket-stub">
        <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
          <div
            style={{
              fontFamily: "var(--font-mono)",
              letterSpacing: "4px",
              fontSize: "16px",
              color: "var(--text-dim)",
              fontWeight: "900",
              userSelect: "none"
            }}
          >
            ||| | |||| | ||| || ||| |
          </div>
          <div style={{ fontSize: "12px", color: "var(--text-dim)" }}>
            Scan ticket at theatre entrance for verified entry
          </div>
        </div>

        <div style={{ display: "flex", gap: "10px" }}>
          <button className="btn btn-secondary btn-sm" onClick={handlePrint}>
            <Printer size={14} /> Print Pass
          </button>

          {!isCancelled && !isCompleted && onCancel && (
            <button
              className="btn btn-outline btn-sm"
              style={{ color: "#f87171", borderColor: "#7f1d1d" }}
              onClick={() => onCancel(booking)}
              title="Cancel booking and release seats with full refund"
            >
              Cancel & Refund
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
