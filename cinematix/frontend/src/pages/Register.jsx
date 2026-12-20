import { useState, useEffect } from "react";
import { Link, useNavigate, useSearchParams, useLocation } from "react-router-dom";
import { Film, User, Mail, Lock, Phone, Building2, AlertCircle, Sparkles, ArrowRight } from "lucide-react";
import { useAuth, getDefaultRouteForRole } from "../AuthContext";
import { useToast } from "../ToastContext";

export default function Register() {
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const defaultRole = searchParams.get("role") === "owner" ? "owner" : "customer";

  const { user, loading, register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [role, setRole] = useState(defaultRole);
  const [theatreName, setTheatreName] = useState("");
  const [city, setCity] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // If already logged in, redirect to authorized role dashboard
  useEffect(() => {
    if (!loading && user) {
      navigate(getDefaultRouteForRole(user.role), { replace: true });
    }
  }, [user, loading, navigate]);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = name.trim();

    if (!cleanName || !cleanEmail || !password) {
      setError("Please fill in all required fields");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    if (password.length < 6) {
      setError("Password must be at least 6 characters long");
      return;
    }

    setBusy(true);

    try {
      const res = await register({
        name: cleanName,
        email: cleanEmail,
        password,
        role,
        phone: phone.trim(),
        theatreName: role === "owner" ? theatreName.trim() : undefined,
        city: role === "owner" ? city.trim() : undefined
      });

      if (res.requiresApproval) {
        showToast("Theatre Owner registration submitted for Admin approval", "success");
        navigate("/register/success", { state: { requiresApproval: true, name: cleanName } });
      } else {
        // Customer account is logged in immediately!
        showToast(`Welcome to CinemaTix, ${cleanName}! Your account is ready.`, "success");
        const redirectPath = location.state?.from || "/";
        navigate(redirectPath, { replace: true });
      }
    } catch (err) {
      setError(err.message);
      showToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  const isEmailExistsError = error.toLowerCase().includes("already exist");

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", padding: "32px 16px" }}>
      <div className="auth-wrapper" style={{ maxWidth: "480px" }}>
        <div style={{ textAlign: "center", marginBottom: "24px" }}>
          <Link to="/" title="Back to CinemaTix Home" style={{ display: "inline-block" }}>
            <div className="nav-brand-icon" style={{ margin: "0 auto 12px", width: "44px", height: "44px" }}>
              <Film size={22} />
            </div>
          </Link>
          <h1 style={{ fontSize: "26px", fontWeight: "800", color: "#fff", marginBottom: "6px" }}>
            Create Your Account
          </h1>
          <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>
            Join CinemaTix to book tickets or manage your theatre venues.
          </p>
        </div>

        {/* Role Toggle Selector */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: "8px",
            background: "var(--bg-surface)",
            padding: "4px",
            borderRadius: "var(--radius-md)",
            marginBottom: "20px"
          }}
        >
          <button
            type="button"
            className={`btn btn-sm ${role === "customer" ? "btn-primary" : ""}`}
            style={{ borderRadius: "var(--radius-sm)" }}
            onClick={() => setRole("customer")}
          >
            <User size={14} style={{ marginRight: "4px" }} /> Customer
          </button>
          <button
            type="button"
            className={`btn btn-sm ${role === "owner" ? "btn-primary" : ""}`}
            style={{ borderRadius: "var(--radius-sm)" }}
            onClick={() => setRole("owner")}
          >
            <Building2 size={14} style={{ marginRight: "4px" }} /> Theatre Owner
          </button>
        </div>

        {error && (
          <div
            style={{
              background: "rgba(239, 68, 68, 0.12)",
              border: "1px solid rgba(239, 68, 68, 0.3)",
              borderRadius: "var(--radius-md)",
              padding: "12px 14px",
              marginBottom: "20px",
              fontSize: "13px",
              color: "#f87171"
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: "600" }}>
              <AlertCircle size={16} style={{ flexShrink: 0 }} />
              <span>{error}</span>
            </div>

            {isEmailExistsError && (
              <div style={{ marginTop: "8px", paddingTop: "8px", borderTop: "1px solid rgba(239, 68, 68, 0.2)", fontSize: "12px" }}>
                <span>Already have an account? </span>
                <Link
                  to="/login"
                  style={{ color: "#fff", textDecoration: "underline", fontWeight: "700" }}
                >
                  Click here to Sign In
                </Link>
              </div>
            )}
          </div>
        )}

        <form onSubmit={submit}>
          <div className="form-group">
            <label className="form-label">Full Name</label>
            <div style={{ position: "relative" }}>
              <input
                type="text"
                className="form-input"
                placeholder="e.g. Rahul Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                autoComplete="name"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Email Address</label>
            <div style={{ position: "relative" }}>
              <input
                type="email"
                className="form-input"
                placeholder="name@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Phone Number (Optional)</label>
            <div style={{ position: "relative" }}>
              <input
                type="tel"
                className="form-input"
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                autoComplete="tel"
              />
            </div>
          </div>

          {/* Owner-Specific Fields */}
          {role === "owner" && (
            <div
              style={{
                background: "rgba(245, 158, 11, 0.05)",
                border: "1px solid rgba(245, 158, 11, 0.25)",
                borderRadius: "var(--radius-md)",
                padding: "14px",
                marginBottom: "16px"
              }}
            >
              <div style={{ fontSize: "12px", color: "var(--amber-accent)", fontWeight: "700", marginBottom: "10px" }}>
                Theatre Owner Details (Requires Admin Approval)
              </div>

              <div className="form-group" style={{ marginBottom: "10px" }}>
                <label className="form-label">Primary Theatre Name</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. PVR Grand Multiplex"
                  value={theatreName}
                  onChange={(e) => setTheatreName(e.target.value)}
                  required={role === "owner"}
                />
              </div>

              <div className="form-group" style={{ margin: 0 }}>
                <label className="form-label">City</label>
                <input
                  type="text"
                  className="form-input"
                  placeholder="e.g. Chandigarh, Mumbai"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  required={role === "owner"}
                />
              </div>
            </div>
          )}

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "12px" }}>
            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Min 6 chars"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>

            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input
                type="password"
                className="form-input"
                placeholder="Repeat password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                autoComplete="new-password"
              />
            </div>
          </div>

          <button className="btn btn-primary btn-block btn-lg" style={{ marginTop: "12px" }} disabled={busy}>
            {busy ? "Creating Account..." : "Create Account"}
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: "22px", fontSize: "14px", color: "var(--text-muted)" }}>
          Already have an account?{" "}
          <Link to="/login" style={{ color: "var(--red-primary)", fontWeight: "700" }}>
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
