import { useEffect, useState, useCallback, useMemo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Building2,
  Tv,
  Calendar,
  Ticket,
  DollarSign,
  CreditCard,
  User,
  Plus,
  Edit,
  Trash2,
  RefreshCw,
  Search,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ChevronRight,
  ChevronDown,
  X,
  Save,
  LogOut,
  Clock,
  MapPin,
  Film,
  Layers,
  ArrowUpRight,
  Lock,
  Eye,
  Info,
  TrendingUp,
  Percent,
  Sliders
} from "lucide-react";
import { api, money, formatDisplayDate, toDateKey } from "../api";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";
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
    confirmed: { cls: "badge-success", label: "Confirmed" },
    cancelled: { cls: "badge-error", label: "Cancelled" },
    pending: { cls: "badge-warning", label: "Pending" },
    paid: { cls: "badge-success", label: "Paid" },
    active: { cls: "badge-success", label: "Active" },
    inactive: { cls: "badge-error", label: "Inactive" },
    approved: { cls: "badge-success", label: "Approved" },
    rejected: { cls: "badge-error", label: "Rejected" },
    scheduled: { cls: "badge-success", label: "Scheduled" }
  };
  const v = map[status] || { cls: "badge-neutral", label: status || "—" };
  return <span className={`role-tag ${v.cls}`}>{v.label}</span>;
};

// ─── NAV ITEMS ────────────────────────────────────────────────────────────────
const NAV = [
  { id: "overview", path: "/owner", label: "Overview", icon: LayoutDashboard },
  { id: "theatres", path: "/owner/theatres", label: "My Theatres", icon: Building2 },
  { id: "screens", path: "/owner/screens", label: "Screens & Layouts", icon: Tv },
  { id: "shows", path: "/owner/shows", label: "Show Management", icon: Calendar },
  { id: "bookings", path: "/owner/bookings", label: "Bookings", icon: Ticket },
  { id: "revenue", path: "/owner/revenue", label: "Revenue & Earnings", icon: TrendingUp },
  { id: "settlements", path: "/owner/settlements", label: "Settlements & Dues", icon: CreditCard },
  { id: "profile", path: "/owner/profile", label: "Profile & Settings", icon: User }
];

export default function OwnerDashboard() {
  const { user, logout } = useAuth();
  const { showToast } = useToast();
  const routerNavigate = useNavigate();
  const location = useLocation();

  // Synchronize active section directly with URL pathname (handles refresh & back/forward)
  const normalizedPath = location.pathname.replace(/\/+$/, "") || "/owner";
  const matchedNav = NAV.find((n) => n.path === normalizedPath);
  const section = matchedNav ? matchedNav.id : "overview";

  // Core Data
  const [loading, setLoading] = useState(true);
  const [theatres, setTheatres] = useState([]);
  const [shows, setShows] = useState([]);
  const [movies, setMovies] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [theatreBreakdown, setTheatreBreakdown] = useState([]);
  const [earnings, setEarnings] = useState(null);
  const [payouts, setPayouts] = useState([]);

  // Selected theatre for Screen Management
  const [selectedTheatreId, setSelectedTheatreId] = useState("");

  const loadAllData = useCallback(async () => {
    setLoading(true);
    try {
      const [tRes, mRes, sRes, bRes, eRes, pRes] = await Promise.all([
        api("/theatres/mine"),
        api("/movies"),
        api("/shows?includePending=true"),
        api("/bookings/owner"),
        api("/bookings/owner/earnings"),
        api("/bookings/payouts")
      ]);

      const myTheatres = tRes.theatres || [];
      setTheatres(myTheatres);
      setMovies(mRes.movies || []);

      const myTheatreIds = new Set(myTheatres.map((t) => t._id));
      const myShows = (sRes.shows || []).filter(
        (s) => s.theatre && myTheatreIds.has(s.theatre._id)
      );
      setShows(myShows);
      setBookings(bRes.bookings || []);
      setTheatreBreakdown(bRes.theatreBreakdown || []);
      setEarnings(eRes);
      setPayouts(pRes.payouts || []);

      if (myTheatres.length > 0 && !selectedTheatreId) {
        setSelectedTheatreId(myTheatres[0]._id);
      }
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setLoading(false);
    }
  }, [selectedTheatreId, showToast]);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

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

  const currentTheatreForScreens = useMemo(() => {
    return theatres.find((t) => t._id === selectedTheatreId) || theatres[0] || null;
  }, [theatres, selectedTheatreId]);

  return (
    <div className="panel-shell">
      {/* ── Top Navbar ── */}
      <header className="panel-topbar">
        <div className="panel-topbar-header">
          <div className="panel-brand-group">
            <div className="panel-brand-icon" style={{ background: "linear-gradient(135deg, #f59e0b, #d97706)" }}>
              🎬
            </div>
            <div>
              <div className="panel-brand-title">CinemaTix Owner Portal</div>
              <div style={{ fontSize: "11px", color: "var(--text-muted, #94a3b8)" }}>
                Manage Theatres ({theatres.length}/3), Shows & Bookings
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
                  background: "linear-gradient(135deg, #f59e0b, #d97706)",
                  color: "#fff",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  fontWeight: 800,
                  fontSize: "0.9rem"
                }}
              >
                {user?.name?.[0]?.toUpperCase() || "O"}
              </div>
              <div style={{ lineHeight: 1.2 }}>
                <div style={{ fontSize: "13px", fontWeight: 700, color: "var(--text-main)" }}>
                  {user?.name || "Theatre Owner"}
                </div>
                <span className="role-tag owner" style={{ fontSize: "0.65rem" }}>
                  <Building2 size={10} style={{ marginRight: 2 }} />
                  Theatre Owner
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
              {id === "theatres" && (
                <span
                  style={{
                    fontSize: "10px",
                    background: theatres.length >= 3 ? "rgba(239, 68, 68, 0.2)" : "rgba(245, 158, 11, 0.2)",
                    color: theatres.length >= 3 ? "#fca5a5" : "#fbbf24",
                    padding: "1px 6px",
                    borderRadius: "10px",
                    fontWeight: 700
                  }}
                >
                  {theatres.length}/3
                </span>
              )}
              {id === "bookings" && bookings.length > 0 && (
                <span
                  style={{
                    fontSize: "10px",
                    background: "rgba(59, 130, 246, 0.2)",
                    color: "#93c5fd",
                    padding: "1px 6px",
                    borderRadius: "10px",
                    fontWeight: 700
                  }}
                >
                  {bookings.length}
                </span>
              )}
            </button>
          ))}
        </nav>
      </header>

      {/* ── Main content area ── */}
      <main className="panel-main">
        <div className="admin-content" style={{ padding: 0 }}>
          {section === "overview" && (
            <SectionOverview
              theatres={theatres}
              shows={shows}
              bookings={bookings}
              earnings={earnings}
              loading={loading}
              refresh={loadAllData}
              onNavigate={navigate}
            />
          )}

          {section === "theatres" && (
            <SectionTheatres
              theatres={theatres}
              loading={loading}
              refresh={loadAllData}
              onManageScreens={(theatreId) => {
                setSelectedTheatreId(theatreId);
                navigate("screens");
              }}
              showToast={showToast}
            />
          )}

          {section === "screens" && (
            <SectionScreens
              theatres={theatres}
              selectedTheatre={currentTheatreForScreens}
              onSelectTheatre={setSelectedTheatreId}
              refresh={loadAllData}
              showToast={showToast}
            />
          )}

          {section === "shows" && (
            <SectionShows
              theatres={theatres}
              movies={movies}
              shows={shows}
              refresh={loadAllData}
              showToast={showToast}
            />
          )}

          {section === "bookings" && (
            <SectionBookings
              theatres={theatres}
              bookings={bookings}
              theatreBreakdown={theatreBreakdown}
              loading={loading}
              refresh={loadAllData}
              showToast={showToast}
            />
          )}

          {section === "revenue" && (
            <SectionRevenue
              earnings={earnings}
              theatres={theatres}
              bookings={bookings}
              refresh={loadAllData}
            />
          )}

          {section === "settlements" && (
            <SectionSettlements
              earnings={earnings}
              payouts={payouts}
              refresh={loadAllData}
            />
          )}

          {section === "profile" && (
            <SectionProfile
              onNavigate={navigate}
              onLogout={handleLogout}
              roleStats={{
                theatres: theatres.length,
                shows: shows.length,
                bookings: bookings.length
              }}
            />
          )}
        </div>
      </main>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SUB-COMPONENT: STAT CARD
