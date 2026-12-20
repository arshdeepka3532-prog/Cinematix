import { useEffect, useState, useCallback } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  Building2,
  Film,
  Ticket,
  DollarSign,
  CreditCard,
  UserCheck,
  UserX,
  Search,
  RefreshCw,
  Trash2,
  Edit,
  CheckCircle2,
  XCircle,
  Plus,
  TrendingUp,
  AlertCircle,
  X,
  Save,
  User,
  Lock,
  LogOut,
  ChevronRight,
  Activity,
  BarChart2,
  ArrowUpRight,
  Shield,
  Star,
  MessageSquare,
  Clock
} from "lucide-react";
import { api, money } from "../api";
import { useToast } from "../ToastContext";
import { useAuth } from "../AuthContext";
import ProfileView from "../components/ProfileView";

// ─── helpers ─────────────────────────────────────────────────────────────────
const fmtDate = (d) =>
  d
    ? new Date(d).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric"
      })
    : "—";

const fmtDateTime = (d) =>
  d
    ? new Date(d).toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit"
      })
    : "—";

const StatusBadge = ({ status }) => {
  const map = {
    confirmed:      { cls: "badge-success", label: "Confirmed" },
    cancelled:      { cls: "badge-error",   label: "Cancelled" },
    payment_failed: { cls: "badge-error",   label: "Failed" },
    pending:        { cls: "badge-warning", label: "Pending" },
    paid:           { cls: "badge-success", label: "Paid" },
    refunded:       { cls: "badge-warning", label: "Refunded" },
    active:         { cls: "badge-success", label: "Active" },
    inactive:       { cls: "badge-error",   label: "Inactive" },
    approved:       { cls: "badge-success", label: "Approved" },
    rejected:       { cls: "badge-error",   label: "Rejected" },
    completed:      { cls: "badge-success", label: "Completed" },
    now_showing:    { cls: "badge-success", label: "Now Showing" },
    upcoming:       { cls: "badge-warning", label: "Upcoming" },
  };
  const v = map[status] || { cls: "badge-neutral", label: status || "—" };
  return <span className={`role-tag ${v.cls}`}>{v.label}</span>;
};

const RoleBadge = ({ role }) => (
  <span className={`role-tag ${role}`}>{role}</span>
);

// ─── NAV items ────────────────────────────────────────────────────────────────
const NAV = [
  { id: "overview",     path: "/admin",             label: "Overview",             icon: LayoutDashboard },
  { id: "users",        path: "/admin/users",       label: "User Management",      icon: Users },
  { id: "approvals",    path: "/admin/approvals",   label: "Approvals",            icon: UserCheck },
  { id: "theatres",     path: "/admin/theatres",    label: "Theatres",             icon: Building2 },
  { id: "movies",       path: "/admin/movies",      label: "Movies",               icon: Film },
  { id: "bookings",     path: "/admin/bookings",    label: "Bookings",             icon: Ticket },
  { id: "feedback",     path: "/admin/feedback",    label: "Customer Feedback",    icon: Star },
  { id: "revenue",      path: "/admin/revenue",     label: "Revenue & Commission", icon: TrendingUp },
  { id: "settlements",  path: "/admin/settlements", label: "Settlements",          icon: CreditCard },
  { id: "profile",      path: "/admin/profile",     label: "My Profile",           icon: User },
];

// ─── Main Component ───────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const { showToast } = useToast();
  const { user: authUser, logout } = useAuth();
  const routerNavigate = useNavigate();
  const location = useLocation();
  const [pendingTotal, setPendingTotal] = useState(0);

  // Synchronize active section directly with URL pathname (handles refresh & back/forward)
  const normalizedPath = location.pathname.replace(/\/+$/, "") || "/admin";
  const matchedNav = NAV.find((n) => n.path === normalizedPath);
  const section = matchedNav ? matchedNav.id : "overview";

  const loadPendingBadge = useCallback(async () => {
    try {
      const [uRes, tRes] = await Promise.all([
        api("/auth/users?role=owner"),
        api("/theatres/all")
      ]);
      const pendingOwners = (uRes.users || []).filter((o) => o.approvalStatus === "pending").length;
      const pendingTheatres = (tRes.theatres || []).filter((t) => t.approvalStatus === "pending").length;
      setPendingTotal(pendingOwners + pendingTheatres);
    } catch {
      // ignore badge fetch errors
    }
  }, []);

  useEffect(() => {
    loadPendingBadge();
  }, [loadPendingBadge, section]);

  const navigate = (id) => {
    const navItem = NAV.find((n) => n.id === id);
    if (navItem?.path) {
      routerNavigate(navItem.path);
    }
  };

  const handleLogout = () => {
    logout();
    routerNavigate("/login", { replace: true, state: null });
  };

  return (
    <div className="panel-shell">
      {/* ── Top Navbar ── */}
      <header className="panel-topbar">
        <div className="panel-topbar-header">
          <div className="panel-brand-group">
            <div className="panel-brand-icon">🎬</div>
            <div>
              <div className="panel-brand-title">CinemaTix Admin Hub</div>
              <div style={{ fontSize: "11px", color: "var(--text-muted, #94a3b8)" }}>
                Single Fixed Administrator Control Panel
              </div>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
              <div
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: "50%",
                  background: "var(--red-primary, #e50914)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  fontSize: "0.9rem"
                }}
              >
                {authUser?.name?.[0]?.toUpperCase() || "A"}
              </div>
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "#fff" }}>
                  {authUser?.name || "Cinematix Admin"}
                </div>
                <span className="role-tag admin" style={{ fontSize: "0.65rem" }}>
                  <Shield size={10} style={{ marginRight: 2 }} />
                  Fixed Admin{authUser?.email ? ` (${authUser.email})` : ""}
                </span>
              </div>
            </div>

            <button
              className="btn btn-sm btn-secondary"
              style={{ color: "#f87171", borderColor: "rgba(248, 113, 113, 0.3)", display: "flex", alignItems: "center", gap: "6px" }}
              onClick={handleLogout}
            >
              <LogOut size={14} />
              <span>Logout</span>
            </button>
          </div>
        </div>

        {/* Horizontal Navigation Tabs */}
        <nav className="panel-topbar-nav">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              className={`panel-nav-tab ${section === id ? "active" : ""}`}
              onClick={() => navigate(id)}
            >
              <Icon size={16} />
              <span>{label}</span>
              {id === "approvals" && pendingTotal > 0 && (
                <span
                  style={{
                    fontSize: "10px",
                    background: "var(--red-primary, #e50914)",
                    color: "#fff",
                    padding: "1px 6px",
                    borderRadius: "10px",
                    fontWeight: 800
                  }}
                >
                  {pendingTotal}
                </span>
              )}
            </button>
          ))}
        </nav>
      </header>

      {/* ── Main area ── */}
      <main className="panel-main">
        <div className="admin-content" style={{ padding: 0 }}>
          {section === "overview"    && <SectionOverview    showToast={showToast} onNavigate={navigate} onRefreshBadge={loadPendingBadge} />}
          {section === "users"       && <SectionUsers       showToast={showToast} />}
          {section === "approvals"   && <SectionApprovals   showToast={showToast} onRefreshBadge={loadPendingBadge} />}
          {section === "theatres"    && <SectionTheatres    showToast={showToast} onRefreshBadge={loadPendingBadge} />}
          {section === "movies"      && <SectionMovies      showToast={showToast} />}
          {section === "bookings"    && <SectionBookings    showToast={showToast} />}
          {section === "revenue"     && <SectionRevenue     showToast={showToast} />}
          {section === "settlements" && <SectionSettlements showToast={showToast} />}
          {section === "feedback"    && <SectionFeedback    showToast={showToast} />}
          {section === "profile"     && <SectionProfile     onNavigate={navigate} onLogout={handleLogout} />}
        </div>
      </main>
    </div>
  );
}

// ─── Stat Card ─────────────────────────────────────────────────────────────────
function StatCard({ label, value, icon: Icon, color, sub }) {
  const colorMap = {
    blue:   "#3b82f6",
    purple: "#8b5cf6",
    orange: "#f97316",
    yellow: "#eab308",
    green:  "#22c55e",
    red:    "var(--red-primary)",
    cyan:   "#06b6d4",
  };
  const c = colorMap[color] || colorMap.blue;
  return (
    <div className="admin-stat-card">
      <div className="admin-stat-icon" style={{ background: `${c}22`, color: c }}>
        <Icon size={22} />
      </div>
      <div className="admin-stat-body">
        <div className="admin-stat-val">{value ?? "—"}</div>
        <div className="admin-stat-label">{label}</div>
        {sub && <div className="admin-stat-sub">{sub}</div>}
      </div>
    </div>
  );
}

// ─── Loading ─────────────────────────────────────────────────────────────────
const Loading = () => (
  <div className="admin-loading">
    <RefreshCw size={28} className="spin" />
    <span>Loading…</span>
  </div>
);

