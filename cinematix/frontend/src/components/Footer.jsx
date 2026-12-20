import { Film, ShieldCheck, CreditCard, Sparkles } from "lucide-react";
import { Link } from "react-router-dom";

export default function Footer() {
  return (
    <footer
      style={{
        background: "var(--bg-surface)",
        borderTop: "1px solid var(--border-subtle)",
        padding: "48px 24px 28px",
        marginTop: "auto"
      }}
    >
      <div
        style={{
          maxWidth: "1320px",
          margin: "0 auto",
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "36px",
          marginBottom: "40px"
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "14px" }}>
            <div className="nav-brand-icon" style={{ width: "32px", height: "32px" }}>
              <Film size={18} />
            </div>
            <span style={{ fontSize: "20px", fontWeight: "800", color: "#fff" }}>CINEMATIX</span>
          </div>
          <p style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: 1.6, maxWidth: "320px" }}>
            The next-generation multi-vendor movie ticket booking platform. Instant seat selection, live TMDB movie discovery, and transparent commission splits.
          </p>
        </div>

        <div>
          <h4 style={{ fontSize: "14px", color: "#fff", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "16px" }}>
            Quick Links
          </h4>
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "10px", fontSize: "14px", color: "var(--text-muted)" }}>
            <li><Link to="/" style={{ hover: { color: "#fff" } }}>Now Showing</Link></li>
            <li><Link to="/movies">All Movies</Link></li>
            <li><Link to="/theatres">Cinema Locations</Link></li>
            <li><Link to="/tickets">My Bookings</Link></li>
          </ul>
        </div>

        <div>
          <h4 style={{ fontSize: "14px", color: "#fff", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "16px" }}>
            For Partners
          </h4>
          <ul style={{ listStyle: "none", display: "flex", flexDirection: "column", gap: "10px", fontSize: "14px", color: "var(--text-muted)" }}>
            <li><Link to="/register?role=owner">Register as Theatre Owner</Link></li>
            <li><Link to="/login">Theatre Owner Sign In</Link></li>
            <li><Link to="/admin">Administrator Portal</Link></li>
          </ul>
        </div>

        <div>
          <h4 style={{ fontSize: "14px", color: "#fff", fontWeight: "700", textTransform: "uppercase", letterSpacing: "1px", marginBottom: "16px" }}>
            Payment & Trust
          </h4>
          <div style={{ display: "flex", flexDirection: "column", gap: "12px", fontSize: "13px", color: "var(--text-muted)" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <CreditCard size={16} color="var(--blue-accent)" />
              <span>Razorpay Verified Payment Gateway</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <ShieldCheck size={16} color="var(--green-accent)" />
              <span>100% Secure Concurrency-Locked Seats</span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: "8px" }}>
              <Sparkles size={16} color="var(--amber-accent)" />
              <span>Instant Automated Owner Earnings Split</span>
            </div>
          </div>
        </div>
      </div>

      <div
        style={{
          maxWidth: "1320px",
          margin: "0 auto",
          paddingTop: "24px",
          borderTop: "1px solid var(--border-subtle)",
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          fontSize: "13px",
          color: "var(--text-dim)"
        }}
      >
        <div>© 2026 CinemaTix Multi-Vendor Movie Booking System. Built with MERN Stack.</div>
        <div style={{ display: "flex", gap: "20px" }}>
          <span>Privacy Policy</span>
          <span>Terms of Service</span>
          <span>Security</span>
        </div>
      </div>
    </footer>
  );
}
