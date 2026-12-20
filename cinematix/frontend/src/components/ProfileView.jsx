import { useState, useEffect, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  User,
  Ticket,
  LogOut,
  Shield,
  Building2,
  Lock,
  Phone,
  MapPin,
  Mail,
  Edit,
  X,
  Check,
  CheckCircle2,
  AlertCircle,
  Calendar,
  MessageSquare,
  Eye,
  EyeOff,
  LayoutDashboard,
  Users
} from "lucide-react";
import { api, isShowCompleted } from "../api";
import { useAuth } from "../AuthContext";
import { useToast } from "../ToastContext";

/**
 * Shared My Profile view used consistently across Customer, Theatre Owner, and Admin accounts.
 */
export default function ProfileView({
  onNavigateSection,
  onLogout,
  roleStats
}) {
  const { user, updateProfile, logout } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const role = user?.role || "customer";
  const isOwner = role === "owner";
  const isAdmin = role === "admin";
  const isCustomer = role === "customer";

  const [activeTab, setActiveTab] = useState("profile");
  const [statusMessage, setStatusMessage] = useState(null);

  // Edit Profile Modal state
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [editForm, setEditForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    city: user?.city || "",
    theatreName: user?.theatreName || ""
  });
  const [editErrors, setEditErrors] = useState({});
  const [editApiError, setEditApiError] = useState("");
  const [savingProfile, setSavingProfile] = useState(false);

  // Security / Change Password state
  const [pwdForm, setPwdForm] = useState({
    currentPassword: "",
    password: "",
    confirmPassword: ""
  });
  const [showPwd, setShowPwd] = useState({
    current: false,
    next: false,
    confirm: false
  });
  const [pwdErrors, setPwdErrors] = useState({});
  const [pwdApiError, setPwdApiError] = useState("");
  const [savingPwd, setSavingPwd] = useState(false);

  const [bookingStats, setBookingStats] = useState({
    total: 0,
    upcoming: 0,
    past: 0
  });

  useEffect(() => {
    if (isCustomer) {
      api("/bookings/my")
        .then((data) => {
          const list = data.bookings || [];
          const upcoming = list.filter(
            (b) =>
              b.bookingStatus !== "cancelled" &&
              !b.isShowCompleted &&
              !isShowCompleted(b.show?.date, b.show?.time)
          ).length;
          setBookingStats({
            total: list.length,
            upcoming,
            past: list.length - upcoming
          });
        })
        .catch(() => {});
    }
  }, [isCustomer, user]);

  const openEditModal = useCallback(() => {
    setEditForm({
      name: user?.name || "",
      phone: user?.phone || "",
      city: user?.city || "",
      theatreName: user?.theatreName || ""
    });
    setEditErrors({});
    setEditApiError("");
    setIsEditOpen(true);
  }, [user]);

  const closeEditModal = useCallback(() => {
    if (savingProfile) return;
    setIsEditOpen(false);
    setEditErrors({});
    setEditApiError("");
  }, [savingProfile]);

  useEffect(() => {
    if (!isEditOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") closeEditModal();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isEditOpen, closeEditModal]);

  const validateEditForm = () => {
    const errors = {};
    const cleanName = editForm.name.trim();
    const cleanPhone = editForm.phone.trim();
    const cleanCity = editForm.city.trim();
    const cleanTheatre = editForm.theatreName.trim();

    if (!cleanName) {
      errors.name = "Full name is required";
    } else if (cleanName.length < 2) {
      errors.name = "Full name must be at least 2 characters";
    } else if (cleanName.length > 60) {
      errors.name = "Full name cannot exceed 60 characters";
    }

    if (cleanPhone) {
      const digitsOnly = cleanPhone.replace(/\D/g, "");
      if (!/^[+\d\s\-()]+$/.test(cleanPhone) || digitsOnly.length < 10 || digitsOnly.length > 15) {
        errors.phone = "Enter a valid 10 to 15 digit mobile number";
      }
    }

    if (cleanCity) {
      if (cleanCity.length < 2 || cleanCity.length > 80) {
        errors.city = "City must be between 2 and 80 characters";
      } else if (/^\d+$/.test(cleanCity)) {
        errors.city = "Please enter a valid city name";
      }
    }

    if (isOwner && cleanTheatre && cleanTheatre.length > 80) {
      errors.theatreName = "Business name cannot exceed 80 characters";
    }

    setEditErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setEditApiError("");
    setStatusMessage(null);

    if (!validateEditForm()) return;

    setSavingProfile(true);
    try {
      const payload = {
        name: editForm.name.trim(),
        phone: editForm.phone.trim(),
        city: editForm.city.trim()
      };
      if (isOwner) {
        payload.theatreName = editForm.theatreName.trim();
      }
      await updateProfile(payload);
      setIsEditOpen(false);
      setStatusMessage({
        type: "success",
        text: "Your profile details have been saved and updated."
      });
      showToast("Profile updated successfully", "success");
    } catch (err) {
      const msg = err.message || "Failed to update profile";
      setEditApiError(msg);
      showToast(msg, "error");
    } finally {
      setSavingProfile(false);
    }
  };

  const validatePasswordForm = () => {
    const errors = {};
    if (!pwdForm.currentPassword) {
      errors.currentPassword = "Current password is required";
    }
    if (!pwdForm.password) {
      errors.password = "New password is required";
    } else if (pwdForm.password.length < 6) {
      errors.password = "New password must be at least 6 characters";
    } else if (pwdForm.password === pwdForm.currentPassword) {
      errors.password = "New password must be different from current password";
    }
    if (!pwdForm.confirmPassword) {
      errors.confirmPassword = "Please confirm your new password";
    } else if (pwdForm.password !== pwdForm.confirmPassword) {
      errors.confirmPassword = "New passwords do not match";
    }

    setPwdErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSavePassword = async (e) => {
    e.preventDefault();
    setPwdApiError("");
    setStatusMessage(null);

    if (!validatePasswordForm()) return;

    setSavingPwd(true);
    try {
      await updateProfile({
        currentPassword: pwdForm.currentPassword,
        password: pwdForm.password
      });
      setPwdForm({ currentPassword: "", password: "", confirmPassword: "" });
      setPwdErrors({});
      setStatusMessage({
        type: "success",
        text: "Your password has been updated securely."
      });
      showToast("Password updated successfully", "success");
    } catch (err) {
      const msg = err.message || "Failed to update password";
      setPwdApiError(msg);
      showToast(msg, "error");
    } finally {
      setSavingPwd(false);
    }
  };

  const handleLogoutClick = () => {
    if (onLogout) {
      onLogout();
    } else {
      logout();
      navigate("/");
    }
  };

  const memberSince = user?.createdAt
    ? new Date(user.createdAt).toLocaleDateString("en-IN", {
        month: "long",
        year: "numeric"
      })
    : null;

  const roleLabel = isAdmin
    ? "Platform Admin"
    : isOwner
    ? "Theatre Owner"
    : "Customer";

  const subtitleText = isAdmin
    ? "Manage your administrator details, city preference, and account security."
    : isOwner
    ? "Manage your personal details, theatre brand, and account security."
    : "Manage your personal details, booking preferences, and account security.";

  const statTiles = isOwner
    ? [
        { label: "My Theatres", value: roleStats?.theatres ?? 0, color: "#fff" },
        { label: "Scheduled Shows", value: roleStats?.shows ?? 0, color: "var(--green-accent)" },
        { label: "Total Bookings", value: roleStats?.bookings ?? 0, color: "var(--amber-accent)" },
        { label: "Operating City", value: user?.city || "Not Set", isCity: true }
      ]
    : isAdmin
    ? [
        { label: "Account Role", value: "Platform Admin", color: "#fff" },
        { label: "Account Status", value: "Active", color: "var(--green-accent)" },
        { label: "Access Level", value: "Full Control", color: "var(--amber-accent)" },
        { label: "Preferred City", value: user?.city || "Not Set", isCity: true }
      ]
    : [
        { label: "Total Bookings", value: bookingStats.total, color: "#fff" },
        { label: "Active Passes", value: bookingStats.upcoming, color: "var(--green-accent)" },
        { label: "Past & Cancelled", value: bookingStats.past, color: "var(--text-muted)" },
        { label: "Preferred City", value: user?.city || "Not Set", isCity: true }
      ];

  return (
    <div>
      {/* Page Header */}
      <div style={{ marginBottom: "22px" }}>
        <h1 style={{ fontSize: "30px", fontWeight: "800", color: "#fff", marginBottom: "4px" }}>
          My Profile
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "14px" }}>
          {subtitleText}
        </p>
      </div>

      {/* Profile Identity Banner */}
      <div className="profile-hero-card">
        <div className="profile-hero-identity">
          <div className="profile-avatar-lg">
            {(user?.name || "U").charAt(0).toUpperCase()}
          </div>

          <div style={{ minWidth: 0 }}>
            <div style={{ display: "flex", alignItems: "center", gap: "10px", flexWrap: "wrap", marginBottom: "4px" }}>
              <h2 style={{ fontSize: "22px", fontWeight: "800", color: "#fff", margin: 0 }}>
                {user?.name || "CinemaTix Member"}
              </h2>
              <span className={`role-tag ${role}`}>
                {roleLabel}
              </span>
            </div>

            <div style={{ display: "flex", alignItems: "center", gap: "14px", flexWrap: "wrap", fontSize: "13px", color: "var(--text-muted)" }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}>
                <Mail size={13} color="var(--text-dim)" />
                {user?.email}
              </span>

              {isOwner && user?.theatreName && (
                <span style={{ display: "inline-flex", alignItems: "center", gap: "5px", color: "var(--amber-accent)" }}>
                  <Building2 size={13} />
                  {user.theatreName}
                </span>
              )}

              {user?.city && (
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <MapPin size={13} color="var(--red-primary)" />
                  {user.city}
                </span>
              )}

              {memberSince && (
                <span style={{ display: "inline-flex", alignItems: "center", gap: "4px" }}>
                  <Calendar size={13} color="var(--text-dim)" />
                  Member since {memberSince}
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          className="btn btn-primary"
          onClick={openEditModal}
          style={{ flexShrink: 0 }}
        >
          <Edit size={16} /> Edit Profile
        </button>
      </div>

      {/* Two-Column Layout */}
      <div className="dashboard-grid">
        {/* Left Sidebar */}
        <div className="dashboard-sidebar">
          <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
            <button
              type="button"
              className={`dash-nav-btn ${activeTab === "profile" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("profile");
                setStatusMessage(null);
              }}
            >
              <User size={16} /> Personal Information
            </button>

            <button
              type="button"
              className={`dash-nav-btn ${activeTab === "security" ? "active" : ""}`}
              onClick={() => {
                setActiveTab("security");
                setStatusMessage(null);
              }}
            >
              <Lock size={16} /> Security & Password
            </button>

            {isCustomer && (
              <>
                <Link to="/tickets" className="dash-nav-btn" style={{ justifyContent: "space-between" }}>
                  <span style={{ display: "inline-flex", alignItems: "center", gap: "12px" }}>
                    <Ticket size={16} /> My Bookings
                  </span>
                  {bookingStats.upcoming > 0 && (
                    <span
                      style={{
                        background: "rgba(34, 197, 94, 0.16)",
                        color: "#4ade80",
                        border: "1px solid rgba(34, 197, 94, 0.35)",
                        borderRadius: "999px",
                        fontSize: "11px",
                        fontWeight: "700",
                        padding: "1px 8px"
                      }}
                    >
                      {bookingStats.upcoming}
                    </span>
                  )}
                </Link>

                <Link to="/feedback" className="dash-nav-btn">
                  <MessageSquare size={16} /> Give Feedback
                </Link>
              </>
            )}

            {isOwner && (
              onNavigateSection ? (
                <>
                  <button type="button" className="dash-nav-btn" onClick={() => onNavigateSection("overview")}>
                    <LayoutDashboard size={16} /> Owner Overview
                  </button>
                  <button type="button" className="dash-nav-btn" onClick={() => onNavigateSection("theatres")}>
                    <Building2 size={16} /> My Theatres
                  </button>
                  <button type="button" className="dash-nav-btn" onClick={() => onNavigateSection("bookings")}>
                    <Ticket size={16} /> Bookings
                  </button>
                </>
              ) : (
                <Link to="/owner" className="dash-nav-btn">
                  <Building2 size={16} /> Theatre Owner Hub
                </Link>
              )
            )}

            {isAdmin && (
              onNavigateSection ? (
                <>
                  <button type="button" className="dash-nav-btn" onClick={() => onNavigateSection("overview")}>
                    <LayoutDashboard size={16} /> Admin Overview
                  </button>
                  <button type="button" className="dash-nav-btn" onClick={() => onNavigateSection("users")}>
                    <Users size={16} /> Manage Users
                  </button>
                  <button type="button" className="dash-nav-btn" onClick={() => onNavigateSection("approvals")}>
                    <Shield size={16} /> Approvals
                  </button>
                </>
              ) : (
                <Link to="/admin" className="dash-nav-btn">
                  <Shield size={16} /> Admin Dashboard
                </Link>
              )
            )}

            <button
              type="button"
              className="dash-nav-btn"
              style={{ color: "#f87171", marginTop: "12px", borderTop: "1px solid var(--border-subtle)" }}
              onClick={handleLogoutClick}
            >
              <LogOut size={16} /> Sign Out
            </button>
          </div>
        </div>

        {/* Right Content */}
        <div>
          {/* Quick Stats Overview */}
          <div className="profile-stats-grid">
            {statTiles.map((tile) => (
              <div key={tile.label} className="profile-stat-tile">
                <span style={{ fontSize: "11px", color: "var(--text-dim)", textTransform: "uppercase", fontWeight: "700" }}>
                  {tile.label}
                </span>
                {tile.isCity ? (
                  <div style={{ fontSize: "16px", fontWeight: "700", color: "#fff", marginTop: "8px", display: "flex", alignItems: "center", gap: "6px" }}>
                    <MapPin size={14} color="var(--red-primary)" />
                    <span>{tile.value}</span>
                  </div>
                ) : (
                  <div
                    style={{
                      fontSize: typeof tile.value === "number" ? "24px" : "18px",
                      fontWeight: "800",
                      color: tile.color,
                      marginTop: typeof tile.value === "number" ? "4px" : "8px"
                    }}
                  >
                    {tile.value}
                  </div>
                )}
              </div>
            ))}
          </div>

          {statusMessage && (
            <div
              style={{
                background:
                  statusMessage.type === "success"
                    ? "rgba(34, 197, 94, 0.12)"
                    : "rgba(239, 68, 68, 0.12)",
                border: `1px solid ${
                  statusMessage.type === "success"
                    ? "rgba(34, 197, 94, 0.35)"
                    : "rgba(239, 68, 68, 0.35)"
                }`,
                borderRadius: "var(--radius-md)",
                padding: "12px 16px",
                marginBottom: "20px",
                fontSize: "13px",
                color: statusMessage.type === "success" ? "#4ade80" : "#f87171",
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "12px"
              }}
            >
              <span style={{ display: "flex", alignItems: "center", gap: "8px", fontWeight: 600 }}>
                {statusMessage.type === "success" ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
                {statusMessage.text}
              </span>
              <button
                type="button"
                onClick={() => setStatusMessage(null)}
                aria-label="Dismiss message"
                style={{ color: "inherit", opacity: 0.8 }}
              >
                <X size={15} />
              </button>
            </div>
          )}

          {/* Personal Information Card */}
          {activeTab === "profile" && (
            <div className="summary-card">
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: "12px",
                  flexWrap: "wrap",
                  marginBottom: "20px",
                  paddingBottom: "16px",
                  borderBottom: "1px solid var(--border-subtle)"
                }}
              >
                <div>
                  <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#fff", marginBottom: "2px" }}>
                    Personal Information
                  </h3>
                  <p style={{ fontSize: "13px", color: "var(--text-muted)" }}>
                    {isAdmin
                      ? "Administrator contact and platform identification details."
                      : isOwner
                      ? "Details used for your theatre partner profile and payouts."
                      : "Details used for ticket confirmations and quick checkout."}
                  </p>
                </div>

                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={openEditModal}
                >
                  <Edit size={14} /> Edit Profile
                </button>
              </div>

              <div className="profile-info-grid">
                <div className="profile-info-item">
                  <div className="profile-info-label">
                    <User size={12} /> Full Name
                  </div>
                  <div className="profile-info-value">{user?.name || "—"}</div>
                </div>

                <div className="profile-info-item">
                  <div className="profile-info-label">
                    <Mail size={12} /> Email Address
                  </div>
                  <div className="profile-info-value" style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
                    <span>{user?.email || "—"}</span>
                    <span
                      style={{
                        fontSize: "10px",
                        fontWeight: "700",
                        color: "#4ade80",
                        background: "rgba(34, 197, 94, 0.14)",
                        border: "1px solid rgba(34, 197, 94, 0.35)",
                        padding: "1px 7px",
                        borderRadius: "999px",
                        textTransform: "uppercase"
                      }}
                    >
                      Verified
                    </span>
                  </div>
                </div>

                <div className="profile-info-item">
                  <div className="profile-info-label">
                    <Phone size={12} /> Mobile Number
                  </div>
                  <div className="profile-info-value" style={{ color: user?.phone ? "#fff" : "var(--text-dim)" }}>
                    {user?.phone || "Not added yet"}
                  </div>
                </div>

                <div className="profile-info-item">
                  <div className="profile-info-label">
                    <MapPin size={12} /> {isOwner ? "Operating City" : "Preferred City"}
                  </div>
                  <div className="profile-info-value" style={{ color: user?.city ? "#fff" : "var(--text-dim)" }}>
                    {user?.city || "Not set"}
                  </div>
                </div>

                {isOwner && (
                  <div className="profile-info-item">
                    <div className="profile-info-label">
                      <Building2 size={12} /> Theatre Brand / Business Name
                    </div>
                    <div className="profile-info-value" style={{ color: user?.theatreName ? "#fff" : "var(--text-dim)" }}>
                      {user?.theatreName || "Not set"}
                    </div>
                  </div>
                )}

                <div className="profile-info-item">
                  <div className="profile-info-label">
                    <CheckCircle2 size={12} /> Account Status
                  </div>
                  <div className="profile-info-value">
                    <span style={{ color: "#4ade80", fontSize: "13px", fontWeight: "700" }}>
                      {isOwner && user?.approvalStatus && user.approvalStatus !== "approved"
                        ? `Status: ${user.approvalStatus}`
                        : "Active & Verified"}
                    </span>
                  </div>
                </div>

                <div className="profile-info-item">
                  <div className="profile-info-label">
                    <Shield size={12} /> Account Role
                  </div>
                  <div className="profile-info-value">
                    <span className={`role-tag ${role}`}>
                      {roleLabel}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Security & Password Card */}
          {activeTab === "security" && (
            <div className="summary-card">
              <div style={{ marginBottom: "20px", paddingBottom: "16px", borderBottom: "1px solid var(--border-subtle)" }}>
                <h3 style={{ fontSize: "18px", fontWeight: "800", color: "#fff", marginBottom: "4px" }}>
                  Security & Password
                </h3>
                <p style={{ color: "var(--text-muted)", fontSize: "13px" }}>
                  Update your password to keep your CinemaTix account secure.
                </p>
              </div>

              {pwdApiError && (
                <div
                  style={{
                    background: "rgba(239, 68, 68, 0.12)",
                    border: "1px solid rgba(239, 68, 68, 0.35)",
                    borderRadius: "var(--radius-md)",
                    padding: "12px 14px",
                    marginBottom: "18px",
                    fontSize: "13px",
                    color: "#f87171",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px"
                  }}
                >
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>{pwdApiError}</span>
                </div>
              )}

              <form onSubmit={handleSavePassword} style={{ maxWidth: "520px" }} noValidate>
                <div className="form-group">
                  <label className="form-label">Current Password *</label>
                  <div style={{ position: "relative" }}>
                    <input
                      type={showPwd.current ? "text" : "password"}
                      className={`form-input ${pwdErrors.currentPassword ? "form-input-error" : ""}`}
                      style={{ paddingRight: "42px" }}
                      placeholder="Enter current password"
                      value={pwdForm.currentPassword}
                      onChange={(e) => {
                        setPwdForm({ ...pwdForm, currentPassword: e.target.value });
                        if (pwdErrors.currentPassword) setPwdErrors({ ...pwdErrors, currentPassword: "" });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd({ ...showPwd, current: !showPwd.current })}
                      aria-label={showPwd.current ? "Hide current password" : "Show current password"}
                      style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }}
                    >
                      {showPwd.current ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {pwdErrors.currentPassword && (
                    <div className="field-error-text">
                      <AlertCircle size={12} /> {pwdErrors.currentPassword}
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">New Password *</label>
                  <div style={{ position: "relative" }}>
                    <input
                      type={showPwd.next ? "text" : "password"}
                      className={`form-input ${pwdErrors.password ? "form-input-error" : ""}`}
                      style={{ paddingRight: "42px" }}
                      placeholder="Minimum 6 characters"
                      value={pwdForm.password}
                      onChange={(e) => {
                        setPwdForm({ ...pwdForm, password: e.target.value });
                        if (pwdErrors.password) setPwdErrors({ ...pwdErrors, password: "" });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd({ ...showPwd, next: !showPwd.next })}
                      aria-label={showPwd.next ? "Hide new password" : "Show new password"}
                      style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }}
                    >
                      {showPwd.next ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {pwdErrors.password && (
                    <div className="field-error-text">
                      <AlertCircle size={12} /> {pwdErrors.password}
                    </div>
                  )}
                </div>

                <div className="form-group">
                  <label className="form-label">Confirm New Password *</label>
                  <div style={{ position: "relative" }}>
                    <input
                      type={showPwd.confirm ? "text" : "password"}
                      className={`form-input ${pwdErrors.confirmPassword ? "form-input-error" : ""}`}
                      style={{ paddingRight: "42px" }}
                      placeholder="Re-enter new password"
                      value={pwdForm.confirmPassword}
                      onChange={(e) => {
                        setPwdForm({ ...pwdForm, confirmPassword: e.target.value });
                        if (pwdErrors.confirmPassword) setPwdErrors({ ...pwdErrors, confirmPassword: "" });
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPwd({ ...showPwd, confirm: !showPwd.confirm })}
                      aria-label={showPwd.confirm ? "Hide confirm password" : "Show confirm password"}
                      style={{ position: "absolute", right: "12px", top: "50%", transform: "translateY(-50%)", color: "var(--text-muted)" }}
                    >
                      {showPwd.confirm ? <EyeOff size={16} /> : <Eye size={16} />}
                    </button>
                  </div>
                  {pwdErrors.confirmPassword && (
                    <div className="field-error-text">
                      <AlertCircle size={12} /> {pwdErrors.confirmPassword}
                    </div>
                  )}
                </div>

                <div style={{ display: "flex", gap: "12px", marginTop: "22px", flexWrap: "wrap" }}>
                  <button type="submit" className="btn btn-primary" disabled={savingPwd}>
                    {savingPwd ? "Updating Password..." : "Save Password"}
                  </button>
                  <button
                    type="button"
                    className="btn btn-secondary"
                    disabled={savingPwd}
                    onClick={() => {
                      setPwdForm({ currentPassword: "", password: "", confirmPassword: "" });
                      setPwdErrors({});
                      setPwdApiError("");
                    }}
                  >
                    Cancel
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>

      {/* Edit Profile Modal */}
      {isEditOpen && (
        <div className="modal-overlay" onClick={closeEditModal}>
          <div
            className="modal-card profile-modal-card"
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-profile-modal-title"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Header */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                padding: "18px 24px",
                borderBottom: "1px solid var(--border-subtle)",
                background: "rgba(255, 255, 255, 0.02)"
              }}
            >
              <div>
                <h3 id="edit-profile-modal-title" style={{ fontSize: "18px", fontWeight: "800", color: "#fff", margin: 0 }}>
                  Edit Profile
                </h3>
                <p style={{ fontSize: "12px", color: "var(--text-muted)", margin: "2px 0 0" }}>
                  Update your personal details and preferences.
                </p>
              </div>
              <button
                type="button"
                onClick={closeEditModal}
                aria-label="Close edit profile modal"
                style={{
                  background: "rgba(255, 255, 255, 0.08)",
                  border: "1px solid rgba(255, 255, 255, 0.12)",
                  borderRadius: "50%",
                  width: "32px",
                  height: "32px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#fff"
                }}
              >
                <X size={16} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleSaveProfile} style={{ padding: "22px 24px" }} noValidate>
              {editApiError && (
                <div
                  style={{
                    background: "rgba(239, 68, 68, 0.12)",
                    border: "1px solid rgba(239, 68, 68, 0.35)",
                    borderRadius: "var(--radius-md)",
                    padding: "10px 14px",
                    marginBottom: "16px",
                    fontSize: "13px",
                    color: "#f87171",
                    display: "flex",
                    alignItems: "center",
                    gap: "8px"
                  }}
                >
                  <AlertCircle size={16} style={{ flexShrink: 0 }} />
                  <span>{editApiError}</span>
                </div>
              )}

              <div className="form-group">
                <label className="form-label" htmlFor="edit-profile-name">
                  Full Name *
                </label>
                <input
                  id="edit-profile-name"
                  type="text"
                  className={`form-input ${editErrors.name ? "form-input-error" : ""}`}
                  placeholder="Enter your full name"
                  value={editForm.name}
                  onChange={(e) => {
                    setEditForm({ ...editForm, name: e.target.value });
                    if (editErrors.name) setEditErrors({ ...editErrors, name: "" });
                  }}
                  autoFocus
                />
                {editErrors.name && (
                  <div className="field-error-text">
                    <AlertCircle size={12} /> {editErrors.name}
                  </div>
                )}
              </div>

              <div className="form-group">
                <label className="form-label" htmlFor="edit-profile-email">
                  Email Address (Read-only)
                </label>
                <input
                  id="edit-profile-email"
                  type="email"
                  className="form-input"
                  value={user?.email || ""}
                  disabled
                  style={{ opacity: 0.65, cursor: "not-allowed" }}
                />
                <div style={{ fontSize: "11px", color: "var(--text-dim)", marginTop: "4px" }}>
                  Email is tied to your CinemaTix account.
                </div>
              </div>

              {isOwner && (
                <div className="form-group">
                  <label className="form-label" htmlFor="edit-profile-theatre">
                    Theatre Brand / Business Name
                  </label>
                  <input
                    id="edit-profile-theatre"
                    type="text"
                    className={`form-input ${editErrors.theatreName ? "form-input-error" : ""}`}
                    placeholder="e.g. Grand Cineplex Group"
                    value={editForm.theatreName}
                    onChange={(e) => {
                      setEditForm({ ...editForm, theatreName: e.target.value });
                      if (editErrors.theatreName) setEditErrors({ ...editErrors, theatreName: "" });
                    }}
                  />
                  {editErrors.theatreName && (
                    <div className="field-error-text">
                      <AlertCircle size={12} /> {editErrors.theatreName}
                    </div>
                  )}
                </div>
              )}

              <div className="profile-modal-grid">
                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="edit-profile-phone">
                    Mobile Number
                  </label>
                  <input
                    id="edit-profile-phone"
                    type="tel"
                    className={`form-input ${editErrors.phone ? "form-input-error" : ""}`}
                    placeholder="e.g. 9876543210"
                    value={editForm.phone}
                    onChange={(e) => {
                      setEditForm({ ...editForm, phone: e.target.value });
                      if (editErrors.phone) setEditErrors({ ...editErrors, phone: "" });
                    }}
                  />
                  {editErrors.phone && (
                    <div className="field-error-text">
                      <AlertCircle size={12} /> {editErrors.phone}
                    </div>
                  )}
                </div>

                <div className="form-group" style={{ marginBottom: 0 }}>
                  <label className="form-label" htmlFor="edit-profile-city">
                    {isOwner ? "Operating City" : "Preferred City"}
                  </label>
                  <input
                    id="edit-profile-city"
                    type="text"
                    className={`form-input ${editErrors.city ? "form-input-error" : ""}`}
                    placeholder="e.g. Shimla, Chandigarh"
                    value={editForm.city}
                    onChange={(e) => {
                      setEditForm({ ...editForm, city: e.target.value });
                      if (editErrors.city) setEditErrors({ ...editErrors, city: "" });
                    }}
                  />
                  {editErrors.city && (
                    <div className="field-error-text">
                      <AlertCircle size={12} /> {editErrors.city}
                    </div>
                  )}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: "12px",
                  marginTop: "24px",
                  paddingTop: "16px",
                  borderTop: "1px solid var(--border-subtle)",
                  flexWrap: "wrap"
                }}
              >
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={closeEditModal}
                  disabled={savingProfile}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn btn-primary"
                  disabled={savingProfile}
                >
                  <Check size={16} />
                  {savingProfile ? "Saving Changes..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
