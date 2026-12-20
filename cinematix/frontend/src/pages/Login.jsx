import { useState, useEffect } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Film, AlertCircle } from "lucide-react";
import { useAuth, getDefaultRouteForRole } from "../AuthContext";
import { useToast } from "../ToastContext";

const resolvePostLoginRoute = (user, from) => {
  if (!user) return "/";
  if (user.role === "admin") {
    return from && from.startsWith("/admin") ? from : "/admin";
  }
  if (user.role === "owner") {
    return from && from.startsWith("/owner") ? from : "/owner";
  }
  if (
    from &&
    !from.startsWith("/admin") &&
    !from.startsWith("/owner") &&
    from !== "/login" &&
    from !== "/register"
  ) {
    return from;
  }
  return getDefaultRouteForRole(user.role);
};

export default function Login() {
  const { user, loading, login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [rememberMe, setRememberMe] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Ensure sign-in fields are always empty when opening the sign-in page
  useEffect(() => {
    setEmail("");
    setPassword("");
  }, [location.key]);

  // Redirect authenticated users cleanly to their authorized dashboard
  useEffect(() => {
    if (!loading && user) {
      const target = resolvePostLoginRoute(user, location.state?.from);
      navigate(target, { replace: true });
    }
  }, [user, loading, navigate, location.state]);

  const submit = async (e) => {
    e.preventDefault();
    if (busy) return;
    setError("");

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError("Please enter both email and password");
      return;
    }

    setBusy(true);

    try {
      const loggedUser = await login(cleanEmail, password);
      showToast(`Welcome back, ${loggedUser.name}!`, "success");
    } catch (err) {
      setError(err.message);
      showToast(err.message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", minHeight: "100vh", padding: "32px 16px" }}>
      <div className="auth-wrapper">
        <div style={{ textAlign: "center", marginBottom: "28px" }}>
          <Link to="/" title="Back to CinemaTix Home" style={{ display: "inline-block" }}>
            <div className="nav-brand-icon" style={{ margin: "0 auto 14px", width: "46px", height: "46px" }}>
              <Film size={24} />
            </div>
          </Link>
          <h1 style={{ fontSize: "26px", fontWeight: "800", color: "var(--text-main)", marginBottom: "6px" }}>
            Welcome Back!
          </h1>
          <p style={{ fontSize: "14px", color: "var(--text-muted)" }}>
            Sign in to book tickets, view boarding passes, or manage theatres.
          </p>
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
              color: "#f87171",
              display: "flex",
              alignItems: "center",
              gap: "8px"
            }}
          >
            <AlertCircle size={16} style={{ flexShrink: 0 }} />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={submit} autoComplete="off">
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
                autoComplete="off"
              />
            </div>
          </div>

          <div className="form-group">
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "6px" }}>
              <label className="form-label" style={{ margin: 0 }}>Password</label>
              <span
                style={{ fontSize: "12px", color: "var(--red-primary)", cursor: "pointer" }}
                onClick={() => showToast("Please contact CinemaTix support or update your password from Profile Settings.", "info")}
              >
                Forgot password?
              </span>
            </div>
            <input
              type="password"
              className="form-input"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              autoComplete="new-password"
            />
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "8px", marginBottom: "22px" }}>
            <input
              type="checkbox"
              id="remember"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              style={{ accentColor: "var(--red-primary)" }}
            />
            <label htmlFor="remember" style={{ fontSize: "13px", color: "var(--text-muted)", cursor: "pointer" }}>
              Remember me on this device
            </label>
          </div>

          <button className="btn btn-primary btn-block btn-lg" disabled={busy}>
            {busy ? "Signing In..." : "Sign In"}
          </button>
        </form>

        <div style={{ textAlign: "center", marginTop: "22px", fontSize: "14px", color: "var(--text-muted)" }}>
          Don't have an account?{" "}
          <Link to="/register" style={{ color: "var(--red-primary)", fontWeight: "700" }}>
            Create Account
          </Link>
        </div>
      </div>
    </div>
  );
}