// ═══════════════════════════════════════════════════════════════════
// SECTION 1 — OVERVIEW
// ═══════════════════════════════════════════════════════════════════
function SectionOverview({ showToast, onNavigate, onRefreshBadge }) {
  const [loading, setLoading] = useState(true);
  const [stats, setStats] = useState(null);
  const [recentBookings, setRecentBookings] = useState([]);
  const [pendingOwners, setPendingOwners] = useState([]);
  const [pendingTheatres, setPendingTheatres] = useState([]);
  const [acting, setActing] = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [earnRes, usersRes, theatresRes, moviesRes, bookingsRes] =
        await Promise.all([
          api("/bookings/admin/earnings"),
          api("/auth/users"),
          api("/theatres/all"),
          api("/movies"),
          api("/bookings")
        ]);

      const allUsers  = usersRes.users || [];
      const customers = allUsers.filter((u) => u.role === "customer");
      const owners    = allUsers.filter((u) => u.role === "owner");
      const pOwners   = owners.filter((o) => o.approvalStatus === "pending");

      const allTheatres = theatresRes.theatres || [];
      const pTheatres   = allTheatres.filter((t) => t.approvalStatus === "pending");

      const allBookings = bookingsRes.bookings || [];

      setStats({
        customers:  customers.length,
        owners:     owners.length,
        theatres:   allTheatres.length,
        movies:     (moviesRes.movies || []).length,
        bookings:   allBookings.length,
        revenue:    earnRes.platformEarned || earnRes.earnings?.platformRevenue || 0,
        pending:    pOwners.length + pTheatres.length,
        grossSales: earnRes.grossSales || 0,
      });

      setPendingOwners(pOwners.slice(0, 5));
      setPendingTheatres(pTheatres.slice(0, 5));
      setRecentBookings(allBookings.slice(0, 8));
      onRefreshBadge?.();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast, onRefreshBadge]);

  const approveOwner = async (id, status) => {
    setActing(id + status);
    try {
      await api(`/auth/owners/${id}/approve`, { method: "PUT", body: { status } });
      showToast(`Owner ${status}`, "success");
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActing(null);
    }
  };

  const approveTheatre = async (id, status) => {
    setActing(id + status);
    try {
      await api(`/theatres/${id}/approve`, { method: "PUT", body: { status } });
      showToast(`Theatre ${status}`, "success");
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActing(null);
    }
  };

  useEffect(() => { load(); }, [load]);

  if (loading) return <Loading />;

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>Dashboard Overview</h2>
          <p className="admin-section-sub">Platform performance at a glance</p>
        </div>
        <button className="btn btn-sm btn-secondary" onClick={load}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Stats grid */}
      <div className="admin-stats-grid">
        <StatCard label="Total Customers"  value={stats.customers}      icon={Users}        color="blue"   />
        <StatCard label="Theatre Owners"   value={stats.owners}         icon={Building2}    color="purple" />
        <StatCard label="Theatres"         value={stats.theatres}       icon={Building2}    color="orange" />
        <StatCard label="Movies"           value={stats.movies}         icon={Film}         color="yellow" />
        <StatCard label="Total Bookings"   value={stats.bookings}       icon={Ticket}       color="green"  />
        <StatCard label="Gross Sales"      value={money(stats.grossSales)} icon={DollarSign} color="cyan" />
        <StatCard label="Platform Revenue" value={money(stats.revenue)} icon={TrendingUp}   color="red"    />
        <StatCard
          label="Pending Approvals"
          value={stats.pending}
          icon={AlertCircle}
          color={stats.pending > 0 ? "orange" : "green"}
        />
      </div>

      {/* Pending approvals banner */}
      {pendingOwners.length > 0 && (
        <div className="admin-alert-card">
          <div className="admin-alert-header">
            <AlertCircle size={18} />
            <strong>{pendingOwners.length} theatre owner registration(s) awaiting your approval</strong>
            <button className="btn btn-sm btn-secondary" style={{ marginLeft: "auto" }} onClick={() => onNavigate("approvals")}>
              View All <ChevronRight size={13} />
            </button>
          </div>
          <div className="pending-quick-list">
            {pendingOwners.map((o) => (
              <div key={o._id} className="pending-quick-row">
                <div className="pending-quick-info">
                  <div className="sidebar-avatar" style={{ width: 32, height: 32, fontSize: "0.85rem" }}>
                    {o.name[0]?.toUpperCase()}
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{o.name}</div>
                    <div style={{ fontSize: "0.75rem", opacity: 0.6 }}>{o.email} · {o.theatreName || "No theatre name"}</div>
                  </div>
                </div>
                <div className="btn-row">
                  <button
                    className="btn btn-sm btn-success"
                    disabled={!!acting}
                    onClick={() => approveOwner(o._id, "approved")}
                  >
                    <CheckCircle2 size={13} /> Approve
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    disabled={!!acting}
                    onClick={() => approveOwner(o._id, "rejected")}
                  >
                    <XCircle size={13} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Pending theatre approvals banner */}
      {pendingTheatres.length > 0 && (
        <div className="admin-alert-card" style={{ borderColor: "rgba(245, 158, 11, 0.4)", background: "rgba(245, 158, 11, 0.08)" }}>
          <div className="admin-alert-header">
            <Building2 size={18} style={{ color: "#f59e0b" }} />
            <strong>{pendingTheatres.length} new theatre(s) pending your approval</strong>
            <button className="btn btn-sm btn-secondary" style={{ marginLeft: "auto" }} onClick={() => onNavigate("approvals")}>
              View All <ChevronRight size={13} />
            </button>
          </div>
          <div className="pending-quick-list">
            {pendingTheatres.map((t) => (
              <div key={t._id} className="pending-quick-row">
                <div className="pending-quick-info">
                  <div className="sidebar-avatar" style={{ width: 32, height: 32, fontSize: "0.85rem", background: "rgba(245,158,11,0.2)", color: "#fbbf24" }}>
                    <Building2 size={15} />
                  </div>
                  <div>
                    <div style={{ fontWeight: 600, fontSize: "0.88rem" }}>{t.name}</div>
                    <div style={{ fontSize: "0.75rem", opacity: 0.65 }}>
                      {t.location}, {t.city} · Owner: {t.owner?.name || "Owner"} ({t.owner?.email || "—"})
                    </div>
                  </div>
                </div>
                <div className="btn-row">
                  <button
                    className="btn btn-sm btn-success"
                    disabled={!!acting}
                    onClick={() => approveTheatre(t._id, "approved")}
                  >
                    <CheckCircle2 size={13} /> Approve
                  </button>
                  <button
                    className="btn btn-sm btn-danger"
                    disabled={!!acting}
                    onClick={() => approveTheatre(t._id, "rejected")}
                  >
                    <XCircle size={13} /> Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Quick action cards */}
      <div className="admin-quick-actions">
        {[
          { label: "Manage Users",     icon: Users,     id: "users",       color: "#3b82f6" },
          { label: "Approvals",        icon: UserCheck, id: "approvals",   color: "#8b5cf6" },
          { label: "Customer Feedback", icon: Star,     id: "feedback",    color: "#eab308" },
          { label: "View Settlements", icon: CreditCard, id: "settlements", color: "#22c55e" },
        ].map(({ label, icon: Icon, id, color }) => (
          <button
            key={id}
            className="admin-quick-btn"
            onClick={() => onNavigate(id)}
            style={{ "--qa-color": color }}
          >
            <Icon size={20} />
            <span>{label}</span>
            <ArrowUpRight size={14} style={{ opacity: 0.5 }} />
          </button>
        ))}
      </div>

      {/* Recent Bookings */}
      <div className="admin-card">
        <div className="admin-card-header">
          <h3 className="admin-card-title">
            <Activity size={16} /> Recent Bookings
          </h3>
          <button className="btn btn-sm btn-secondary" onClick={() => onNavigate("bookings")}>
            View All <ChevronRight size={13} />
          </button>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Booking ID</th>
                <th>Customer</th>
                <th>Movie</th>
                <th>Theatre</th>
                <th>Seats</th>
                <th>Amount</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.length === 0 && (
                <tr><td colSpan={8} className="td-empty">No bookings yet</td></tr>
              )}
              {recentBookings.map((b) => (
                <tr key={b._id}>
                  <td className="td-mono">{b.bookingId || b._id.slice(-6).toUpperCase()}</td>
                  <td>{b.user?.name || "—"}</td>
                  <td style={{ maxWidth: 140 }}>{b.show?.movie?.title || "—"}</td>
                  <td>{b.theatre?.name || b.show?.theatre?.name || "—"}</td>
                  <td style={{ fontSize: "0.78rem" }}>{b.seats?.join(", ") || "—"}</td>
                  <td>{money(b.totalAmount)}</td>
                  <td><StatusBadge status={b.bookingStatus} /></td>
                  <td style={{ fontSize: "0.78rem" }}>{fmtDate(b.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SECTION 2 — USER MANAGEMENT
// ═══════════════════════════════════════════════════════════════════
function SectionUsers({ showToast }) {
  const [loading, setLoading]       = useState(true);
  const [users, setUsers]           = useState([]);
  const [search, setSearch]         = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [toggling, setToggling]     = useState(null);
  const [deleting, setDeleting]     = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search)       params.set("search",   search);
      if (roleFilter)   params.set("role",     roleFilter);
      if (statusFilter) params.set("isActive", statusFilter);
      const res = await api(`/auth/users?${params}`);
      setUsers(res.users || []);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setLoading(false);
    }
  }, [search, roleFilter, statusFilter, showToast]);

  useEffect(() => { load(); }, [load]);

  const toggleStatus = async (id, currentActive) => {
    setToggling(id);
    try {
      const res = await api(`/auth/users/${id}/status`, {
        method: "PUT",
        body: { isActive: !currentActive }
      });
      showToast(res.message || "Status updated", "success");
      setUsers((prev) =>
        prev.map((u) => (u._id === id ? { ...u, isActive: !currentActive } : u))
      );
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setToggling(null);
    }
  };

  const deleteUser = async (u) => {
    if (!window.confirm(`Delete ${u.role} "${u.name}" (${u.email})? This action cannot be undone.`)) {
      return;
    }
    setDeleting(u._id);
    try {
      const res = await api(`/auth/users/${u._id}`, { method: "DELETE" });
      showToast(res.message || "User deleted", "success");
      setUsers((prev) => prev.filter((item) => item._id !== u._id));
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setDeleting(null);
    }
  };

  const customerCount = users.filter(u => u.role === "customer").length;
  const ownerCount    = users.filter(u => u.role === "owner").length;
  const activeCount   = users.filter(u => u.isActive !== false).length;

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>User Management</h2>
          <p className="admin-section-sub">
            {users.length} users total · {customerCount} customers · {ownerCount} owners · {activeCount} active
          </p>
        </div>
        <button className="btn btn-sm btn-secondary" onClick={load}>
          <RefreshCw size={14} />
        </button>
      </div>

      {/* Filters */}
      <div className="admin-filters">
        <div className="admin-search-wrap">
          <Search size={15} />
          <input
            className="form-input"
            placeholder="Search name, email, phone…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="form-input" value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
          <option value="">All Roles</option>
          <option value="customer">Customer</option>
          <option value="owner">Theatre Owner</option>
          <option value="admin">Admin</option>
        </select>
        <select className="form-input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Status</option>
          <option value="true">Active</option>
          <option value="false">Inactive</option>
        </select>
      </div>

      <div className="admin-card">
        {loading ? <Loading /> : (
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Approval</th>
                  <th>Joined</th>
                  <th>Activity</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 && (
                  <tr><td colSpan={9} className="td-empty">No users found</td></tr>
                )}
                {users.map((u) => (
                  <tr key={u._id}>
                    <td style={{ fontWeight: 600 }}>{u.name}</td>
                    <td style={{ fontSize: "0.82rem", opacity: 0.8 }}>{u.email}</td>
                    <td><RoleBadge role={u.role} /></td>
                    <td style={{ fontSize: "0.82rem" }}>{u.phone || "—"}</td>
                    <td>
                      <span className={`role-tag ${u.isActive !== false ? "badge-success" : "badge-error"}`}>
                        {u.isActive !== false ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      {u.role === "owner"
                        ? <StatusBadge status={u.approvalStatus} />
                        : <span style={{ opacity: 0.4, fontSize: "0.8rem" }}>N/A</span>}
                    </td>
                    <td style={{ fontSize: "0.78rem" }}>{fmtDate(u.createdAt)}</td>
                    <td style={{ fontSize: "0.8rem", opacity: 0.7 }}>
                      {u.role === "customer" && `${u.bookingCount ?? 0} bookings`}
                      {u.role === "owner"    && `${u.theatreCount ?? 0} theatres`}
                    </td>
                    <td>
                      {u.role === "admin" ? (
                        <span style={{ fontSize: "0.74rem", color: "#fbbf24", fontWeight: 600 }}>
                          Fixed Admin (Protected)
                        </span>
                      ) : (
                        <div className="btn-row">
                          <button
                            className={`btn btn-sm ${u.isActive !== false ? "btn-danger" : "btn-success"}`}
                            disabled={toggling === u._id || deleting === u._id}
                            onClick={() => toggleStatus(u._id, u.isActive !== false)}
                          >
                            {toggling === u._id ? (
                              <RefreshCw size={12} className="spin" />
                            ) : u.isActive !== false ? (
                              <><UserX size={12} /> Deactivate</>
                            ) : (
                              <><UserCheck size={12} /> Activate</>
                            )}
                          </button>
                          <button
                            className="btn btn-sm btn-secondary"
                            style={{ color: "#f87171", borderColor: "rgba(248, 113, 113, 0.3)" }}
                            disabled={deleting === u._id || toggling === u._id}
                            onClick={() => deleteUser(u)}
                            title="Delete user"
                          >
                            {deleting === u._id ? <RefreshCw size={12} className="spin" /> : <Trash2 size={12} />}
                          </button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SECTION 3 — THEATRE & OWNER APPROVALS
// ═══════════════════════════════════════════════════════════════════
function SectionApprovals({ showToast, onRefreshBadge }) {
  const [loading,         setLoading]         = useState(true);
  const [approvalType,    setApprovalType]    = useState("theatres"); // "theatres" | "owners"
  const [theatres,        setTheatres]        = useState([]);
  const [owners,          setOwners]          = useState([]);
  const [acting,          setActing]          = useState(null);
  const [showCreateForm,  setShowCreateForm]  = useState(false);
  const [creating,        setCreating]        = useState(false);
  const [form, setForm] = useState({
    name: "", email: "", password: "", phone: "",
    theatreName: "", city: "Chandigarh"
  });
  const [tab, setTab] = useState("pending");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [uRes, tRes] = await Promise.all([
        api("/auth/users?role=owner"),
        api("/theatres/all")
      ]);
      setOwners(uRes.users || []);
      setTheatres(tRes.theatres || []);
      onRefreshBadge?.();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast, onRefreshBadge]);

  useEffect(() => { load(); }, [load]);

  const handleOwnerDecision = async (id, status) => {
    setActing(id + status);
    try {
      await api(`/auth/owners/${id}/approve`, { method: "PUT", body: { status } });
      showToast(`Owner ${status} successfully`, "success");
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActing(null);
    }
  };

  const handleTheatreDecision = async (id, status) => {
    setActing(id + status);
    try {
      await api(`/theatres/${id}/approve`, { method: "PUT", body: { status } });
      showToast(`Theatre ${status} successfully`, "success");
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setActing(null);
    }
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    setCreating(true);
    try {
      await api("/auth/owners", { method: "POST", body: form });
      showToast("Owner account created & approved", "success");
      setForm({ name: "", email: "", password: "", phone: "", theatreName: "", city: "Chandigarh" });
      setShowCreateForm(false);
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setCreating(false);
    }
  };

  if (loading) return <Loading />;

  const pendingTheatres  = theatres.filter((t) => t.approvalStatus === "pending");
  const approvedTheatres = theatres.filter((t) => t.approvalStatus === "approved");
  const rejectedTheatres = theatres.filter((t) => t.approvalStatus === "rejected");

  const pendingOwners    = owners.filter((o) => o.approvalStatus === "pending");
  const approvedOwners   = owners.filter((o) => o.approvalStatus === "approved");
  const rejectedOwners   = owners.filter((o) => o.approvalStatus === "rejected");

  const TheatreTable = ({ list, showActions }) => (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Theatre Name</th><th>Location</th><th>City / District</th><th>Owner</th>
            <th>Screens</th><th>Submitted</th>
            {showActions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {list.length === 0 && (
            <tr><td colSpan={showActions ? 7 : 6} className="td-empty">
              {showActions ? "No pending theatre requests 🎉" : "None"}
            </td></tr>
          )}
          {list.map((t) => (
            <tr key={t._id}>
              <td style={{ fontWeight: 600 }}>{t.name}</td>
              <td style={{ fontSize: "0.82rem" }}>{t.location}</td>
              <td style={{ fontSize: "0.82rem" }}>
                {t.city}{t.district ? `, ${t.district}` : ""}{t.state ? ` (${t.state})` : ""}
              </td>
              <td>
                <div style={{ fontWeight: 600, fontSize: "0.84rem" }}>{t.owner?.name || "Platform"}</div>
                <div style={{ fontSize: "0.74rem", opacity: 0.6 }}>{t.owner?.email || "—"}</div>
              </td>
              <td>{t.screens?.length || 0}</td>
              <td style={{ fontSize: "0.78rem" }}>{fmtDate(t.createdAt)}</td>
              {showActions && (
                <td>
                  <div className="btn-row">
                    <button
                      className="btn btn-sm btn-success"
                      disabled={!!acting}
                      onClick={() => handleTheatreDecision(t._id, "approved")}
                    >
                      <CheckCircle2 size={13} /> Approve
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      disabled={!!acting}
                      onClick={() => handleTheatreDecision(t._id, "rejected")}
                    >
                      <XCircle size={13} /> Reject
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const OwnerTable = ({ list, showActions }) => (
    <div className="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>Name</th><th>Email</th><th>Phone</th><th>Theatre</th>
            <th>City</th><th>Approval Type</th><th>Registered</th>
            {showActions && <th>Actions</th>}
          </tr>
        </thead>
        <tbody>
          {list.length === 0 && (
            <tr><td colSpan={showActions ? 8 : 7} className="td-empty">
              {showActions ? "No pending owner requests 🎉" : "None"}
            </td></tr>
          )}
          {list.map((o) => (
            <tr key={o._id}>
              <td style={{ fontWeight: 600 }}>{o.name}</td>
              <td style={{ fontSize: "0.82rem" }}>{o.email}</td>
              <td>{o.phone || "—"}</td>
              <td>{o.theatreName || "—"}</td>
              <td>{o.city || "—"}</td>
              <td>
                {o.approvalStatus === "approved" ? (
                  o.isPreApproved ? (
                    <span className="role-tag" style={{ background: "rgba(245, 158, 11, 0.15)", color: "#fbbf24", border: "1px solid rgba(245, 158, 11, 0.35)", fontSize: "0.7rem" }}>
                      Pre-Approved
                    </span>
                  ) : (
                    <span className="role-tag badge-success" style={{ fontSize: "0.7rem" }}>
                      Admin Approved
                    </span>
                  )
                ) : (
                  <StatusBadge status={o.approvalStatus} />
                )}
              </td>
              <td style={{ fontSize: "0.78rem" }}>{fmtDate(o.createdAt)}</td>
              {showActions && (
                <td>
                  <div className="btn-row">
                    <button
                      className="btn btn-sm btn-success"
                      disabled={!!acting}
                      onClick={() => handleOwnerDecision(o._id, "approved")}
                    >
                      <CheckCircle2 size={13} /> Approve
                    </button>
                    <button
                      className="btn btn-sm btn-danger"
                      disabled={!!acting}
                      onClick={() => handleOwnerDecision(o._id, "rejected")}
                    >
                      <XCircle size={13} /> Reject
                    </button>
                  </div>
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );

  const activePendingCount  = approvalType === "theatres" ? pendingTheatres.length  : pendingOwners.length;
  const activeApprovedCount = approvalType === "theatres" ? approvedTheatres.length : approvedOwners.length;
  const activeRejectedCount = approvalType === "theatres" ? rejectedTheatres.length : rejectedOwners.length;

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>Approvals Center</h2>
          <p className="admin-section-sub">
            {pendingTheatres.length} pending theatres · {pendingOwners.length} pending owner accounts
          </p>
        </div>
        <div className="btn-row">
          <button
            className={`btn btn-sm ${approvalType === "theatres" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => { setApprovalType("theatres"); setTab("pending"); }}
          >
            <Building2 size={14} /> Theatre Requests ({pendingTheatres.length})
          </button>
          <button
            className={`btn btn-sm ${approvalType === "owners" ? "btn-primary" : "btn-secondary"}`}
            onClick={() => { setApprovalType("owners"); setTab("pending"); }}
          >
            <UserCheck size={14} /> Owner Accounts ({pendingOwners.length})
          </button>
          <button className="btn btn-sm btn-secondary" onClick={() => setShowCreateForm(!showCreateForm)}>
            <Plus size={14} /> {showCreateForm ? "Cancel" : "Create Owner"}
          </button>
        </div>
      </div>

      {/* Create Owner Form */}
      {showCreateForm && (
        <div className="admin-card" style={{ marginBottom: "1.5rem" }}>
          <h3 className="admin-card-title"><Plus size={15} /> Create Pre-Approved Owner</h3>
          <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
            Only trusted partner owners created here (or configured in trusted environment settings) are{" "}
            <strong>Pre-Approved</strong> and can log in immediately. Normal Theatre Owner registrations from Sign Up remain{" "}
            <strong>Pending</strong> until approved by the Admin.
          </p>
          <form onSubmit={handleCreate} className="admin-form-grid">
            {[
              { label: "Full Name *",    key: "name",        type: "text",     required: true  },
              { label: "Email *",         key: "email",       type: "email",    required: true  },
              { label: "Password *",      key: "password",    type: "password", required: true  },
              { label: "Phone",           key: "phone",       type: "text",     required: false },
              { label: "Theatre Name",    key: "theatreName", type: "text",     required: false },
              { label: "City",            key: "city",        type: "text",     required: false },
            ].map(({ label, key, type, required }) => (
              <div className="form-group" key={key}>
                <label className="form-label">{label}</label>
                <input
                  className="form-input"
                  type={type}
                  required={required}
                  value={form[key]}
                  onChange={(e) => setForm({ ...form, [key]: e.target.value })}
                />
              </div>
            ))}
            <div className="form-group" style={{ gridColumn: "1/-1" }}>
              <button className="btn btn-primary" type="submit" disabled={creating}>
                {creating ? <RefreshCw size={14} className="spin" /> : <Plus size={14} />}
                {" "}Create & Approve Owner
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Status Sub-tabs */}
      <div className="admin-tabs">
        {[
          { id: "pending",  label: `Pending (${activePendingCount})` },
          { id: "approved", label: `Approved (${activeApprovedCount})` },
          { id: "rejected", label: `Rejected (${activeRejectedCount})` },
        ].map(({ id, label }) => (
          <button
            key={id}
            className={`admin-tab-btn ${tab === id ? "active" : ""}`}
            onClick={() => setTab(id)}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="admin-card">
        {approvalType === "theatres" ? (
          <>
            {tab === "pending"  && <TheatreTable list={pendingTheatres}  showActions={true}  />}
            {tab === "approved" && <TheatreTable list={approvedTheatres} showActions={false} />}
            {tab === "rejected" && <TheatreTable list={rejectedTheatres} showActions={false} />}
          </>
        ) : (
          <>
            {tab === "pending"  && <OwnerTable list={pendingOwners}  showActions={true}  />}
            {tab === "approved" && <OwnerTable list={approvedOwners} showActions={false} />}
            {tab === "rejected" && <OwnerTable list={rejectedOwners} showActions={false} />}
          </>
        )}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SECTION 4 — THEATRE MANAGEMENT
// ═══════════════════════════════════════════════════════════════════
function SectionTheatres({ showToast, onRefreshBadge }) {
  const [loading,     setLoading]     = useState(true);
  const [theatres,    setTheatres]    = useState([]);
  const [owners,      setOwners]      = useState([]);
  const [settings,    setSettings]    = useState({ platformFeePercent: 10 });
  const [editId,      setEditId]      = useState(null);
  const [editData,    setEditData]    = useState({});
  const [saving,      setSaving]      = useState(null);
  const [deleting,    setDeleting]    = useState(null);
  const [approving,   setApproving]   = useState(null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [search,      setSearch]      = useState("");
  const [adding,      setAdding]      = useState(false);
  const [addForm, setAddForm] = useState({
    name: "", location: "", state: "Himachal Pradesh", district: "Shimla", city: "Shimla", owner: "",
    screen1Name: "Screen 1", screen1Seats: 60,
    screen2Name: "Screen 2", screen2Seats: 80,
    commissionPercent: ""
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, uRes, sRes] = await Promise.all([
        api("/theatres/all"),
        api("/auth/users?role=owner"),
        api("/settings")
      ]);
      setTheatres(tRes.theatres || []);
      setOwners((uRes.users || []).filter((u) => u.approvalStatus === "approved"));
      setSettings(sRes.settings || { platformFeePercent: 10 });
      onRefreshBadge?.();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast, onRefreshBadge]);

  useEffect(() => { load(); }, [load]);

  const handleApproval = async (id, status) => {
    setApproving(id + status);
    try {
      await api(`/theatres/${id}/approve`, { method: "PUT", body: { status } });
      showToast(`Theatre ${status}`, "success");
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setApproving(null);
    }
  };

  const startEdit = (t) => {
    setEditId(t._id);
    setEditData({
      name:              t.name,
      location:          t.location,
      city:              t.city || "",
      status:            t.status || "active",
      commissionPercent: t.commissionPercent ?? "",
      owner:             t.owner?._id || ""
    });
  };

  const saveEdit = async (id) => {
    setSaving(id);
    try {
      const payload = { ...editData };
      if (payload.commissionPercent === "") payload.commissionPercent = null;
      else payload.commissionPercent = Number(payload.commissionPercent);
      await api(`/theatres/${id}`, { method: "PUT", body: payload });
      showToast("Theatre updated", "success");
      setEditId(null);
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setSaving(null);
    }
  };

  const deleteTheatre = async (id) => {
    if (!window.confirm("Delete this theatre? This cannot be undone.")) return;
    setDeleting(id);
    try {
      await api(`/theatres/${id}`, { method: "DELETE" });
      showToast("Theatre deleted", "success");
      setTheatres((prev) => prev.filter((t) => t._id !== id));
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setDeleting(null);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      const screens = [
        { name: addForm.screen1Name, totalSeats: Number(addForm.screen1Seats), screenType: "2D" },
        { name: addForm.screen2Name, totalSeats: Number(addForm.screen2Seats), screenType: "3D" },
      ];
      const payload = {
        name:              addForm.name,
        location:          addForm.location,
        city:              addForm.city,
        owner:             addForm.owner || undefined,
        screens,
        commissionPercent: addForm.commissionPercent === "" ? undefined : Number(addForm.commissionPercent)
      };
      await api("/theatres", { method: "POST", body: payload });
      showToast("Theatre created successfully", "success");
      setShowAddForm(false);
      setAddForm({ name: "", location: "", city: "Chandigarh", owner: "", screen1Name: "Screen 1", screen1Seats: 60, screen2Name: "Screen 2", screen2Seats: 80, commissionPercent: "" });
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setAdding(false);
    }
  };

  const filtered = theatres.filter((t) =>
    !search || t.name?.toLowerCase().includes(search.toLowerCase()) ||
    t.city?.toLowerCase().includes(search.toLowerCase()) ||
    t.location?.toLowerCase().includes(search.toLowerCase())
  );

  if (loading) return <Loading />;

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>Theatre Management</h2>
          <p className="admin-section-sub">{theatres.length} theatres registered</p>
        </div>
        <button className="btn btn-sm btn-primary" onClick={() => setShowAddForm(!showAddForm)}>
          <Plus size={14} /> {showAddForm ? "Cancel" : "Add Theatre"}
        </button>
      </div>

      {showAddForm && (
        <div className="admin-card" style={{ marginBottom: "1.5rem" }}>
          <h3 className="admin-card-title"><Plus size={15} /> Add New Theatre</h3>
          <form onSubmit={handleAdd} className="admin-form-grid">
            <div className="form-group">
              <label className="form-label">Theatre Name *</label>
              <input className="form-input" required value={addForm.name} onChange={(e) => setAddForm({ ...addForm, name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Location / Address *</label>
              <input className="form-input" required value={addForm.location} onChange={(e) => setAddForm({ ...addForm, location: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">City</label>
              <input className="form-input" value={addForm.city} onChange={(e) => setAddForm({ ...addForm, city: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Assign Owner</label>
              <select className="form-input" value={addForm.owner} onChange={(e) => setAddForm({ ...addForm, owner: e.target.value })}>
                <option value="">— Unassigned (Platform) —</option>
                {owners.map((o) => <option key={o._id} value={o._id}>{o.name} ({o.email})</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Screen 1 Name</label>
              <input className="form-input" value={addForm.screen1Name} onChange={(e) => setAddForm({ ...addForm, screen1Name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Screen 1 Seats</label>
              <input className="form-input" type="number" min={10} max={500} value={addForm.screen1Seats} onChange={(e) => setAddForm({ ...addForm, screen1Seats: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Screen 2 Name</label>
              <input className="form-input" value={addForm.screen2Name} onChange={(e) => setAddForm({ ...addForm, screen2Name: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Screen 2 Seats</label>
              <input className="form-input" type="number" min={10} max={500} value={addForm.screen2Seats} onChange={(e) => setAddForm({ ...addForm, screen2Seats: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Commission % Override</label>
              <input className="form-input" type="number" min={0} max={100} placeholder={`Default: ${settings.platformFeePercent}%`} value={addForm.commissionPercent} onChange={(e) => setAddForm({ ...addForm, commissionPercent: e.target.value })} />
            </div>
            <div className="form-group" style={{ gridColumn: "1/-1" }}>
              <button className="btn btn-primary" type="submit" disabled={adding}>
                {adding ? <RefreshCw size={14} className="spin" /> : <Plus size={14} />} Create Theatre
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="admin-filters" style={{ marginBottom: "1rem" }}>
        <div className="admin-search-wrap">
          <Search size={15} />
          <input className="form-input" placeholder="Search theatres…" value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      <div className="admin-card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Name</th><th>Location</th><th>City</th><th>Owner</th>
                <th>Screens</th><th>Commission</th><th>Approval</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={9} className="td-empty">No theatres found</td></tr>
              )}
              {filtered.map((t) =>
                editId === t._id ? (
                  <tr key={t._id} style={{ background: "#1a1f2e" }}>
                    <td><input className="form-input form-input-sm" value={editData.name} onChange={(e) => setEditData({ ...editData, name: e.target.value })} /></td>
                    <td><input className="form-input form-input-sm" value={editData.location} onChange={(e) => setEditData({ ...editData, location: e.target.value })} /></td>
                    <td><input className="form-input form-input-sm" value={editData.city} onChange={(e) => setEditData({ ...editData, city: e.target.value })} /></td>
                    <td>
                      <select className="form-input form-input-sm" value={editData.owner} onChange={(e) => setEditData({ ...editData, owner: e.target.value })}>
                        <option value="">— Unassigned —</option>
                        {owners.map((o) => <option key={o._id} value={o._id}>{o.name}</option>)}
                      </select>
                    </td>
                    <td>{t.screens?.length || 0}</td>
                    <td>
                      <input className="form-input form-input-sm" type="number" min={0} max={100} style={{ width: 70 }}
                        placeholder={`${settings.platformFeePercent}%`}
                        value={editData.commissionPercent}
                        onChange={(e) => setEditData({ ...editData, commissionPercent: e.target.value })}
                      />
                    </td>
                    <td><StatusBadge status={t.approvalStatus || "approved"} /></td>
                    <td>
                      <select className="form-input form-input-sm" value={editData.status} onChange={(e) => setEditData({ ...editData, status: e.target.value })}>
                        <option value="active">Active</option>
                        <option value="inactive">Inactive</option>
                      </select>
                    </td>
                    <td>
                      <div className="btn-row">
                        <button className="btn btn-sm btn-success" onClick={() => saveEdit(t._id)} disabled={saving === t._id}>
                          {saving === t._id ? <RefreshCw size={12} className="spin" /> : <Save size={12} />}
                        </button>
                        <button className="btn btn-sm btn-secondary" onClick={() => setEditId(null)}><X size={12} /></button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={t._id}>
                    <td style={{ fontWeight: 600 }}>{t.name}</td>
                    <td style={{ fontSize: "0.82rem" }}>{t.location}</td>
                    <td>{t.city}</td>
                    <td>{t.owner?.name || <span style={{ opacity: 0.4, fontSize: "0.8rem" }}>Platform</span>}</td>
                    <td>{t.screens?.length || 0}</td>
                    <td style={{ fontSize: "0.82rem" }}>
                      {t.commissionPercent != null
                        ? <span style={{ color: "#f97316" }}>{t.commissionPercent}% (custom)</span>
                        : <span style={{ opacity: 0.6 }}>Default ({settings.platformFeePercent}%)</span>}
                    </td>
                    <td><StatusBadge status={t.approvalStatus || "approved"} /></td>
                    <td><StatusBadge status={t.status || "active"} /></td>
                    <td>
                      <div className="btn-row">
                        {t.approvalStatus === "pending" && (
                          <>
                            <button
                              className="btn btn-sm btn-success"
                              title="Approve theatre"
                              disabled={!!approving}
                              onClick={() => handleApproval(t._id, "approved")}
                            >
                              <CheckCircle2 size={12} />
                            </button>
                            <button
                              className="btn btn-sm btn-danger"
                              title="Reject theatre"
                              disabled={!!approving}
                              onClick={() => handleApproval(t._id, "rejected")}
                            >
                              <XCircle size={12} />
                            </button>
                          </>
                        )}
                        <button className="btn btn-sm btn-secondary" onClick={() => startEdit(t)}><Edit size={12} /></button>
                        <button className="btn btn-sm btn-danger" disabled={deleting === t._id} onClick={() => deleteTheatre(t._id)}>
                          {deleting === t._id ? <RefreshCw size={12} className="spin" /> : <Trash2 size={12} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SECTION 5 — MOVIE MANAGEMENT
// ═══════════════════════════════════════════════════════════════════
function SectionMovies({ showToast }) {
  const [loading,     setLoading]     = useState(true);
  const [movies,      setMovies]      = useState([]);
  const [syncing,     setSyncing]     = useState(false);
  const [tmdbQuery,   setTmdbQuery]   = useState("");
  const [tmdbResults, setTmdbResults] = useState([]);
  const [searching,   setSearching]   = useState(false);
  const [importing,   setImporting]   = useState(null);
  const [deleting,    setDeleting]    = useState(null);
  const [editId,      setEditId]      = useState(null);
  const [editData,    setEditData]    = useState({});
  const [saving,      setSaving]      = useState(false);
  const [showAddForm, setShowAddForm] = useState(false);
  const [localSearch, setLocalSearch] = useState("");
  const [adding,      setAdding]      = useState(false);
  const [addForm, setAddForm] = useState({
    title: "", overview: "", genres: "", duration: "2h 15m",
    rating: "", posterPath: "", backdropPath: "", trailerUrl: "", status: "now_showing"
  });

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api("/movies");
      setMovies(res.movies || []);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  const syncTmdb = async () => {
    setSyncing(true);
    try {
      const res = await api("/movies/sync/tmdb", { method: "POST" });
      showToast(res.message || `Synced ${res.count} movies from TMDB`, "success");
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setSyncing(false);
    }
  };

  const searchTmdb = async (e) => {
    e.preventDefault();
    if (!tmdbQuery.trim()) return;
    setSearching(true);
    try {
      const res = await api(`/movies/search/tmdb?query=${encodeURIComponent(tmdbQuery)}`);
      setTmdbResults(res.results || []);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setSearching(false);
    }
  };

  const importMovie = async (m) => {
    setImporting(m.id);
    try {
      const GENRE_MAP = {28:"Action",12:"Adventure",16:"Animation",35:"Comedy",80:"Crime",18:"Drama",14:"Fantasy",27:"Horror",10749:"Romance",878:"Sci-Fi",53:"Thriller",10752:"War"};
      const genres = (m.genre_ids || []).map(id => GENRE_MAP[id]).filter(Boolean);
      await api("/movies", {
        method: "POST",
        body: {
          tmdbId:      m.id,
          title:       m.title,
          overview:    m.overview || "",
          posterPath:  m.poster_path   ? `https://image.tmdb.org/t/p/w500${m.poster_path}`   : "",
          backdropPath: m.backdrop_path ? `https://image.tmdb.org/t/p/w1280${m.backdrop_path}` : "",
          releaseDate: m.release_date || "",
          rating:      m.vote_average ? Math.round(m.vote_average * 10) / 10 : 0,
          genres:      genres.length > 0 ? genres : ["Action"],
          status:      "now_showing"
        }
      });
      showToast(`"${m.title}" imported`, "success");
      setTmdbResults((prev) => prev.filter((r) => r.id !== m.id));
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setImporting(null);
    }
  };

  const startEdit = (m) => {
    setEditId(m._id);
    setEditData({
      title:       m.title,
      genres:      (m.genres || []).join(", "),
      duration:    m.duration || "",
      rating:      m.rating || "",
      status:      m.status || "now_showing",
      trailerUrl:  m.trailerUrl || "",
      posterPath:  m.posterPath || "",
    });
  };

  const saveEdit = async () => {
    setSaving(true);
    try {
      const payload = {
        ...editData,
        genres: editData.genres.split(",").map(g => g.trim()).filter(Boolean),
        rating: Number(editData.rating) || 0
      };
      await api(`/movies/${editId}`, { method: "PUT", body: payload });
      showToast("Movie updated", "success");
      setEditId(null);
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const deleteMovie = async (id) => {
    if (!window.confirm("Delete this movie? Shows may be affected.")) return;
    setDeleting(id);
    try {
      await api(`/movies/${id}`, { method: "DELETE" });
      showToast("Movie deleted", "success");
      setMovies((prev) => prev.filter((m) => m._id !== id));
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setDeleting(null);
    }
  };

  const handleAdd = async (e) => {
    e.preventDefault();
    setAdding(true);
    try {
      const payload = {
        ...addForm,
        genres: addForm.genres.split(",").map((g) => g.trim()).filter(Boolean),
        rating: Number(addForm.rating) || 0
      };
      await api("/movies", { method: "POST", body: payload });
      showToast("Movie added", "success");
      setShowAddForm(false);
      setAddForm({ title: "", overview: "", genres: "", duration: "2h 15m", rating: "", posterPath: "", backdropPath: "", trailerUrl: "", status: "now_showing" });
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setAdding(false);
    }
  };

  const filtered = movies.filter(
    (m) => !localSearch || m.title?.toLowerCase().includes(localSearch.toLowerCase())
  );

  if (loading) return <Loading />;

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>Movie Management</h2>
          <p className="admin-section-sub">{movies.length} movies in library</p>
        </div>
        <div className="btn-row">
          <button className="btn btn-sm btn-secondary" onClick={syncTmdb} disabled={syncing}>
            {syncing ? <RefreshCw size={14} className="spin" /> : <RefreshCw size={14} />}
            {syncing ? "Syncing…" : "Sync TMDB"}
          </button>
          <button className="btn btn-sm btn-primary" onClick={() => setShowAddForm(!showAddForm)}>
            <Plus size={14} /> {showAddForm ? "Cancel" : "Add Movie"}
          </button>
        </div>
      </div>

      {/* TMDB search */}
      <div className="admin-card" style={{ marginBottom: "1.5rem" }}>
        <h3 className="admin-card-title"><Search size={15} /> Search & Import from TMDB</h3>
        <form onSubmit={searchTmdb} style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
          <input
            className="form-input"
            style={{ flex: 1, minWidth: 200 }}
            placeholder="Search TMDB (e.g. Inception, Dune, Avengers)…"
            value={tmdbQuery}
            onChange={(e) => setTmdbQuery(e.target.value)}
          />
          <button className="btn btn-primary" type="submit" disabled={searching}>
            {searching ? <RefreshCw size={14} className="spin" /> : <Search size={14} />} Search
          </button>
        </form>
        {tmdbResults.length > 0 && (
          <div className="tmdb-results">
            {tmdbResults.map((m) => (
              <div key={m.id} className="tmdb-result-row">
                {m.poster_path ? (
                  <img
                    src={`https://image.tmdb.org/t/p/w92${m.poster_path}`}
                    alt={m.title}
                    className="tmdb-poster"
                    onError={(e) => { e.target.style.display = "none"; }}
                  />
                ) : (
                  <div className="tmdb-poster-placeholder">🎬</div>
                )}
                <div className="tmdb-result-info">
                  <strong>{m.title}</strong>
                  <span style={{ opacity: 0.6, fontSize: "0.8rem" }}>
                    {m.release_date?.split("-")[0]} · ⭐ {m.vote_average?.toFixed(1)}
                  </span>
                  <span style={{ opacity: 0.5, fontSize: "0.75rem" }}>
                    {m.overview?.slice(0, 80)}…
                  </span>
                </div>
                <button
                  className="btn btn-sm btn-primary"
                  disabled={importing === m.id}
                  onClick={() => importMovie(m)}
                >
                  {importing === m.id ? <RefreshCw size={12} className="spin" /> : <Plus size={12} />}
                  {" "}Import
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Manual Add Form */}
      {showAddForm && (
        <div className="admin-card" style={{ marginBottom: "1.5rem" }}>
          <h3 className="admin-card-title"><Plus size={15} /> Add Movie Manually</h3>
          <form onSubmit={handleAdd} className="admin-form-grid">
            <div className="form-group">
              <label className="form-label">Title *</label>
              <input className="form-input" required value={addForm.title} onChange={(e) => setAddForm({ ...addForm, title: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Genres (comma-separated)</label>
              <input className="form-input" placeholder="Action, Drama, Thriller" value={addForm.genres} onChange={(e) => setAddForm({ ...addForm, genres: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Duration</label>
              <input className="form-input" placeholder="2h 15m" value={addForm.duration} onChange={(e) => setAddForm({ ...addForm, duration: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Rating (0–10)</label>
              <input className="form-input" type="number" step="0.1" min="0" max="10" value={addForm.rating} onChange={(e) => setAddForm({ ...addForm, rating: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Status</label>
              <select className="form-input" value={addForm.status} onChange={(e) => setAddForm({ ...addForm, status: e.target.value })}>
                <option value="now_showing">Now Showing</option>
                <option value="upcoming">Upcoming</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Poster URL</label>
              <input className="form-input" placeholder="https://… or /path/from/tmdb" value={addForm.posterPath} onChange={(e) => setAddForm({ ...addForm, posterPath: e.target.value })} />
            </div>
            <div className="form-group">
              <label className="form-label">Trailer URL</label>
              <input className="form-input" placeholder="https://www.youtube.com/watch?v=..." value={addForm.trailerUrl} onChange={(e) => setAddForm({ ...addForm, trailerUrl: e.target.value })} />
            </div>
            <div className="form-group" style={{ gridColumn: "1/-1" }}>
              <label className="form-label">Overview</label>
              <textarea className="form-input" rows={3} value={addForm.overview} onChange={(e) => setAddForm({ ...addForm, overview: e.target.value })} />
            </div>
            <div className="form-group" style={{ gridColumn: "1/-1" }}>
              <button className="btn btn-primary" type="submit" disabled={adding}>
                {adding ? <RefreshCw size={14} className="spin" /> : <Plus size={14} />} Add Movie
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Movie list */}
      <div className="admin-card">
        <div className="admin-card-header">
          <h3 className="admin-card-title">All Movies ({filtered.length})</h3>
          <div className="admin-search-wrap" style={{ width: 220 }}>
            <Search size={14} />
            <input className="form-input" placeholder="Filter by title…" value={localSearch} onChange={(e) => setLocalSearch(e.target.value)} />
          </div>
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Poster</th><th>Title</th><th>Genres</th><th>Duration</th>
                <th>Rating</th><th>Status</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={7} className="td-empty">No movies found</td></tr>
              )}
              {filtered.map((m) => (
                <>
                  <tr key={m._id}>
                    <td>
                      {m.posterPath ? (
                        <img
                          src={m.posterPath.startsWith("/") ? `https://image.tmdb.org/t/p/w92${m.posterPath}` : m.posterPath}
                          alt={m.title}
                          style={{ width: 36, height: 54, objectFit: "cover", borderRadius: 4 }}
                          onError={(e) => { e.target.style.display = "none"; }}
                        />
                      ) : (
                        <div style={{ width: 36, height: 54, background: "#2a2a3e", borderRadius: 4, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 18 }}>🎬</div>
                      )}
                    </td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{m.title}</div>
                      {m.trailerUrl && (
                        <a href={m.trailerUrl} target="_blank" rel="noreferrer" style={{ display: "block", fontSize: "0.72rem", color: "var(--red-primary)" }}>
                          ▶ Trailer
                        </a>
                      )}
                    </td>
                    <td style={{ fontSize: "0.78rem", maxWidth: 140 }}>{(m.genres || []).join(", ") || "—"}</td>
                    <td>{m.duration || "—"}</td>
                    <td>⭐ {typeof m.rating === "number" ? m.rating.toFixed(1) : "—"}</td>
                    <td><StatusBadge status={m.status || "now_showing"} /></td>
                    <td>
                      <div className="btn-row">
                        <button className="btn btn-sm btn-secondary" onClick={() => editId === m._id ? setEditId(null) : startEdit(m)}>
                          <Edit size={12} />
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          disabled={deleting === m._id}
                          onClick={() => deleteMovie(m._id)}
                        >
                          {deleting === m._id ? <RefreshCw size={12} className="spin" /> : <Trash2 size={12} />}
                        </button>
                      </div>
                    </td>
                  </tr>
                  {editId === m._id && (
                    <tr key={`${m._id}-edit`} style={{ background: "#1a1f2e" }}>
                      <td colSpan={7}>
                        <div className="admin-inline-edit">
                          <div className="admin-form-grid">
                            <div className="form-group">
                              <label className="form-label">Title</label>
                              <input className="form-input form-input-sm" value={editData.title} onChange={(e) => setEditData({ ...editData, title: e.target.value })} />
                            </div>
                            <div className="form-group">
                              <label className="form-label">Genres (comma-sep)</label>
                              <input className="form-input form-input-sm" value={editData.genres} onChange={(e) => setEditData({ ...editData, genres: e.target.value })} />
                            </div>
                            <div className="form-group">
                              <label className="form-label">Duration</label>
                              <input className="form-input form-input-sm" value={editData.duration} onChange={(e) => setEditData({ ...editData, duration: e.target.value })} />
                            </div>
                            <div className="form-group">
                              <label className="form-label">Rating</label>
                              <input className="form-input form-input-sm" type="number" step="0.1" min="0" max="10" value={editData.rating} onChange={(e) => setEditData({ ...editData, rating: e.target.value })} />
                            </div>
                            <div className="form-group">
                              <label className="form-label">Status</label>
                              <select className="form-input form-input-sm" value={editData.status} onChange={(e) => setEditData({ ...editData, status: e.target.value })}>
                                <option value="now_showing">Now Showing</option>
                                <option value="upcoming">Upcoming</option>
                              </select>
                            </div>
                            <div className="form-group">
                              <label className="form-label">Trailer URL</label>
                              <input className="form-input form-input-sm" value={editData.trailerUrl} onChange={(e) => setEditData({ ...editData, trailerUrl: e.target.value })} />
                            </div>
                          </div>
                          <div className="btn-row" style={{ marginTop: "0.75rem" }}>
                            <button className="btn btn-sm btn-success" onClick={saveEdit} disabled={saving}>
                              {saving ? <RefreshCw size={12} className="spin" /> : <Save size={12} />} Save Changes
                            </button>
                            <button className="btn btn-sm btn-secondary" onClick={() => setEditId(null)}><X size={12} /> Cancel</button>
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SECTION 6 — BOOKING MANAGEMENT
// ═══════════════════════════════════════════════════════════════════
function SectionBookings({ showToast }) {
  const [loading,      setLoading]      = useState(true);
  const [bookings,     setBookings]     = useState([]);
  const [statusFilter, setStatusFilter] = useState("");
  const [payoutFilter, setPayoutFilter] = useState("");
  const [search,       setSearch]       = useState("");
  const [cancelling,   setCancelling]   = useState(null);
  const [expanded,     setExpanded]     = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await api("/bookings");
      setBookings(res.bookings || []);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  const cancelBooking = async (id) => {
    if (!window.confirm("Cancel this booking? Seats will be released and refund will be initiated.")) return;
    setCancelling(id);
    try {
      await api(`/bookings/${id}/cancel`, { method: "PUT" });
      showToast("Booking cancelled successfully", "success");
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setCancelling(null);
    }
  };

  const filtered = bookings.filter((b) => {
    if (statusFilter && b.bookingStatus !== statusFilter) return false;
    if (payoutFilter && b.ownerPayoutStatus !== payoutFilter) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        b.bookingId?.toLowerCase().includes(q) ||
        b._id?.toLowerCase().includes(q) ||
        b.user?.name?.toLowerCase().includes(q) ||
        b.user?.email?.toLowerCase().includes(q) ||
        b.show?.movie?.title?.toLowerCase().includes(q) ||
        b.theatre?.name?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const confirmed  = bookings.filter(b => b.bookingStatus === "confirmed").length;
  const cancelled  = bookings.filter(b => b.bookingStatus === "cancelled").length;

  if (loading) return <Loading />;

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>Booking Management</h2>
          <p className="admin-section-sub">
            {bookings.length} total · {confirmed} confirmed · {cancelled} cancelled
          </p>
        </div>
        <button className="btn btn-sm btn-secondary" onClick={load}><RefreshCw size={14} /></button>
      </div>

      <div className="admin-filters">
        <div className="admin-search-wrap">
          <Search size={15} />
          <input
            className="form-input"
            placeholder="Search by ID, customer, movie, theatre…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <select className="form-input" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
          <option value="">All Booking Status</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
          <option value="payment_failed">Payment Failed</option>
        </select>
        <select className="form-input" value={payoutFilter} onChange={(e) => setPayoutFilter(e.target.value)}>
          <option value="">All Payout Status</option>
          <option value="pending">Payout Pending</option>
          <option value="paid">Paid Out</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      <div className="admin-card">
        <div style={{ marginBottom: "0.5rem", fontSize: "0.85rem", opacity: 0.6 }}>
          Showing {filtered.length} of {bookings.length} bookings
        </div>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th></th>
                <th>Booking ID</th>
                <th>Customer</th>
                <th>Movie</th>
                <th>Theatre</th>
                <th>Seats</th>
                <th>Total</th>
                <th>Platform Fee</th>
                <th>Owner Share</th>
                <th>Booking</th>
                <th>Payout</th>
                <th>Date</th>
                <th>Action</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr><td colSpan={13} className="td-empty">No bookings found</td></tr>
              )}
              {filtered.map((b) => (
                <>
                  <tr
                    key={b._id}
                    style={{ cursor: "pointer" }}
                    onClick={() => setExpanded(expanded === b._id ? null : b._id)}
                  >
                    <td style={{ color: "var(--red-primary)", fontSize: "0.75rem", width: 20 }}>
                      {expanded === b._id ? "▼" : "▶"}
                    </td>
                    <td className="td-mono">{b.bookingId || b._id.slice(-6).toUpperCase()}</td>
                    <td style={{ fontSize: "0.82rem" }}>{b.user?.name || "—"}</td>
                    <td style={{ fontSize: "0.82rem", maxWidth: 120 }}>{b.show?.movie?.title || "—"}</td>
                    <td style={{ fontSize: "0.82rem" }}>{b.theatre?.name || b.show?.theatre?.name || "—"}</td>
                    <td style={{ fontSize: "0.78rem" }}>{b.seats?.join(", ") || "—"}</td>
                    <td style={{ fontWeight: 600 }}>{money(b.totalAmount)}</td>
                    <td style={{ color: "#e50914" }}>{money(b.platformFee)}</td>
                    <td style={{ color: "#22c55e" }}>{money(b.ownerAmount)}</td>
                    <td><StatusBadge status={b.bookingStatus} /></td>
                    <td><StatusBadge status={b.ownerPayoutStatus || "pending"} /></td>
                    <td style={{ fontSize: "0.78rem" }}>{fmtDate(b.createdAt)}</td>
                    <td>
                      {b.bookingStatus === "confirmed" && (
                        <button
                          className="btn btn-sm btn-danger"
                          disabled={cancelling === b._id}
                          onClick={(e) => { e.stopPropagation(); cancelBooking(b._id); }}
                        >
                          {cancelling === b._id ? <RefreshCw size={12} className="spin" /> : <XCircle size={12} />}
                        </button>
                      )}
                    </td>
                  </tr>
                  {expanded === b._id && (
                    <tr key={`${b._id}-detail`} style={{ background: "#12172a" }}>
                      <td colSpan={13}>
                        <div className="booking-detail-panel">
                          <div className="booking-detail-grid">
                            <div><strong>Full ID:</strong> <code>{b._id}</code></div>
                            <div><strong>Booking ID:</strong> <code>{b.bookingId}</code></div>
                            <div><strong>Customer:</strong> {b.user?.name} ({b.user?.email}) {b.user?.phone ? `· ${b.user.phone}` : ""}</div>
                            <div><strong>Movie:</strong> {b.show?.movie?.title}</div>
                            <div><strong>Show Date:</strong> {b.show?.date || "—"} @ {b.show?.time || "—"}</div>
                            <div><strong>Screen:</strong> {b.show?.screenName || "—"}</div>
                            <div><strong>Theatre:</strong> {b.theatre?.name || b.show?.theatre?.name}, {b.theatre?.city || b.show?.theatre?.city}</div>
                            <div><strong>Seats:</strong> {b.seats?.join(", ")}</div>
                            <div><strong>Ticket Price:</strong> {money(b.ticketPrice)} × {b.seats?.length}</div>
                            <div><strong>Total Amount:</strong> {money(b.totalAmount)}</div>
                            <div><strong>Platform Fee ({b.platformFeePercent}%):</strong> {money(b.platformFee)}</div>
                            <div><strong>Owner Share:</strong> {money(b.ownerAmount)}</div>
                            <div><strong>Payment Method:</strong> {b.paymentDetails?.paymentMethod || "—"}</div>
                            <div><strong>Payment ID:</strong> {b.paymentDetails?.paymentId || "—"}</div>
                            <div><strong>Owner:</strong> {b.owner?.name || "Platform (No owner)"}</div>
                            <div><strong>Created:</strong> {fmtDateTime(b.createdAt)}</div>
                            {b.cancelledAt && <div><strong>Cancelled At:</strong> {fmtDateTime(b.cancelledAt)}</div>}
                            {b.refundAmount > 0 && <div><strong>Refund Amount:</strong> {money(b.refundAmount)}</div>}
                          </div>
                        </div>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SECTION 7 — REVENUE & COMMISSION
// ═══════════════════════════════════════════════════════════════════
function SectionRevenue({ showToast }) {
  const [loading,     setLoading]     = useState(true);
  const [earnings,    setEarnings]    = useState(null);
  const [settings,    setSettings]    = useState({ platformFeePercent: 10 });
  const [theatres,    setTheatres]    = useState([]);
  const [feeInput,    setFeeInput]    = useState(10);
  const [savingFee,   setSavingFee]   = useState(false);
  const [commInputs,  setCommInputs]  = useState({});
  const [savingComm,  setSavingComm]  = useState(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [eRes, sRes, tRes] = await Promise.all([
        api("/bookings/admin/earnings"),
        api("/settings"),
        api("/theatres/mine")
      ]);

      // Support both flat and nested earnings response
      const e = {
        grossSales:     eRes.grossSales      || 0,
        platformEarned: eRes.platformEarned  || eRes.earnings?.platformRevenue || 0,
        ownersPending:  eRes.ownersPending   || eRes.earnings?.ownersPending   || 0,
        ownersPaid:     eRes.ownersPaid      || eRes.earnings?.ownersPaid      || 0,
        bookingsCount:  eRes.bookingsCount   || 0,
        owners:         eRes.owners          || eRes.earnings?.owners          || [],
      };
      setEarnings(e);

      const s = sRes.settings || { platformFeePercent: 10 };
      setSettings(s);
      setFeeInput(s.platformFeePercent);

      const tList = tRes.theatres || [];
      setTheatres(tList);
      const initComm = {};
      tList.forEach((t) => { initComm[t._id] = t.commissionPercent ?? ""; });
      setCommInputs(initComm);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  const savePlatformFee = async () => {
    setSavingFee(true);
    try {
      await api("/settings", { method: "PUT", body: { platformFeePercent: Number(feeInput) } });
      showToast("Platform commission updated", "success");
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setSavingFee(false);
    }
  };

  const saveTheatreComm = async (id) => {
    setSavingComm(id);
    try {
      const val = commInputs[id];
      await api(`/theatres/${id}`, {
        method: "PUT",
        body: { commissionPercent: val === "" ? null : Number(val) }
      });
      showToast("Theatre commission updated", "success");
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setSavingComm(null);
    }
  };

  const resetTheatreComm = async (id) => {
    setSavingComm(id + "reset");
    try {
      await api(`/theatres/${id}`, { method: "PUT", body: { commissionPercent: null } });
      showToast("Reset to platform default", "success");
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setSavingComm(null);
    }
  };

  if (loading) return <Loading />;

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>Revenue & Commission</h2>
          <p className="admin-section-sub">Platform financial overview and commission configuration</p>
        </div>
        <button className="btn btn-sm btn-secondary" onClick={load}><RefreshCw size={14} /></button>
      </div>

      {/* Summary cards */}
      <div className="admin-stats-grid">
        <StatCard label="Gross Sales"       value={money(earnings?.grossSales)}     icon={DollarSign}   color="blue"   />
        <StatCard label="Platform Revenue"  value={money(earnings?.platformEarned)} icon={TrendingUp}   color="green"  sub={`${settings.platformFeePercent}% commission`} />
        <StatCard label="Owners Pending"    value={money(earnings?.ownersPending)}  icon={AlertCircle}  color="orange" />
        <StatCard label="Owners Paid Out"   value={money(earnings?.ownersPaid)}     icon={CheckCircle2} color="purple" />
        <StatCard label="Total Bookings"    value={earnings?.bookingsCount}         icon={Ticket}       color="cyan"   />
      </div>

      {/* Platform fee config */}
      <div className="admin-card">
        <h3 className="admin-card-title"><TrendingUp size={16} /> Platform Commission Setting</h3>
        <p style={{ opacity: 0.7, marginBottom: "1rem", fontSize: "0.88rem" }}>
          This default commission % applies to all theatres unless overridden per-theatre below.
          The platform receives this % of each booking's total amount.
        </p>
        <div style={{ display: "flex", gap: "0.75rem", alignItems: "flex-end", flexWrap: "wrap" }}>
          <div className="form-group" style={{ margin: 0 }}>
            <label className="form-label">Platform Commission %</label>
            <input
              className="form-input"
              type="number"
              min={0}
              max={100}
              style={{ width: 140 }}
              value={feeInput}
              onChange={(e) => setFeeInput(e.target.value)}
            />
          </div>
          <button className="btn btn-primary" onClick={savePlatformFee} disabled={savingFee}>
            {savingFee ? <RefreshCw size={14} className="spin" /> : <Save size={14} />} Save
          </button>
          <div style={{ opacity: 0.6, fontSize: "0.85rem" }}>
            Current: <strong>{settings.platformFeePercent}%</strong>
          </div>
        </div>
      </div>

      {/* Per-theatre commission */}
      <div className="admin-card" style={{ marginTop: "1.5rem" }}>
        <h3 className="admin-card-title"><Building2 size={16} /> Per-Theatre Commission Override</h3>
        <p style={{ opacity: 0.7, marginBottom: "1rem", fontSize: "0.88rem" }}>
          Leave blank to use the platform default. Set a custom % to override for a specific theatre.
        </p>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Theatre</th><th>Owner</th><th>Current Commission</th><th>Custom Override %</th><th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {theatres.length === 0 && (
                <tr><td colSpan={5} className="td-empty">No theatres</td></tr>
              )}
              {theatres.map((t) => (
                <tr key={t._id}>
                  <td style={{ fontWeight: 600 }}>{t.name}</td>
                  <td>{t.owner?.name || <span style={{ opacity: 0.4 }}>Platform</span>}</td>
                  <td>
                    {t.commissionPercent != null
                      ? <span style={{ color: "#f97316" }}>{t.commissionPercent}% (custom)</span>
                      : <span style={{ opacity: 0.6 }}>Default ({settings.platformFeePercent}%)</span>}
                  </td>
                  <td>
                    <input
                      className="form-input form-input-sm"
                      type="number" min={0} max={100}
                      style={{ width: 90 }}
                      placeholder={`e.g. ${settings.platformFeePercent}`}
                      value={commInputs[t._id] ?? ""}
                      onChange={(e) => setCommInputs({ ...commInputs, [t._id]: e.target.value })}
                    />
                  </td>
                  <td>
                    <div className="btn-row">
                      <button
                        className="btn btn-sm btn-primary"
                        disabled={savingComm === t._id}
                        onClick={() => saveTheatreComm(t._id)}
                      >
                        {savingComm === t._id ? <RefreshCw size={12} className="spin" /> : <Save size={12} />} Save
                      </button>
                      <button
                        className="btn btn-sm btn-secondary"
                        disabled={!!savingComm}
                        onClick={() => resetTheatreComm(t._id)}
                      >
                        Reset
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Per-owner breakdown */}
      {earnings?.owners?.length > 0 && (
        <div className="admin-card" style={{ marginTop: "1.5rem" }}>
          <h3 className="admin-card-title"><Users size={16} /> Owner Revenue Breakdown</h3>
          <div className="table-wrapper">
            <table>
              <thead>
                <tr>
                  <th>Owner</th><th>Tickets</th><th>Total Earned</th><th>Paid Out</th><th>Pending</th>
                </tr>
              </thead>
              <tbody>
                {earnings.owners.map((o) => {
                  // Support both flat (from getAdminEarnings) and nested formats
                  const name    = o.owner?.name    || o.ownerName    || "—";
                  const tickets = o.tickets        || 0;
                  const paid    = o.paid           || 0;
                  const pending = o.pending        || 0;
                  const total   = o.owner?.totalOwnerAmount || (paid + pending);
                  const ownerId = o.owner?._id     || o.ownerId || "";
                  return (
                    <tr key={ownerId || name}>
                      <td style={{ fontWeight: 600 }}>{name}</td>
                      <td>{tickets}</td>
                      <td>{money(total)}</td>
                      <td style={{ color: "#22c55e" }}>{money(paid)}</td>
                      <td style={{ color: pending > 0 ? "#f97316" : "inherit" }}>{money(pending)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SECTION 8 — SETTLEMENTS
// ═══════════════════════════════════════════════════════════════════
function SectionSettlements({ showToast }) {
  const [loading,  setLoading]  = useState(true);
  const [earnings, setEarnings] = useState(null);
  const [payouts,  setPayouts]  = useState([]);
  const [settling, setSettling] = useState(null);
  const [notes,    setNotes]    = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [eRes, pRes] = await Promise.all([
        api("/bookings/admin/earnings"),
        api("/bookings/payouts")
      ]);

      const e = {
        owners: eRes.owners || eRes.earnings?.owners || [],
      };
      setEarnings(e);
      setPayouts(pRes.payouts || []);
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  useEffect(() => { load(); }, [load]);

  const settle = async (ownerId, ownerName) => {
    if (!window.confirm(`Settle all pending payouts for ${ownerName}? This will mark all pending bookings as paid.`)) return;
    setSettling(ownerId);
    try {
      const res = await api(`/bookings/payouts/owner/${ownerId}`, {
        method: "PUT",
        body: { notes: notes[ownerId] || "" }
      });
      showToast(res.message || "Payout settled", "success");
      load();
    } catch (e) {
      showToast(e.message, "error");
    } finally {
      setSettling(null);
    }
  };

  if (loading) return <Loading />;

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>Settlements & Payouts</h2>
          <p className="admin-section-sub">Manage and track owner payouts</p>
        </div>
        <button className="btn btn-sm btn-secondary" onClick={load}><RefreshCw size={14} /></button>
      </div>

      {/* Owner dues */}
      <div className="admin-card">
        <h3 className="admin-card-title"><CreditCard size={16} /> Owner Dues</h3>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Owner</th><th>Tickets</th><th>Total Earned</th><th>Paid Out</th><th>Pending</th><th>Notes</th><th>Action</th>
              </tr>
            </thead>
            <tbody>
              {(!earnings?.owners || earnings.owners.length === 0) && (
                <tr><td colSpan={7} className="td-empty">No owner data yet</td></tr>
              )}
              {(earnings?.owners || []).map((o) => {
                const ownerId = o.owner?._id || o.ownerId || "";
                const name    = o.owner?.name || o.ownerName || "—";
                const paid    = o.paid    || 0;
                const pending = o.pending || 0;
                const tickets = o.tickets || 0;
                const total   = paid + pending;
                return (
                  <tr key={ownerId || name}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{name}</div>
                      <div style={{ fontSize: "0.75rem", opacity: 0.6 }}>{o.owner?.email || o.ownerEmail || ""}</div>
                    </td>
                    <td>{tickets}</td>
                    <td>{money(total)}</td>
                    <td style={{ color: "#22c55e" }}>{money(paid)}</td>
                    <td style={{ color: pending > 0 ? "#f97316" : "inherit", fontWeight: pending > 0 ? 700 : 400 }}>
                      {money(pending)}
                    </td>
                    <td>
                      <input
                        className="form-input form-input-sm"
                        style={{ width: 150 }}
                        placeholder="Settlement note…"
                        value={notes[ownerId] || ""}
                        onChange={(e) => setNotes({ ...notes, [ownerId]: e.target.value })}
                      />
                    </td>
                    <td>
                      {pending > 0 ? (
                        <button
                          className="btn btn-sm btn-success"
                          disabled={settling === ownerId}
                          onClick={() => settle(ownerId, name)}
                        >
                          {settling === ownerId
                            ? <RefreshCw size={12} className="spin" />
                            : <CheckCircle2 size={12} />}
                          {" "}Settle {money(pending)}
                        </button>
                      ) : (
                        <span style={{ color: "#22c55e", fontSize: "0.82rem" }}>✓ All settled</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Payout transaction ledger */}
      <div className="admin-card" style={{ marginTop: "1.5rem" }}>
        <h3 className="admin-card-title">
          <Activity size={16} /> Payout Transaction Ledger ({payouts.length})
        </h3>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Payout ID</th><th>Owner</th><th>Amount</th><th>Bookings</th>
                <th>Reference</th><th>Notes</th><th>Settled By</th><th>Date</th><th>Status</th>
              </tr>
            </thead>
            <tbody>
              {payouts.length === 0 && (
                <tr><td colSpan={9} className="td-empty">No payout transactions yet</td></tr>
              )}
              {payouts.map((p) => (
                <tr key={p._id}>
                  <td className="td-mono">{p.payoutId || p._id.slice(-8).toUpperCase()}</td>
                  <td>{p.owner?.name || "—"}</td>
                  <td style={{ color: "#22c55e", fontWeight: 700 }}>{money(p.amount)}</td>
                  <td>{p.bookingsCount || 0}</td>
                  <td className="td-mono" style={{ fontSize: "0.72rem" }}>{p.reference || "—"}</td>
                  <td style={{ fontSize: "0.78rem", maxWidth: 160 }}>{p.notes || "—"}</td>
                  <td style={{ fontSize: "0.82rem" }}>{p.settledBy?.name || "—"}</td>
                  <td style={{ fontSize: "0.78rem" }}>{fmtDate(p.createdAt)}</td>
                  <td><StatusBadge status={p.status || "completed"} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SECTION 9 — ADMIN PROFILE
// ═══════════════════════════════════════════════════════════════════
function SectionProfile({ onNavigate, onLogout }) {
  return (
    <ProfileView
      onNavigateSection={onNavigate}
      onLogout={onLogout}
    />
  );
}

// ═══════════════════════════════════════════════════════════════════
// SECTION 10 — CUSTOMER FEEDBACK & RATINGS
// ═══════════════════════════════════════════════════════════════════
function SectionFeedback({ showToast }) {
  const [loading, setLoading] = useState(true);
  const [data, setData] = useState({ feedbacks: [], total: 0, averages: {} });
  const [categoryFilter, setCategoryFilter] = useState("All");
  const [search, setSearch] = useState("");
  const [busyId, setBusyId] = useState(null);
  const [noteInputs, setNoteInputs] = useState({});

  const loadFeedback = useCallback(async () => {
    setLoading(true);
    try {
      const q = categoryFilter !== "All" ? `?category=${encodeURIComponent(categoryFilter)}` : "";
      const res = await api(`/feedback${q}`);
      setData(res);
      const initNotes = {};
      (res.feedbacks || []).forEach((f) => {
        initNotes[f._id] = f.adminNote || "";
      });
      setNoteInputs(initNotes);
    } catch (err) {
      showToast?.(err.message || "Failed to load customer feedback", "error");
    } finally {
      setLoading(false);
    }
  }, [categoryFilter, showToast]);

  useEffect(() => {
    loadFeedback();
  }, [loadFeedback]);

  const handleUpdateStatus = async (id, status) => {
    setBusyId(id + status);
    try {
      const res = await api(`/feedback/${id}`, {
        method: "PUT",
        body: { status, adminNote: noteInputs[id] ?? "" }
      });
      showToast?.(`Feedback marked as ${status}`, "success");
      setData((prev) => ({
        ...prev,
        feedbacks: prev.feedbacks.map((f) => (f._id === id ? res.feedback : f))
      }));
    } catch (err) {
      showToast?.(err.message || "Failed to update feedback", "error");
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteFeedback = async (id) => {
    if (!window.confirm("Delete this customer feedback entry?")) return;
    setBusyId(id + "delete");
    try {
      await api(`/feedback/${id}`, { method: "DELETE" });
      showToast?.("Feedback deleted", "success");
      loadFeedback();
    } catch (err) {
      showToast?.(err.message || "Failed to delete feedback", "error");
    } finally {
      setBusyId(null);
    }
  };

  const avg = data.averages || {};
  const feedbacks = data.feedbacks || [];

  const filtered = feedbacks.filter((fb) => {
    if (!search.trim()) return true;
    const term = search.toLowerCase();
    const userName = fb.user?.name?.toLowerCase() || "";
    const userEmail = fb.user?.email?.toLowerCase() || "";
    const comment = fb.comment?.toLowerCase() || "";
    return userName.includes(term) || userEmail.includes(term) || comment.includes(term);
  });

  return (
    <div>
      <div className="admin-page-header">
        <div>
          <h2 className="admin-page-title">Customer Feedback & Satisfaction</h2>
          <p className="admin-page-sub">
            Monitor real-time customer ratings across platform, booking convenience, and payments.
          </p>
        </div>
        <button className="btn btn-secondary btn-sm" onClick={loadFeedback} disabled={loading}>
          <RefreshCw size={14} className={loading ? "spin" : ""} /> Refresh
        </button>
      </div>

      {/* Ratings KPI Cards */}
      <div className="admin-stats-grid" style={{ marginBottom: "24px" }}>
        <StatCard
          label="Overall Platform Rating"
          value={avg.avgOverall ? `${avg.avgOverall.toFixed(1)} / 5.0` : "5.0 / 5.0"}
          icon={Star}
          color="yellow"
          sub={`${data.total || 0} customer reviews`}
        />
        <StatCard
          label="Booking Experience"
          value={avg.avgBooking ? `${avg.avgBooking.toFixed(1)} / 5.0` : "5.0 / 5.0"}
          icon={Ticket}
          color="blue"
          sub="Ease of seat selection"
        />
        <StatCard
          label="Payment Gateway"
          value={avg.avgPayment ? `${avg.avgPayment.toFixed(1)} / 5.0` : "5.0 / 5.0"}
          icon={CreditCard}
          color="green"
          sub="Checkout clarity & speed"
        />
        <StatCard
          label="UI & Responsiveness"
          value={avg.avgPlatform ? `${avg.avgPlatform.toFixed(1)} / 5.0` : "5.0 / 5.0"}
          icon={LayoutDashboard}
          color="purple"
          sub="Frontend performance"
        />
      </div>

      {/* Filter and Search Bar */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: "12px",
          marginBottom: "20px",
          background: "var(--bg-card, #0f172a)",
          padding: "12px 16px",
          borderRadius: "10px",
          border: "1px solid var(--border-subtle, rgba(255,255,255,0.08))"
        }}
      >
        <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
          {["All", "General", "Booking", "Payment", "Theatre Experience", "App UI", "Movie Review"].map((cat) => (
            <button
              key={cat}
              className={`btn btn-sm ${categoryFilter === cat ? "btn-primary" : "btn-secondary"}`}
              style={{ fontSize: "12px", padding: "5px 12px" }}
              onClick={() => setCategoryFilter(cat)}
            >
              {cat}
            </button>
          ))}
        </div>

        <div style={{ position: "relative", minWidth: "240px" }}>
          <Search size={14} style={{ position: "absolute", left: "10px", top: "50%", transform: "translateY(-50%)", color: "var(--text-dim, #64748b)" }} />
          <input
            type="text"
            placeholder="Search by customer or comment..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            style={{
              width: "100%",
              padding: "7px 12px 7px 30px",
              background: "#141a29",
              border: "1px solid rgba(255, 255, 255, 0.12)",
              borderRadius: "6px",
              color: "#fff",
              fontSize: "12px"
            }}
          />
        </div>
      </div>

      {/* Feedback Feed */}
      {loading ? (
        <Loading />
      ) : filtered.length === 0 ? (
        <div
          style={{
            textAlign: "center",
            padding: "50px 20px",
            background: "var(--bg-card, #0f172a)",
            borderRadius: "12px",
            border: "1px solid rgba(255, 255, 255, 0.08)"
          }}
        >
          <MessageSquare size={36} color="var(--text-dim, #64748b)" style={{ marginBottom: "12px" }} />
          <h3 style={{ color: "#fff", fontSize: "16px", marginBottom: "6px" }}>No feedback found</h3>
          <p style={{ color: "var(--text-muted, #94a3b8)", fontSize: "13px" }}>
            {categoryFilter !== "All"
              ? `No feedback entries in the "${categoryFilter}" category.`
              : "No customer feedback submitted yet."}
          </p>
        </div>
      ) : (
        <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
          {filtered.map((fb) => (
            <div
              key={fb._id}
              style={{
                background: "var(--bg-card, #0f172a)",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                borderRadius: "12px",
                padding: "20px"
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "12px", flexWrap: "wrap", gap: "8px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <div
                    style={{
                      width: "38px",
                      height: "38px",
                      borderRadius: "50%",
                      background: "rgba(229, 9, 20, 0.15)",
                      border: "1px solid rgba(229, 9, 20, 0.3)",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      color: "var(--red-primary, #e50914)",
                      fontWeight: "700",
                      fontSize: "15px"
                    }}
                  >
                    {fb.user?.name?.[0]?.toUpperCase() || "C"}
                  </div>
                  <div>
                    <div style={{ fontWeight: "700", color: "#fff", fontSize: "14px" }}>
                      {fb.user?.name || "Customer"}
                    </div>
                    <div style={{ fontSize: "12px", color: "var(--text-dim, #64748b)" }}>
                      {fb.user?.email || "—"}
                    </div>
                  </div>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
                  {fb.movie?.title && (
                    <span
                      style={{
                        background: "rgba(168, 85, 247, 0.14)",
                        color: "#d8b4fe",
                        fontSize: "11px",
                        fontWeight: "700",
                        padding: "3px 8px",
                        borderRadius: "4px",
                        border: "1px solid rgba(168, 85, 247, 0.25)"
                      }}
                    >
                      🎬 {fb.movie.title}
                    </span>
                  )}
                  <span
                    style={{
                      background: "rgba(59, 130, 246, 0.12)",
                      color: "#60a5fa",
                      fontSize: "11px",
                      fontWeight: "700",
                      padding: "3px 8px",
                      borderRadius: "4px",
                      border: "1px solid rgba(59, 130, 246, 0.25)"
                    }}
                  >
                    {fb.category}
                  </span>
                  <div style={{ display: "flex", alignItems: "center", gap: "2px" }}>
                    {[1, 2, 3, 4, 5].map((st) => (
                      <Star
                        key={st}
                        size={15}
                        fill={fb.overallRating >= st ? "#f59e0b" : "transparent"}
                        color={fb.overallRating >= st ? "#f59e0b" : "rgba(255,255,255,0.2)"}
                      />
                    ))}
                    <span style={{ fontSize: "12px", fontWeight: "700", color: "#f59e0b", marginLeft: "4px" }}>
                      {fb.overallRating}.0
                    </span>
                  </div>
                </div>
              </div>

              {/* Written Comment */}
              <div
                style={{
                  background: "rgba(0,0,0,0.2)",
                  padding: "12px 14px",
                  borderRadius: "8px",
                  borderLeft: "3px solid var(--red-primary, #e50914)",
                  marginBottom: "12px"
                }}
              >
                <p style={{ color: "#fff", fontSize: "13px", lineHeight: 1.6, margin: 0 }}>
                  "{fb.comment}"
                </p>
              </div>

              {/* Sub-ratings, Admin Management & Date */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  fontSize: "12px",
                  color: "var(--text-muted, #94a3b8)",
                  borderTop: "1px solid rgba(255, 255, 255, 0.05)",
                  paddingTop: "10px",
                  flexWrap: "wrap",
                  gap: "8px"
                }}
              >
                <div style={{ display: "flex", gap: "14px", flexWrap: "wrap", alignItems: "center" }}>
                  <span>Booking Flow: <strong style={{ color: "#fff" }}>{fb.bookingRating} / 5★</strong></span>
                  <span>Payment Experience: <strong style={{ color: "#fff" }}>{fb.paymentRating} / 5★</strong></span>
                  <span>Platform UI: <strong style={{ color: "#fff" }}>{fb.platformRating} / 5★</strong></span>
                  <span
                    className={`role-tag ${fb.status === "resolved" ? "badge-success" : fb.status === "reviewed" ? "badge-neutral" : "badge-warning"}`}
                    style={{ fontSize: "11px", textTransform: "capitalize" }}
                  >
                    {fb.status || "new"}
                  </span>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: "4px", color: "var(--text-dim, #64748b)" }}>
                  <Clock size={12} />
                  <span>{fmtDateTime(fb.createdAt)}</span>
                </div>
              </div>

              {/* Admin Action Bar */}
              <div
                style={{
                  display: "flex",
                  gap: "8px",
                  alignItems: "center",
                  marginTop: "12px",
                  paddingTop: "10px",
                  borderTop: "1px dashed rgba(255, 255, 255, 0.08)",
                  flexWrap: "wrap"
                }}
              >
                <input
                  type="text"
                  className="form-input form-input-sm"
                  placeholder="Add internal admin note or response..."
                  style={{ flex: 1, minWidth: "200px", fontSize: "12px" }}
                  value={noteInputs[fb._id] ?? ""}
                  onChange={(e) => setNoteInputs({ ...noteInputs, [fb._id]: e.target.value })}
                />
                <button
                  className="btn btn-sm btn-secondary"
                  disabled={!!busyId}
                  onClick={() => handleUpdateStatus(fb._id, "reviewed")}
                >
                  Mark Reviewed
                </button>
                <button
                  className="btn btn-sm btn-success"
                  disabled={!!busyId}
                  onClick={() => handleUpdateStatus(fb._id, "resolved")}
                >
                  <CheckCircle2 size={12} /> Resolve
                </button>
                <button
                  className="btn btn-sm btn-danger"
                  disabled={!!busyId}
                  onClick={() => handleDeleteFeedback(fb._id)}
                  title="Delete feedback"
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

