import { Navigate, useLocation } from "react-router-dom";
import { useAuth, getDefaultRouteForRole } from "../AuthContext";

/**
 * Reusable RoleBasedRoute / ProtectedRoute component.
 * - Waits for JWT verification (loading) before deciding any redirect.
 * - Unauthenticated users are redirected to /login with `from` location preserved.
 * - Authenticated users whose role is not in `allowedRoles` (or `roles`) are
 *   redirected cleanly to their own authorized dashboard (avoiding redirect loops).
 */
export function RoleBasedRoute({ children, allowedRoles, roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div
        style={{
          minHeight: "60vh",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          color: "var(--text-muted, #94a3b8)",
          gap: "10px"
        }}
      >
        <div style={{ fontSize: "15px", fontWeight: 600 }}>Verifying session...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to="/login"
        state={{ from: `${location.pathname}${location.search}` }}
        replace
      />
    );
  }

  const permittedRoles = allowedRoles || roles;

  if (permittedRoles && permittedRoles.length > 0 && !permittedRoles.includes(user.role)) {
    const target = getDefaultRouteForRole(user.role);
    // Guard against redirecting to the same path (prevents infinite loops)
    if (location.pathname !== target) {
      return <Navigate to={target} replace />;
    }
  }

  return children;
}

export default RoleBasedRoute;