// ═══════════════════════════════════════════════════════════════════
function StatCard({ label, value, icon: Icon, color, sub }) {
  const colorMap = {
    amber: "#f59e0b",
    green: "#22c55e",
    blue: "#3b82f6",
    purple: "#8b5cf6",
    red: "var(--red-primary)",
    cyan: "#06b6d4"
  };
  const c = colorMap[color] || colorMap.amber;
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

// ═══════════════════════════════════════════════════════════════════
// SECTION 1: OVERVIEW / DASHBOARD
// ═══════════════════════════════════════════════════════════════════
function SectionOverview({ theatres, shows, bookings, earnings, loading, refresh, onNavigate }) {
  if (loading) {
    return (
      <div className="admin-loading">
        <RefreshCw size={28} className="spin" />
        <span>Loading cinema performance metrics…</span>
      </div>
    );
  }

  const totalScreens = theatres.reduce((acc, t) => acc + (t.screens?.length || 0), 0);
  const pendingTheatres = theatres.filter((t) => t.approvalStatus === "pending");
  const recentBookings = bookings.slice(0, 6);

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>Owner Dashboard Overview</h2>
          <p className="admin-section-sub">
            Real-time operations, ticket sales and cinema performance
          </p>
        </div>
        <button className="btn btn-sm btn-secondary" onClick={refresh}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Pending Theatres Warning Banner */}
      {pendingTheatres.length > 0 && (
        <div
          className="admin-alert-card"
          style={{
            borderColor: "rgba(245, 158, 11, 0.4)",
            background: "rgba(245, 158, 11, 0.08)"
          }}
        >
          <div className="admin-alert-header">
            <AlertCircle size={20} style={{ color: "#f59e0b" }} />
            <div>
              <strong style={{ color: "#fbbf24" }}>
                {pendingTheatres.length} theatre(s) pending Administrator approval
              </strong>
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: 2 }}>
                Newly registered theatres remain hidden from customers until verified by the platform admin.
              </div>
            </div>
            <button
              className="btn btn-sm btn-secondary"
              style={{ marginLeft: "auto" }}
              onClick={() => onNavigate("theatres")}
            >
              View Theatres <ChevronRight size={14} />
            </button>
          </div>
        </div>
      )}

      {/* Metrics Cards */}
      <div className="admin-stats-grid">
        <StatCard label="My Theatres" value={theatres.length} icon={Building2} color="amber" />
        <StatCard label="Total Screens" value={totalScreens} icon={Tv} color="purple" />
        <StatCard label="Scheduled Shows" value={shows.length} icon={Calendar} color="blue" />
        <StatCard label="Total Bookings" value={bookings.length} icon={Ticket} color="cyan" />
        <StatCard
          label="Tickets Sold"
          value={earnings?.ticketsSold || 0}
          icon={Ticket}
          color="green"
        />
        <StatCard
          label="Gross Ticket Sales"
          value={money(earnings?.grossSales || 0)}
          icon={DollarSign}
          color="blue"
        />
        <StatCard
          label="Net Owner Earnings"
          value={money(earnings?.netEarnings || earnings?.totalEarned || 0)}
          icon={TrendingUp}
          color="green"
          sub="After commission"
        />
        <StatCard
          label="Pending Settlements"
          value={money(earnings?.pendingPayout || 0)}
          icon={CreditCard}
          color={earnings?.pendingPayout > 0 ? "amber" : "green"}
          sub={earnings?.pendingPayout > 0 ? "Awaiting payout" : "All settled"}
        />
      </div>

      {/* Quick Action Buttons */}
      <div className="admin-quick-actions">
        {[
          { label: "Add Theatre", icon: Building2, id: "theatres", color: "#f59e0b" },
          { label: "Configure Screens", icon: Tv, id: "screens", color: "#8b5cf6" },
          { label: "Schedule Show", icon: Calendar, id: "shows", color: "#3b82f6" },
          { label: "View Payouts", icon: CreditCard, id: "settlements", color: "#22c55e" }
        ].map(({ label, icon: Icon, id, color }) => (
          <button
            key={id}
            className="admin-quick-btn"
            onClick={() => onNavigate(id)}
            style={{ "--qa-color": color }}
          >
            <Icon size={18} />
            <span>{label}</span>
            <ArrowUpRight size={14} style={{ opacity: 0.5 }} />
          </button>
        ))}
      </div>

      {/* 7-Day Performance Bar Chart */}
      {earnings?.last7Days && earnings.last7Days.length > 0 && (
        <div className="admin-card" style={{ marginBottom: "1.5rem" }}>
          <div className="admin-card-header">
            <h3 className="admin-card-title">
              <TrendingUp size={16} /> Last 7 Days Earnings Trend
            </h3>
            <span style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
              Net earnings per day
            </span>
          </div>
          <div className="revenue-bar-list">
            {earnings.last7Days.map((d) => {
              const maxVal = Math.max(1, ...earnings.last7Days.map((item) => item.amount));
              const pct = Math.max(6, Math.round((d.amount / maxVal) * 100));
              return (
                <div key={d.date} className="revenue-bar-row">
                  <span className="revenue-bar-label">{d.date}</span>
                  <div className="revenue-bar-track">
                    <div className="revenue-bar-fill" style={{ width: `${pct}%` }} />
                  </div>
                  <span className="revenue-bar-val">{money(d.amount)}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Recent Bookings Table */}
      <div className="admin-card">
        <div className="admin-card-header">
          <h3 className="admin-card-title">
            <Ticket size={16} /> Recent Ticket Bookings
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
                <th>Theatre & Screen</th>
                <th>Seats</th>
                <th>Total Paid</th>
                <th>Your Share</th>
                <th>Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {recentBookings.length === 0 && (
                <tr>
                  <td colSpan={9} className="td-empty">
                    No bookings recorded for your theatres yet.
                  </td>
                </tr>
              )}
              {recentBookings.map((b) => (
                <tr key={b._id}>
                  <td className="td-mono">{b.bookingId || b._id.slice(-6).toUpperCase()}</td>
                  <td>{b.user?.name || "—"}</td>
                  <td style={{ fontWeight: 600 }}>{b.show?.movie?.title || "—"}</td>
                  <td style={{ fontSize: "0.82rem" }}>
                    {b.theatre?.name || "—"} · {b.show?.screenName || "Screen"}
                  </td>
                  <td style={{ fontSize: "0.78rem" }}>{b.seats?.join(", ") || "—"}</td>
                  <td>{money(b.totalAmount)}</td>
                  <td style={{ color: "#22c55e", fontWeight: 700 }}>{money(b.ownerAmount)}</td>
                  <td>
                    <StatusBadge status={b.bookingStatus} />
                  </td>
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
// SECTION 2: MY THEATRES
// ═══════════════════════════════════════════════════════════════════
function SectionTheatres({ theatres, loading, refresh, onManageScreens, showToast }) {
  const [showAddForm, setShowAddForm] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Form states
  const [addForm, setAddForm] = useState({
    name: "",
    location: "",
    state: "Himachal Pradesh",
    district: "Shimla",
    city: "Shimla",
    address: "",
    image: "",
    screen1Name: "Screen 1",
    screen1Seats: 60,
    screen2Name: "Screen 2",
    screen2Seats: 80
  });

  const [editForm, setEditForm] = useState({
    name: "",
    location: "",
    state: "",
    district: "",
    city: "",
    address: "",
    image: "",
    status: "active"
  });

  const maxLimitReached = theatres.length >= 3;

  const handleAddTheatre = async (e) => {
    e.preventDefault();
    if (maxLimitReached) {
      showToast("Maximum limit reached: One owner can own at most 3 theatres.", "error");
      return;
    }
    setSaving(true);
    try {
      const screens = [
        {
          name: addForm.screen1Name.trim() || "Screen 1",
          totalSeats: Number(addForm.screen1Seats),
          screenType: "2D"
        },
        {
          name: addForm.screen2Name.trim() || "Screen 2",
          totalSeats: Number(addForm.screen2Seats),
          screenType: "3D"
        }
      ];

      const res = await api("/theatres", {
        method: "POST",
        body: {
          name: addForm.name,
          location: addForm.location,
          state: addForm.state,
          district: addForm.district,
          city: addForm.city,
          address: addForm.address,
          image: addForm.image,
          screens
        }
      });

      showToast(
        res.message || "Approval request sent to Admin! Your theatre will remain pending until Admin approves it.",
        "success"
      );
      setShowAddForm(false);
      setAddForm({
        name: "",
        location: "",
        state: "Himachal Pradesh",
        district: "Shimla",
        city: "Shimla",
        address: "",
        image: "",
        screen1Name: "Screen 1",
        screen1Seats: 60,
        screen2Name: "Screen 2",
        screen2Seats: 80
      });
      refresh();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (t) => {
    setEditingId(t._id);
    setEditForm({
      name: t.name || "",
      location: t.location || "",
      state: t.state || "Himachal Pradesh",
      district: t.district || "",
      city: t.city || "",
      address: t.address || "",
      image: t.image || "",
      status: t.status || "active"
    });
  };

  const handleSaveEdit = async (theatreId) => {
    setSaving(true);
    try {
      await api(`/theatres/${theatreId}`, {
        method: "PUT",
        body: editForm
      });
      showToast("Theatre details updated successfully", "success");
      setEditingId(null);
      refresh();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (theatreId) => {
    if (!window.confirm("Are you sure you want to delete this theatre? This cannot be undone.")) {
      return;
    }
    setDeletingId(theatreId);
    try {
      await api(`/theatres/${theatreId}`, { method: "DELETE" });
      showToast("Theatre deleted successfully", "success");
      refresh();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>My Theatres ({theatres.length} / 3 Max)</h2>
          <p className="admin-section-sub">
            Manage your registered cinema venues, locations and screens (maximum 3 theatres per owner)
          </p>
        </div>
        <button
          className="btn btn-sm btn-primary"
          disabled={maxLimitReached && !showAddForm}
          title={maxLimitReached ? "Maximum limit of 3 theatres reached" : "Register a new theatre"}
          onClick={() => {
            if (maxLimitReached && !showAddForm) {
              showToast("You have reached the maximum limit of 3 theatres.", "error");
              return;
            }
            setShowAddForm(!showAddForm);
          }}
        >
          <Plus size={14} /> {showAddForm ? "Cancel" : maxLimitReached ? "Limit Reached (3/3)" : "Add New Theatre"}
        </button>
      </div>

      {maxLimitReached && (
        <div
          className="admin-alert-card"
          style={{
            borderColor: "rgba(239, 68, 68, 0.4)",
            background: "rgba(239, 68, 68, 0.08)",
            marginBottom: "1.25rem"
          }}
        >
          <div className="admin-alert-header">
            <AlertCircle size={18} style={{ color: "#f87171" }} />
            <div>
              <strong style={{ color: "#fca5a5" }}>Maximum Theatre Limit Reached (3 / 3)</strong>
              <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: 2 }}>
                Each Theatre Owner can own a maximum of 3 theatres. Adding a fourth theatre is disabled.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Theatre Modal / Form */}
      {showAddForm && !maxLimitReached && (
        <div className="admin-card" style={{ marginBottom: "1.5rem" }}>
          <h3 className="admin-card-title">
            <Plus size={16} /> Register New Theatre
          </h3>
          <p style={{ fontSize: "0.84rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
            Note: Adding a theatre sends an approval request to the Admin. The theatre remains{" "}
            <strong>Pending Approval</strong> until Admin approves it.
          </p>
          <form onSubmit={handleAddTheatre} className="admin-form-grid">
            <div className="form-group">
              <label className="form-label">Theatre Name *</label>
              <input
                className="form-input"
                required
                placeholder="e.g. Cinepolis PVR Mall"
                value={addForm.name}
                onChange={(e) => setAddForm({ ...addForm, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Location / Area *</label>
              <input
                className="form-input"
                required
                placeholder="e.g. Mall Road, City Centre"
                value={addForm.location}
                onChange={(e) => setAddForm({ ...addForm, location: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">State *</label>
              <input
                className="form-input"
                required
                placeholder="e.g. Himachal Pradesh"
                value={addForm.state}
                onChange={(e) => setAddForm({ ...addForm, state: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">District *</label>
              <input
                className="form-input"
                required
                placeholder="e.g. Shimla"
                value={addForm.district}
                onChange={(e) => setAddForm({ ...addForm, district: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">City *</label>
              <input
                className="form-input"
                required
                placeholder="e.g. Shimla"
                value={addForm.city}
                onChange={(e) => setAddForm({ ...addForm, city: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Full Address</label>
              <input
                className="form-input"
                placeholder="e.g. 3rd Floor, Elante Mall, Industrial Area"
                value={addForm.address}
                onChange={(e) => setAddForm({ ...addForm, address: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ gridColumn: "1/-1" }}>
              <label className="form-label">Theatre Banner Image URL</label>
              <input
                className="form-input"
                placeholder="https://images.unsplash.com/... or hosted image URL"
                value={addForm.image}
                onChange={(e) => setAddForm({ ...addForm, image: e.target.value })}
              />
            </div>

            {/* Default Screens config */}
            <div className="form-group">
              <label className="form-label">Screen 1 Name</label>
              <input
                className="form-input"
                value={addForm.screen1Name}
                onChange={(e) => setAddForm({ ...addForm, screen1Name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Screen 1 Seats Capacity</label>
              <input
                className="form-input"
                type="number"
                min={10}
                max={500}
                value={addForm.screen1Seats}
                onChange={(e) => setAddForm({ ...addForm, screen1Seats: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Screen 2 Name</label>
              <input
                className="form-input"
                value={addForm.screen2Name}
                onChange={(e) => setAddForm({ ...addForm, screen2Name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Screen 2 Seats Capacity</label>
              <input
                className="form-input"
                type="number"
                min={10}
                max={500}
                value={addForm.screen2Seats}
                onChange={(e) => setAddForm({ ...addForm, screen2Seats: e.target.value })}
              />
            </div>

            <div className="form-group" style={{ gridColumn: "1/-1" }}>
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? <RefreshCw size={14} className="spin" /> : <Plus size={14} />} Register
                Theatre
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Theatres Grid */}
      <div className="theatre-card-grid">
        {theatres.length === 0 && !loading && (
          <div className="admin-card" style={{ gridColumn: "1/-1", textAlign: "center", padding: "40px" }}>
            <Building2 size={40} style={{ color: "var(--text-dim)", marginBottom: 12 }} />
            <h3 style={{ color: "#fff", marginBottom: 6 }}>No Theatres Registered Yet</h3>
            <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", marginBottom: 16 }}>
              Register your first cinema theatre to start scheduling shows and selling tickets.
            </p>
            <button className="btn btn-primary" onClick={() => setShowAddForm(true)}>
              <Plus size={14} /> Add Theatre
            </button>
          </div>
        )}

        {theatres.map((t) => {
          const isEditing = editingId === t._id;
          return (
            <div key={t._id} className="theatre-card">
              {/* Theatre Image */}
              {t.image ? (
                <img
                  src={t.image}
                  alt={t.name}
                  className="theatre-card-img"
                  onError={(e) => {
                    e.target.style.display = "none";
                  }}
                />
              ) : (
                <div className="theatre-card-img-placeholder">
                  <Building2 size={36} />
                </div>
              )}

              <div className="theatre-card-body">
                {isEditing ? (
                  <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
                    <div>
                      <label className="form-label">Name</label>
                      <input
                        className="form-input form-input-sm"
                        value={editForm.name}
                        onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="form-label">Location</label>
                      <input
                        className="form-input form-input-sm"
                        value={editForm.location}
                        onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="form-label">City</label>
                      <input
                        className="form-input form-input-sm"
                        value={editForm.city}
                        onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="form-label">Address</label>
                      <input
                        className="form-input form-input-sm"
                        value={editForm.address}
                        onChange={(e) => setEditForm({ ...editForm, address: e.target.value })}
                      />
                    </div>
                    <div>
                      <label className="form-label">Image URL</label>
                      <input
                        className="form-input form-input-sm"
                        value={editForm.image}
                        onChange={(e) => setEditForm({ ...editForm, image: e.target.value })}
                      />
                    </div>
                    <div className="btn-row" style={{ marginTop: 8 }}>
                      <button
                        className="btn btn-sm btn-success"
                        onClick={() => handleSaveEdit(t._id)}
                        disabled={saving}
                      >
                        {saving ? <RefreshCw size={12} className="spin" /> : <Save size={12} />} Save
                      </button>
                      <button
                        className="btn btn-sm btn-secondary"
                        onClick={() => setEditingId(null)}
                      >
                        <X size={12} /> Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="theatre-card-header">
                      <div className="theatre-card-title">{t.name}</div>
                      <div style={{ display: "flex", gap: 4, flexWrap: "wrap", justifyContent: "flex-end" }}>
                        <StatusBadge status={t.approvalStatus || "approved"} />
                        <StatusBadge status={t.status || "active"} />
                      </div>
                    </div>

                    <div className="theatre-card-meta">
                      <div className="theatre-card-meta-row">
                        <MapPin size={13} style={{ color: "var(--amber-accent)" }} />
                        <span>{t.location}, {t.city}</span>
                      </div>
                      {t.address && (
                        <div style={{ fontSize: "0.78rem", color: "var(--text-dim)" }}>
                          {t.address}
                        </div>
                      )}
                    </div>

                    {/* Screens summary */}
                    <div>
                      <div style={{ fontSize: "0.75rem", color: "var(--text-muted)", marginBottom: 4 }}>
                        SCREENS ({t.screens?.length || 0}):
                      </div>
                      <div className="theatre-card-screens">
                        {(t.screens || []).map((s) => (
                          <span key={s._id || s.name} className="screen-pill">
                            {s.name} ({s.totalSeats} seats · {s.screenType || "2D"})
                          </span>
                        ))}
                      </div>
                    </div>

                    {/* Action buttons */}
                    <div className="theatre-card-actions">
                      <button
                        className="btn btn-sm btn-primary"
                        onClick={() => onManageScreens(t._id)}
                      >
                        <Tv size={13} /> Manage Screens
                      </button>
                      <button
                        className="btn btn-sm btn-secondary"
                        onClick={() => startEdit(t)}
                      >
                        <Edit size={13} />
                      </button>
                      <button
                        className="btn btn-sm btn-danger"
                        disabled={deletingId === t._id}
                        onClick={() => handleDelete(t._id)}
                      >
                        {deletingId === t._id ? (
                          <RefreshCw size={13} className="spin" />
                        ) : (
                          <Trash2 size={13} />
                        )}
                      </button>
                    </div>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SECTION 3: SCREEN MANAGEMENT & SEATING LAYOUT
// ═══════════════════════════════════════════════════════════════════
function SectionScreens({ theatres, selectedTheatre, onSelectTheatre, refresh, showToast }) {
  const [selectedScreenId, setSelectedScreenId] = useState("");
  const [showAddScreen, setShowAddScreen] = useState(false);
  const [saving, setSaving] = useState(false);

  // New screen form
  const [screenForm, setScreenForm] = useState({
    name: "",
    totalSeats: 60,
    screenType: "2D",
    rows: 6,
    cols: 10,
    silverRows: "A, B",
    goldRows: "C, D",
    platinumRows: "E, F"
  });

  const screens = selectedTheatre?.screens || [];
  const currentScreen = screens.find((s) => s._id === selectedScreenId) || screens[0] || null;

  useEffect(() => {
    if (screens.length > 0 && !selectedScreenId) {
      setSelectedScreenId(screens[0]._id);
    }
  }, [screens, selectedScreenId]);

  const handleAddScreen = async (e) => {
    e.preventDefault();
    if (!selectedTheatre) {
      showToast("Please select a theatre first", "error");
      return;
    }
    setSaving(true);
    try {
      const rows = Number(screenForm.rows) || 6;
      const cols = Number(screenForm.cols) || 10;
      const totalSeats = rows * cols;

      const categories = [
        {
          name: "Silver",
          priceMultiplier: 1.0,
          rows: screenForm.silverRows.split(",").map((r) => r.trim().toUpperCase()).filter(Boolean)
        },
        {
          name: "Gold",
          priceMultiplier: 1.25,
          rows: screenForm.goldRows.split(",").map((r) => r.trim().toUpperCase()).filter(Boolean)
        },
        {
          name: "Platinum",
          priceMultiplier: 1.5,
          rows: screenForm.platinumRows.split(",").map((r) => r.trim().toUpperCase()).filter(Boolean)
        }
      ];

      await api(`/theatres/${selectedTheatre._id}/screens`, {
        method: "POST",
        body: {
          name: screenForm.name,
          totalSeats,
          screenType: screenForm.screenType,
          seatingLayout: { rows, cols },
          seatCategories: categories
        }
      });

      showToast(`Screen "${screenForm.name}" created successfully!`, "success");
      setShowAddScreen(false);
      setScreenForm({
        name: "",
        totalSeats: 60,
        screenType: "2D",
        rows: 6,
        cols: 10,
        silverRows: "A, B",
        goldRows: "C, D",
        platinumRows: "E, F"
      });
      refresh();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteScreen = async (screenId, screenName) => {
    if (!window.confirm(`Delete screen "${screenName}"? Active shows will block this.`)) return;
    try {
      await api(`/theatres/${selectedTheatre._id}/screens/${screenId}`, {
        method: "DELETE"
      });
      showToast(`Screen "${screenName}" removed`, "success");
      setSelectedScreenId("");
      refresh();
    } catch (err) {
      showToast(err.message, "error");
    }
  };

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>Screen & Layout Management</h2>
          <p className="admin-section-sub">
            Configure screen capacities, visual seating grids and pricing categories
          </p>
        </div>
        <div className="btn-row">
          <select
            className="form-input"
            style={{ width: "220px" }}
            value={selectedTheatre?._id || ""}
            onChange={(e) => onSelectTheatre(e.target.value)}
          >
            {theatres.map((t) => (
              <option key={t._id} value={t._id}>
                {t.name} ({t.city})
              </option>
            ))}
          </select>
          <button
            className="btn btn-sm btn-primary"
            onClick={() => setShowAddScreen(!showAddScreen)}
          >
            <Plus size={14} /> {showAddScreen ? "Cancel" : "Add Screen"}
          </button>
        </div>
      </div>

      {/* Add Screen Form */}
      {showAddScreen && (
        <div className="admin-card" style={{ marginBottom: "1.5rem" }}>
          <h3 className="admin-card-title">
            <Plus size={16} /> Add Screen to {selectedTheatre?.name}
          </h3>
          <form onSubmit={handleAddScreen} className="admin-form-grid">
            <div className="form-group">
              <label className="form-label">Screen Name *</label>
              <input
                className="form-input"
                required
                placeholder="e.g. Audi 1 (Dolby Atmos)"
                value={screenForm.name}
                onChange={(e) => setScreenForm({ ...screenForm, name: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Screen Type</label>
              <select
                className="form-input"
                value={screenForm.screenType}
                onChange={(e) => setScreenForm({ ...screenForm, screenType: e.target.value })}
              >
                <option value="2D">2D</option>
                <option value="3D">3D</option>
                <option value="IMAX">IMAX</option>
                <option value="4DX">4DX</option>
                <option value="Dolby Atmos">Dolby Atmos</option>
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">Seating Rows (Letters A, B, C…)</label>
              <input
                className="form-input"
                type="number"
                min={2}
                max={20}
                value={screenForm.rows}
                onChange={(e) => setScreenForm({ ...screenForm, rows: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Seats per Row (Columns 1..N)</label>
              <input
                className="form-input"
                type="number"
                min={4}
                max={25}
                value={screenForm.cols}
                onChange={(e) => setScreenForm({ ...screenForm, cols: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Silver Rows (1.0x price)</label>
              <input
                className="form-input"
                placeholder="A, B"
                value={screenForm.silverRows}
                onChange={(e) => setScreenForm({ ...screenForm, silverRows: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Gold Rows (1.25x price)</label>
              <input
                className="form-input"
                placeholder="C, D"
                value={screenForm.goldRows}
                onChange={(e) => setScreenForm({ ...screenForm, goldRows: e.target.value })}
              />
            </div>
            <div className="form-group">
              <label className="form-label">Platinum Rows (1.5x price)</label>
              <input
                className="form-input"
                placeholder="E, F"
                value={screenForm.platinumRows}
                onChange={(e) => setScreenForm({ ...screenForm, platinumRows: e.target.value })}
              />
            </div>
            <div className="form-group" style={{ display: "flex", alignItems: "flex-end" }}>
              <div style={{ fontSize: "0.85rem", color: "var(--text-muted)" }}>
                Calculated Total:{" "}
                <strong style={{ color: "#fff" }}>
                  {(Number(screenForm.rows) || 0) * (Number(screenForm.cols) || 0)} seats
                </strong>
              </div>
            </div>
            <div className="form-group" style={{ gridColumn: "1/-1" }}>
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? <RefreshCw size={14} className="spin" /> : <Plus size={14} />} Save Screen
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Screen Selector Tabs */}
      <div className="admin-tabs" style={{ marginBottom: "1.5rem" }}>
        {screens.map((s) => (
          <button
            key={s._id}
            className={`admin-tab-btn ${currentScreen?._id === s._id ? "active" : ""}`}
            onClick={() => setSelectedScreenId(s._id)}
          >
            {s.name} ({s.totalSeats} seats)
          </button>
        ))}
      </div>

      {/* Screen Detail Card & Visual Layout Preview */}
      {currentScreen ? (
        <div className="admin-card">
          <div className="admin-card-header">
            <div>
              <h3 className="admin-card-title" style={{ fontSize: "1.2rem" }}>
                {currentScreen.name}
              </h3>
              <div style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginTop: 2 }}>
                Format: <strong style={{ color: "var(--amber-accent)" }}>{currentScreen.screenType || "2D"}</strong> ·{" "}
                Capacity: <strong style={{ color: "#fff" }}>{currentScreen.totalSeats} seats</strong>
              </div>
            </div>
            <button
              className="btn btn-sm btn-danger"
              onClick={() => handleDeleteScreen(currentScreen._id, currentScreen.name)}
            >
              <Trash2 size={13} /> Remove Screen
            </button>
          </div>

          {/* Visual Seat Preview */}
          <div className="seat-preview-container">
            <div className="seat-preview-screen" />

            <div className="seat-preview-rows">
              {(() => {
                const rowsCount = currentScreen.seatingLayout?.rows || Math.ceil(currentScreen.totalSeats / 10);
                const colsCount = currentScreen.seatingLayout?.cols || 10;
                const rows = [];

                for (let r = 0; r < rowsCount; r++) {
                  const rowLetter = String.fromCharCode(65 + r);

                  // Determine category of this row
                  let catCls = "cat-silver";
                  const cats = currentScreen.seatCategories || [];
                  for (const cat of cats) {
                    if (cat.rows && cat.rows.includes(rowLetter)) {
                      if (cat.name.toLowerCase().includes("gold")) catCls = "cat-gold";
                      if (cat.name.toLowerCase().includes("platinum")) catCls = "cat-platinum";
                    }
                  }

                  const dots = [];
                  for (let c = 1; c <= colsCount; c++) {
                    dots.push(
                      <div key={`${rowLetter}${c}`} className={`seat-dot ${catCls}`}>
                        {c}
                      </div>
                    );
                  }

                  rows.push(
                    <div key={rowLetter} className="seat-preview-row">
                      <span className="seat-row-label">{rowLetter}</span>
                      <div className="seat-preview-cols">{dots}</div>
                      <span className="seat-row-label">{rowLetter}</span>
                    </div>
                  );
                }
                return rows;
              })()}
            </div>

            {/* Category Legend */}
            <div className="seat-cat-legend">
              <div className="cat-legend-item">
                <div className="cat-legend-color" style={{ background: "rgba(148, 163, 184, 0.4)", border: "1px solid #94a3b8" }} />
                <span>Silver (Standard)</span>
              </div>
              <div className="cat-legend-item">
                <div className="cat-legend-color" style={{ background: "rgba(245, 158, 11, 0.5)", border: "1px solid #f59e0b" }} />
                <span>Gold (Premium 1.25x)</span>
              </div>
              <div className="cat-legend-item">
                <div className="cat-legend-color" style={{ background: "rgba(168, 85, 247, 0.5)", border: "1px solid #a855f7" }} />
                <span>Platinum (VIP 1.5x)</span>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="admin-card" style={{ textAlign: "center", padding: "40px" }}>
          <Tv size={36} style={{ color: "var(--text-dim)", marginBottom: 12 }} />
          <h3 style={{ color: "#fff", marginBottom: 6 }}>No Screens Configured</h3>
          <p style={{ color: "var(--text-muted)", fontSize: "0.88rem", marginBottom: 16 }}>
            Add screens to {selectedTheatre?.name} to configure layouts and schedule shows.
          </p>
          <button className="btn btn-primary" onClick={() => setShowAddScreen(true)}>
            <Plus size={14} /> Add Screen
          </button>
        </div>
      )}
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SECTION 4: SHOW MANAGEMENT
// ═══════════════════════════════════════════════════════════════════
function SectionShows({ theatres, movies, shows, refresh, showToast }) {
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingShowId, setEditingShowId] = useState(null);
  const [saving, setSaving] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  // Filters
  const [filterTheatre, setFilterTheatre] = useState("");
  const [filterDate, setFilterDate] = useState("");

  // New Show Form
  const [form, setForm] = useState({
    movie: "",
    theatre: "",
    screenName: "",
    date: toDateKey(new Date()),
    time: "10:00 AM",
    price: 250
  });

  // Edit Show Form
  const [editForm, setEditForm] = useState({
    movie: "",
    screenName: "",
    date: "",
    time: "",
    price: 250
  });

  // Synchronize default theatre & screen in add form
  useEffect(() => {
    if (theatres.length > 0 && !form.theatre) {
      const t = theatres[0];
      setForm((prev) => ({
        ...prev,
        theatre: t._id,
        screenName: t.screens?.[0]?.name || "Screen 1"
      }));
    }
  }, [theatres, form.theatre]);

  // When theatre changes in form, update available screens
  const availableScreens = useMemo(() => {
    const t = theatres.find((item) => item._id === form.theatre);
    return t?.screens || [];
  }, [theatres, form.theatre]);

  const handleCreateShow = async (e) => {
    e.preventDefault();
    if (!form.movie || !form.theatre || !form.screenName) {
      showToast("Movie, theatre, and screen are required", "error");
      return;
    }

    setSaving(true);
    try {
      await api("/shows", {
        method: "POST",
        body: {
          movie: form.movie,
          theatre: form.theatre,
          screenName: form.screenName,
          date: form.date,
          time: form.time,
          price: Number(form.price)
        }
      });

      showToast("Show scheduled successfully!", "success");
      setShowAddModal(false);
      refresh();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const startEdit = (s) => {
    setEditingShowId(s._id);
    setEditForm({
      movie: s.movie?._id || "",
      screenName: s.screenName || "",
      date: s.date || "",
      time: s.time || "",
      price: s.price || 250
    });
  };

  const handleSaveEdit = async (showId) => {
    setSaving(true);
    try {
      await api(`/shows/${showId}`, {
        method: "PUT",
        body: {
          movie: editForm.movie,
          screenName: editForm.screenName,
          date: editForm.date,
          time: editForm.time,
          price: Number(editForm.price)
        }
      });
      showToast("Show updated successfully", "success");
      setEditingShowId(null);
      refresh();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteShow = async (showId) => {
    if (!window.confirm("Cancel and delete this show? Any active seat bookings will be affected.")) {
      return;
    }
    setDeletingId(showId);
    try {
      await api(`/shows/${showId}`, { method: "DELETE" });
      showToast("Show removed successfully", "success");
      refresh();
    } catch (err) {
      showToast(err.message, "error");
    } finally {
      setDeletingId(null);
    }
  };

  const filteredShows = shows.filter((s) => {
    if (filterTheatre && s.theatre?._id !== filterTheatre) return false;
    if (filterDate && s.date !== filterDate) return false;
    return true;
  });

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>Show Management</h2>
          <p className="admin-section-sub">
            Schedule movies, assign screens, set ticket prices and prevent timing overlaps
          </p>
        </div>
        <button
          className="btn btn-sm btn-primary"
          onClick={() => setShowAddModal(!showAddModal)}
        >
          <Plus size={14} /> {showAddModal ? "Cancel" : "Schedule Show"}
        </button>
      </div>

      {/* Schedule Show Form */}
      {showAddModal && (
        <div className="admin-card" style={{ marginBottom: "1.5rem" }}>
          <h3 className="admin-card-title">
            <Calendar size={16} /> Schedule Movie Show
          </h3>
          <p style={{ fontSize: "0.82rem", color: "var(--text-muted)", marginBottom: "1rem" }}>
            The system automatically prevents conflicting or overlapping shows on the same screen.
          </p>
          <form onSubmit={handleCreateShow} className="admin-form-grid">
            <div className="form-group">
              <label className="form-label">Select Movie *</label>
              <select
                className="form-input"
                required
                value={form.movie}
                onChange={(e) => setForm({ ...form, movie: e.target.value })}
              >
                <option value="">— Select Movie —</option>
                {movies.map((m) => (
                  <option key={m._id} value={m._id}>
                    {m.title} ({m.duration || "2h"})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Theatre *</label>
              <select
                className="form-input"
                required
                value={form.theatre}
                onChange={(e) => {
                  const tId = e.target.value;
                  const targetTheatre = theatres.find((t) => t._id === tId);
                  setForm({
                    ...form,
                    theatre: tId,
                    screenName: targetTheatre?.screens?.[0]?.name || "Screen 1"
                  });
                }}
              >
                {theatres.map((t) => (
                  <option key={t._id} value={t._id}>
                    {t.name} ({t.city})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Screen *</label>
              <select
                className="form-input"
                required
                value={form.screenName}
                onChange={(e) => setForm({ ...form, screenName: e.target.value })}
              >
                {availableScreens.map((s) => (
                  <option key={s._id || s.name} value={s.name}>
                    {s.name} ({s.totalSeats} seats · {s.screenType || "2D"})
                  </option>
                ))}
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Show Date *</label>
              <input
                className="form-input"
                type="date"
                required
                min={toDateKey(new Date())}
                value={form.date}
                onChange={(e) => setForm({ ...form, date: e.target.value })}
              />
            </div>

            <div className="form-group">
              <label className="form-label">Show Timing *</label>
              <select
                className="form-input"
                value={form.time}
                onChange={(e) => setForm({ ...form, time: e.target.value })}
              >
                <option value="10:00 AM">10:00 AM (Morning)</option>
                <option value="01:15 PM">01:15 PM (Matinee)</option>
                <option value="04:30 PM">04:30 PM (Evening)</option>
                <option value="07:45 PM">07:45 PM (Prime)</option>
                <option value="10:45 PM">10:45 PM (Night)</option>
              </select>
            </div>

            <div className="form-group">
              <label className="form-label">Base Ticket Price (₹) *</label>
              <input
                className="form-input"
                type="number"
                min={50}
                max={2500}
                required
                value={form.price}
                onChange={(e) => setForm({ ...form, price: e.target.value })}
              />
            </div>

            <div className="form-group" style={{ gridColumn: "1/-1" }}>
              <button className="btn btn-primary" type="submit" disabled={saving}>
                {saving ? <RefreshCw size={14} className="spin" /> : <Plus size={14} />} Schedule
                Show
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Filters bar */}
      <div className="admin-filters">
        <select
          className="form-input"
          value={filterTheatre}
          onChange={(e) => setFilterTheatre(e.target.value)}
        >
          <option value="">All Theatres ({theatres.length})</option>
          {theatres.map((t) => (
            <option key={t._id} value={t._id}>
              {t.name}
            </option>
          ))}
        </select>

        <input
          className="form-input"
          type="date"
          value={filterDate}
          onChange={(e) => setFilterDate(e.target.value)}
        />

        {(filterTheatre || filterDate) && (
          <button
            className="btn btn-sm btn-secondary"
            onClick={() => {
              setFilterTheatre("");
              setFilterDate("");
            }}
          >
            Clear Filters
          </button>
        )}
      </div>

      {/* Shows Table */}
      <div className="admin-card">
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Movie</th>
                <th>Theatre</th>
                <th>Screen</th>
                <th>Date & Time</th>
                <th>Ticket Price</th>
                <th>Booked / Total</th>
                <th>Status</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredShows.length === 0 && (
                <tr>
                  <td colSpan={8} className="td-empty">
                    No shows scheduled matching filters.
                  </td>
                </tr>
              )}
              {filteredShows.map((s) => {
                const isEditing = editingShowId === s._id;
                const bookedCount = (s.seats || []).filter((seat) => seat.status === "booked").length;
                const totalSeats = (s.seats || []).length;

                return isEditing ? (
                  <tr key={s._id} style={{ background: "#1a1f2e" }}>
                    <td>
                      <select
                        className="form-input form-input-sm"
                        value={editForm.movie}
                        onChange={(e) => setEditForm({ ...editForm, movie: e.target.value })}
                      >
                        {movies.map((m) => (
                          <option key={m._id} value={m._id}>
                            {m.title}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td>{s.theatre?.name}</td>
                    <td>
                      <input
                        className="form-input form-input-sm"
                        value={editForm.screenName}
                        onChange={(e) => setEditForm({ ...editForm, screenName: e.target.value })}
                      />
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: 4 }}>
                        <input
                          className="form-input form-input-sm"
                          type="date"
                          value={editForm.date}
                          onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
                        />
                        <input
                          className="form-input form-input-sm"
                          value={editForm.time}
                          onChange={(e) => setEditForm({ ...editForm, time: e.target.value })}
                        />
                      </div>
                    </td>
                    <td>
                      <input
                        className="form-input form-input-sm"
                        type="number"
                        min={50}
                        style={{ width: 80 }}
                        value={editForm.price}
                        onChange={(e) => setEditForm({ ...editForm, price: e.target.value })}
                      />
                    </td>
                    <td>
                      {bookedCount} / {totalSeats}
                    </td>
                    <td>
                      <StatusBadge status="scheduled" />
                    </td>
                    <td>
                      <div className="btn-row">
                        <button
                          className="btn btn-sm btn-success"
                          disabled={saving}
                          onClick={() => handleSaveEdit(s._id)}
                        >
                          {saving ? <RefreshCw size={12} className="spin" /> : <Save size={12} />}
                        </button>
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => setEditingShowId(null)}
                        >
                          <X size={12} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ) : (
                  <tr key={s._id}>
                    <td>
                      <div style={{ fontWeight: 600 }}>{s.movie?.title || "Untitled"}</div>
                      <span style={{ fontSize: "0.74rem", color: "var(--text-dim)" }}>
                        {s.movie?.duration || "2h 15m"}
                      </span>
                    </td>
                    <td style={{ fontSize: "0.82rem" }}>{s.theatre?.name}</td>
                    <td>{s.screenName}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{s.date}</div>
                      <div style={{ fontSize: "0.78rem", color: "var(--amber-accent)" }}>
                        {s.time}
                      </div>
                    </td>
                    <td style={{ fontWeight: 700 }}>₹{s.price}</td>
                    <td>
                      <span
                        style={{
                          color: bookedCount > 0 ? "var(--green-accent)" : "inherit",
                          fontWeight: bookedCount > 0 ? 700 : 400
                        }}
                      >
                        {bookedCount}
                      </span>{" "}
                      / {totalSeats} seats
                    </td>
                    <td>
                      <StatusBadge status="scheduled" />
                    </td>
                    <td>
                      <div className="btn-row">
                        <button
                          className="btn btn-sm btn-secondary"
                          onClick={() => startEdit(s)}
                        >
                          <Edit size={12} />
                        </button>
                        <button
                          className="btn btn-sm btn-danger"
                          disabled={deletingId === s._id}
                          onClick={() => handleDeleteShow(s._id)}
                        >
                          {deletingId === s._id ? (
                            <RefreshCw size={12} className="spin" />
                          ) : (
                            <Trash2 size={12} />
                          )}
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ═══════════════════════════════════════════════════════════════════
// SECTION 5: BOOKING MANAGEMENT
// ═══════════════════════════════════════════════════════════════════
function SectionBookings({ theatres, bookings, theatreBreakdown = [], loading, refresh, showToast }) {
  const [search, setSearch] = useState("");
  const [filterTheatre, setFilterTheatre] = useState("");
  const [filterStatus, setFilterStatus] = useState("");
  const [expandedId, setExpandedId] = useState(null);

  // Compute theatre summary directly or use backend theatreBreakdown
  const perTheatreSummary = useMemo(() => {
    if (theatreBreakdown && theatreBreakdown.length > 0) {
      return theatreBreakdown;
    }
    return theatres.map((t) => {
      const tBookings = bookings.filter((b) => (b.theatre?._id || b.theatre) === t._id);
      const confirmed = tBookings.filter((b) => b.bookingStatus === "confirmed");
      return {
        theatreId: t._id,
        theatreName: t.name,
        location: t.location || "",
        city: t.city || "",
        totalBookings: tBookings.length,
        confirmedBookings: confirmed.length,
        totalSeats: confirmed.reduce((sum, b) => sum + (b.seats?.length || 0), 0),
        totalRevenue: confirmed.reduce((sum, b) => sum + (b.totalAmount || 0), 0)
      };
    });
  }, [theatreBreakdown, theatres, bookings]);

  const filtered = bookings.filter((b) => {
    if (filterTheatre && b.theatre?._id !== filterTheatre) return false;
    if (filterStatus && b.bookingStatus !== filterStatus) return false;
    if (search) {
      const q = search.toLowerCase();
      return (
        b.bookingId?.toLowerCase().includes(q) ||
        b.user?.name?.toLowerCase().includes(q) ||
        b.user?.email?.toLowerCase().includes(q) ||
        b.user?.phone?.toLowerCase().includes(q) ||
        b.show?.movie?.title?.toLowerCase().includes(q)
      );
    }
    return true;
  });

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>Bookings & Theatre Reservations</h2>
          <p className="admin-section-sub">
            Total bookings per theatre, customer details, and complete reservation records
          </p>
        </div>
        <button className="btn btn-sm btn-secondary" onClick={refresh}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Total Bookings for Each Theatre */}
      {perTheatreSummary.length > 0 && (
        <div style={{ marginBottom: "1.5rem" }}>
          <h3 style={{ fontSize: "0.95rem", fontWeight: 700, color: "#fff", marginBottom: "0.75rem", display: "flex", alignItems: "center", gap: 8 }}>
            <Building2 size={16} color="var(--amber-accent)" />
            Total Bookings by Theatre
            {filterTheatre && (
              <button
                className="btn btn-sm btn-secondary"
                style={{ marginLeft: "auto", fontSize: "11px", padding: "2px 8px" }}
                onClick={() => setFilterTheatre("")}
              >
                Show All Theatres
              </button>
            )}
          </h3>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))", gap: "14px" }}>
            {perTheatreSummary.map((tb) => {
              const isSelected = filterTheatre === tb.theatreId;
              return (
                <div
                  key={tb.theatreId}
                  onClick={() => setFilterTheatre(isSelected ? "" : tb.theatreId)}
                  style={{
                    background: isSelected ? "rgba(245, 158, 11, 0.12)" : "var(--bg-card)",
                    border: `1px solid ${isSelected ? "#f59e0b" : "var(--border-subtle)"}`,
                    borderRadius: "12px",
                    padding: "16px",
                    cursor: "pointer",
                    transition: "all 0.2s"
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 8 }}>
                    <div>
                      <div style={{ fontWeight: 700, color: "#fff", fontSize: "0.98rem" }}>{tb.theatreName}</div>
                      <div style={{ fontSize: "0.76rem", color: "var(--text-muted)" }}>
                        <MapPin size={11} style={{ display: "inline", marginRight: 3 }} />
                        {tb.city || tb.location}
                      </div>
                    </div>
                    <span
                      style={{
                        background: "rgba(59, 130, 246, 0.15)",
                        color: "#60a5fa",
                        fontSize: "12px",
                        fontWeight: 800,
                        padding: "3px 9px",
                        borderRadius: "20px"
                      }}
                    >
                      {tb.totalBookings} Bookings
                    </span>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: "8px", borderTop: "1px solid rgba(255,255,255,0.06)", paddingTop: "10px", marginTop: "6px", fontSize: "0.78rem" }}>
                    <div>
                      <div style={{ color: "var(--text-dim)" }}>Confirmed</div>
                      <div style={{ fontWeight: 700, color: "#4ade80" }}>{tb.confirmedBookings}</div>
                    </div>
                    <div>
                      <div style={{ color: "var(--text-dim)" }}>Seats Sold</div>
                      <div style={{ fontWeight: 700, color: "#fff" }}>{tb.totalSeats}</div>
                    </div>
                    <div>
                      <div style={{ color: "var(--text-dim)" }}>Gross Sales</div>
                      <div style={{ fontWeight: 700, color: "#fbbf24" }}>{money(tb.totalRevenue)}</div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="admin-filters">
        <div className="admin-search-wrap">
          <Search size={15} />
          <input
            className="form-input"
            placeholder="Search Booking ID, customer, movie…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>

        <select
          className="form-input"
          value={filterTheatre}
          onChange={(e) => setFilterTheatre(e.target.value)}
        >
          <option value="">All My Theatres</option>
          {theatres.map((t) => (
            <option key={t._id} value={t._id}>
              {t.name}
            </option>
          ))}
        </select>

        <select
          className="form-input"
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
        >
          <option value="">All Statuses</option>
          <option value="confirmed">Confirmed</option>
          <option value="cancelled">Cancelled</option>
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
                <th style={{ width: 24 }}></th>
                <th>Booking ID</th>
                <th>Customer</th>
                <th>Movie</th>
                <th>Theatre & Screen</th>
                <th>Seats</th>
                <th>Total Paid</th>
                <th>Owner Net Share</th>
                <th>Booking Status</th>
                <th>Payout Status</th>
                <th>Date</th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td colSpan={11} className="td-empty">
                    No bookings found matching filters.
                  </td>
                </tr>
              )}
              {filtered.map((b) => (
                <>
                  <tr
                    key={b._id}
                    style={{ cursor: "pointer" }}
                    onClick={() => setExpandedId(expandedId === b._id ? null : b._id)}
                  >
                    <td style={{ color: "var(--amber-accent)", fontSize: "0.75rem" }}>
                      {expandedId === b._id ? "▼" : "▶"}
                    </td>
                    <td className="td-mono">{b.bookingId || b._id.slice(-6).toUpperCase()}</td>
                    <td>
                      <div style={{ fontWeight: 600 }}>{b.user?.name || "Customer"}</div>
                      <div style={{ fontSize: "0.75rem", opacity: 0.7 }}>{b.user?.email || "—"}</div>
                      {b.user?.phone && <div style={{ fontSize: "0.72rem", opacity: 0.55 }}>📞 {b.user.phone}</div>}
                    </td>
                    <td style={{ fontWeight: 600 }}>{b.show?.movie?.title || "—"}</td>
                    <td style={{ fontSize: "0.82rem" }}>
                      {b.theatre?.name} · {b.show?.screenName || "Screen"}
                    </td>
                    <td style={{ fontSize: "0.78rem" }}>{b.seats?.join(", ") || "—"}</td>
                    <td>{money(b.totalAmount)}</td>
                    <td style={{ color: "#22c55e", fontWeight: 700 }}>{money(b.ownerAmount)}</td>
                    <td>
                      <StatusBadge status={b.bookingStatus} />
                    </td>
                    <td>
                      <StatusBadge status={b.ownerPayoutStatus || "pending"} />
                    </td>
                    <td style={{ fontSize: "0.78rem" }}>{fmtDate(b.createdAt)}</td>
                  </tr>

                  {/* Expanded Drill-down Detail Panel */}
                  {expandedId === b._id && (
                    <tr key={`${b._id}-detail`} style={{ background: "#12172a" }}>
                      <td colSpan={11}>
                        <div className="booking-detail-panel">
                          <div className="booking-detail-grid">
                            <div>
                              <strong>Booking Reference:</strong> <code>{b.bookingId}</code>
                            </div>
                            <div>
                              <strong>Database ID:</strong> <code>{b._id}</code>
                            </div>
                            <div>
                              <strong>Customer Phone:</strong> {b.user?.phone || "Not provided"}
                            </div>
                            <div>
                              <strong>Show Timing:</strong> {b.show?.date} @ {b.show?.time}
                            </div>
                            <div>
                              <strong>Screen Name:</strong> {b.show?.screenName || "Screen"}
                            </div>
                            <div>
                              <strong>Tickets Count:</strong> {b.seats?.length} seat(s)
                            </div>
                            <div>
                              <strong>Ticket Price:</strong> {money(b.ticketPrice)} per seat
                            </div>
                            <div>
                              <strong>Platform Commission:</strong> {b.platformFeePercent}% (
                              {money(b.platformFee)})
                            </div>
                            <div>
                              <strong>Net Owner Payout:</strong> {money(b.ownerAmount)}
                            </div>
                            <div>
                              <strong>Payment Method:</strong> {b.paymentDetails?.paymentMethod || "Razorpay"}
                            </div>
                            <div>
                              <strong>Transaction ID:</strong> {b.paymentDetails?.paymentId || "—"}
                            </div>
                            <div>
                              <strong>Booking Timestamp:</strong> {fmtDateTime(b.createdAt)}
                            </div>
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
// SECTION 6: REVENUE & EARNINGS
// ═══════════════════════════════════════════════════════════════════
function SectionRevenue({ earnings, theatres, bookings, refresh }) {
  const byTheatre = earnings?.byTheatre || [];

  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>Revenue & Earnings Reports</h2>
          <p className="admin-section-sub">
            Financial analytics, gross ticket sales, platform commission deductions and net revenue
          </p>
        </div>
        <button className="btn btn-sm btn-secondary" onClick={refresh}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Financial Overview Cards */}
      <div className="admin-stats-grid">
        <StatCard
          label="Gross Ticket Sales"
          value={money(earnings?.grossSales || 0)}
          icon={DollarSign}
          color="blue"
          sub="Customer payments total"
        />
        <StatCard
          label="Platform Deductions"
          value={money(earnings?.platformDeductions || 0)}
          icon={Percent}
          color="red"
          sub="Platform commission fee"
        />
        <StatCard
          label="Net Owner Earnings"
          value={money(earnings?.netEarnings || earnings?.totalEarned || 0)}
          icon={TrendingUp}
          color="green"
          sub="Your earned share"
        />
        <StatCard
          label="Pending Settlements"
          value={money(earnings?.pendingPayout || 0)}
          icon={CreditCard}
          color={earnings?.pendingPayout > 0 ? "amber" : "green"}
          sub="Awaiting admin transfer"
        />
      </div>

      {/* Formula Explanation Banner */}
      <div
        className="admin-card"
        style={{
          background: "linear-gradient(135deg, rgba(245, 158, 11, 0.08) 0%, rgba(34, 197, 94, 0.08) 100%)",
          borderColor: "rgba(245, 158, 11, 0.25)",
          marginBottom: "1.5rem"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap" }}>
          <Info size={18} style={{ color: "#f59e0b" }} />
          <span style={{ fontSize: "0.88rem", color: "var(--text-main)" }}>
            <strong>Earnings Calculation:</strong> Gross Ticket Sales ({money(earnings?.grossSales || 0)}) − Platform Commission ({money(earnings?.platformDeductions || 0)}) = <strong>Net Owner Earnings ({money(earnings?.netEarnings || earnings?.totalEarned || 0)})</strong>
          </span>
        </div>
      </div>

      {/* Theatre-wise revenue table */}
      <div className="admin-card">
        <h3 className="admin-card-title">
          <Building2 size={16} /> Theatre-Wise Revenue Breakdown
        </h3>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Theatre Venue</th>
                <th>Location & City</th>
                <th>Bookings Count</th>
                <th>Tickets Sold</th>
                <th>Gross Ticket Sales</th>
                <th>Platform Commission</th>
                <th>Net Owner Earnings</th>
              </tr>
            </thead>
            <tbody>
              {byTheatre.length === 0 && (
                <tr>
                  <td colSpan={7} className="td-empty">
                    No sales data recorded yet.
                  </td>
                </tr>
              )}
              {byTheatre.map((t) => (
                <tr key={t.theatreId}>
                  <td style={{ fontWeight: 600 }}>{t.name}</td>
                  <td style={{ fontSize: "0.82rem" }}>
                    {t.location} {t.city ? `· ${t.city}` : ""}
                  </td>
                  <td>{t.bookingsCount || 0}</td>
                  <td>{t.tickets || 0}</td>
                  <td style={{ fontWeight: 600 }}>{money(t.grossSales || 0)}</td>
                  <td style={{ color: "#e50914" }}>{money(t.platformDeductions || 0)}</td>
                  <td style={{ color: "#22c55e", fontWeight: 700 }}>
                    {money(t.netEarnings || t.amount || 0)}
                  </td>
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
// SECTION 7: SETTLEMENTS & PAYOUTS
// ═══════════════════════════════════════════════════════════════════
function SectionSettlements({ earnings, payouts, refresh }) {
  return (
    <div className="admin-section">
      <div className="admin-section-header">
        <div>
          <h2>Settlements & Payout Ledger</h2>
          <p className="admin-section-sub">
            Track pending earnings transfers and completed platform payouts
          </p>
        </div>
        <button className="btn btn-sm btn-secondary" onClick={refresh}>
          <RefreshCw size={14} /> Refresh
        </button>
      </div>

      {/* Settlements Summary Cards */}
      <div className="admin-stats-grid">
        <StatCard
          label="Total Settled (Paid Out)"
          value={money(earnings?.paidOut || 0)}
          icon={CheckCircle2}
          color="green"
          sub="Transferred to your bank"
        />
        <StatCard
          label="Pending Settlement Balance"
          value={money(earnings?.pendingPayout || 0)}
          icon={CreditCard}
          color={earnings?.pendingPayout > 0 ? "amber" : "green"}
          sub={earnings?.pendingPayout > 0 ? "Under admin review" : "Up to date"}
        />
        <StatCard
          label="Completed Payouts"
          value={payouts.length}
          icon={Layers}
          color="purple"
          sub="Total settlement batches"
        />
      </div>

      {/* Pending status banner */}
      {earnings?.pendingPayout > 0 && (
        <div
          className="admin-alert-card"
          style={{
            borderColor: "rgba(245, 158, 11, 0.4)",
            background: "rgba(245, 158, 11, 0.08)",
            marginBottom: "1.5rem"
          }}
        >
          <div className="admin-alert-header">
            <Clock size={20} style={{ color: "#f59e0b" }} />
            <div>
              <strong style={{ color: "#fbbf24" }}>
                You have {money(earnings.pendingPayout)} in pending ticket settlements
              </strong>
              <div style={{ fontSize: "0.8rem", color: "var(--text-muted)", marginTop: 2 }}>
                Platform administrators process settlements regularly. Once processed, transaction details will appear in the ledger below.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Payout Transaction History */}
      <div className="admin-card">
        <h3 className="admin-card-title">
          <CreditCard size={16} /> Completed Settlement Transactions ({payouts.length})
        </h3>
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>Payout Ref ID</th>
                <th>Amount</th>
                <th>Bookings Settled</th>
                <th>Bank Reference / UTR</th>
                <th>Notes</th>
                <th>Settled By Admin</th>
                <th>Date</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {payouts.length === 0 && (
                <tr>
                  <td colSpan={8} className="td-empty">
                    No payouts have been settled by administrators yet.
                  </td>
                </tr>
              )}
              {payouts.map((p) => (
                <tr key={p._id}>
                  <td className="td-mono">{p.payoutId || p._id.slice(-8).toUpperCase()}</td>
                  <td style={{ color: "#22c55e", fontWeight: 700, fontSize: "0.95rem" }}>
                    {money(p.amount)}
                  </td>
                  <td>{p.bookingsCount || 0} booking(s)</td>
                  <td className="td-mono" style={{ fontSize: "0.78rem" }}>
                    {p.reference || "NEFT Batch"}
                  </td>
                  <td style={{ fontSize: "0.82rem", maxWidth: 180 }}>{p.notes || "—"}</td>
                  <td style={{ fontSize: "0.82rem" }}>{p.settledBy?.name || "Admin"}</td>
                  <td style={{ fontSize: "0.78rem" }}>{fmtDate(p.createdAt)}</td>
                  <td>
                    <StatusBadge status={p.status || "completed"} />
                  </td>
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
// SECTION 8: PROFILE & SETTINGS
// ═══════════════════════════════════════════════════════════════════
function SectionProfile({ onNavigate, onLogout, roleStats }) {
  return (
    <ProfileView
      onNavigateSection={onNavigate}
      onLogout={onLogout}
      roleStats={roleStats}
    />
  );
}
