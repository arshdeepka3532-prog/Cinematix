import { useLocation, Link } from "react-router-dom";
import { CheckCircle2, Clock, ArrowRight } from "lucide-react";

export default function RegisterSuccess() {
  const location = useLocation();
  const requiresApproval = location.state?.requiresApproval;
  const name = location.state?.name || "Friend";

  return (
    <div className="main-content" style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "70vh" }}>
      {/* 1.4 Signup Success */}
      <div className="auth-wrapper" style={{ textAlign: "center" }}>
        <div
          style={{
            width: "72px",
            height: "72px",
            borderRadius: "50%",
            background: requiresApproval ? "rgba(245, 158, 11, 0.15)" : "rgba(34, 197, 94, 0.15)",
            border: `2px solid ${requiresApproval ? "#f59e0b" : "#22c55e"}`,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            margin: "0 auto 20px",
            color: requiresApproval ? "var(--amber-accent)" : "var(--green-accent)",
            boxShadow: `0 0 24px ${requiresApproval ? "rgba(245, 158, 11, 0.3)" : "rgba(34, 197, 94, 0.3)"}`
          }}
        >
          {requiresApproval ? <Clock size={38} /> : <CheckCircle2 size={38} />}
        </div>

        <h1 style={{ fontSize: "26px", fontWeight: "800", color: "#fff", marginBottom: "8px" }}>
          {requiresApproval ? "Application Submitted!" : "Account Created Successfully!"}
        </h1>

        <p style={{ fontSize: "14px", color: "var(--text-muted)", lineHeight: 1.6, marginBottom: "28px" }}>
          {requiresApproval
            ? `Thank you, ${name}. Your Theatre Owner registration has been submitted to the platform administrator. You will be able to access the Theatre Owner Hub once approved.`
            : `Welcome to CinemaTix, ${name}! Your account has been registered. You can now log in and book movie tickets immediately.`}
        </p>

        <Link to="/login" className="btn btn-primary btn-lg btn-block">
          Go to Sign In <ArrowRight size={16} />
        </Link>
      </div>
    </div>
  );
}
