import { useState, useEffect, useRef } from "react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import {
  Film,
  MapPin,
  User,
  LogOut,
  ChevronDown,
  Ticket,
  Shield,
  Building2,
  MessageSquare,
  Check,
  X,
  Sparkles
} from "lucide-react";
import { useAuth } from "../AuthContext";
import { api } from "../api";

export default function Navbar() {
  const {
    user,
    logout,
    selectedState,
    selectedDistrict,
    selectedCity,
    changeState,
    changeDistrict,
    changeCity,
    changeLocation,
    locationsHierarchy
  } = useAuth();
  const navigate = useNavigate();

  const [showLocationModal, setShowLocationModal] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);

  // Local state for the modal dropdowns before saving
  const [tempState, setTempState] = useState(selectedState);
  const [tempDistrict, setTempDistrict] = useState(selectedDistrict);
  const [tempCity, setTempCity] = useState(selectedCity);

  const modalRef = useRef(null);

  // Sync temp state whenever modal opens or global state changes
  useEffect(() => {
    setTempState(selectedState);
    setTempDistrict(selectedDistrict);
    setTempCity(selectedCity);
  }, [selectedState, selectedDistrict, selectedCity, showLocationModal]);

  // Close menus on click outside
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (modalRef.current && !modalRef.current.contains(e.target)) {
        setShowLocationModal(false);
      }
    };
    if (showLocationModal) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [showLocationModal]);

  // Derived lists based on tempState and tempDistrict
  const availableStates = ["All States", ...locationsHierarchy.map((l) => l.state)];

  const selectedStateObj = locationsHierarchy.find((l) => l.state === tempState);

  const availableDistricts = selectedStateObj
    ? ["All Districts", ...selectedStateObj.districts.map((d) => d.name)]
    : ["All Districts"];

  const selectedDistrictObj = selectedStateObj?.districts.find(
    (d) => d.name === tempDistrict
  );

  const availableCities = selectedDistrictObj
    ? ["All Cities", ...selectedDistrictObj.cities]
    : ["All Cities"];

  const handleApplyLocation = () => {
    changeLocation({
      state: tempState,
      district: tempDistrict,
      city: tempCity
    });
    setShowLocationModal(false);
  };

  const handleResetLocation = () => {
    setTempState("All States");
    setTempDistrict("All Districts");
    setTempCity("All Cities");
    changeLocation({
      state: "All States",
      district: "All Districts",
      city: "All Cities"
    });
    setShowLocationModal(false);
  };

  const handleLogout = () => {
    logout();
    navigate("/");
  };

  // Formatted location display text for navbar button
  const displayLocation = () => {
    if (selectedCity && selectedCity !== "All Cities") {
      return `${selectedCity}${selectedState !== "All States" ? `, ${selectedState === "Himachal Pradesh" ? "HP" : selectedState}` : ""}`;
    }
    if (selectedDistrict && selectedDistrict !== "All Districts") {
      return `${selectedDistrict}${selectedState !== "All States" ? `, ${selectedState === "Himachal Pradesh" ? "HP" : selectedState}` : ""}`;
    }
    if (selectedState && selectedState !== "All States") {
      return selectedState;
    }
    return "All Locations";
  };

  return (
    <header className="nav-header">
      <div className="nav-container">
        {/* Brand */}
        <Link to="/" className="nav-brand">
          <div className="nav-brand-icon">
            <Film size={20} />
          </div>
          <div>
            <span>CINEMATIX</span>
            <span className="nav-tagline">Book Movies · Memories</span>
          </div>
        </Link>

        {/* Navigation Links */}
        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Home
          </NavLink>
          <NavLink to="/movies" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Movies
          </NavLink>
          <NavLink to="/theatres" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
            Theatres
          </NavLink>

          {(!user || user.role === "customer") && (
            <NavLink to="/feedback" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              Feedback
            </NavLink>
          )}

          {user && user.role === "customer" && (
            <NavLink to="/tickets" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              My Tickets
            </NavLink>
          )}

          {user && user.role === "owner" && (
            <>
              <NavLink to="/owner" end className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                Owner Dashboard
              </NavLink>
              <NavLink to="/owner/shows" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                Shows
              </NavLink>
              <NavLink to="/owner/bookings" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
                Bookings
              </NavLink>
            </>
          )}

          {user && user.role === "admin" && (
            <NavLink to="/admin" className={({ isActive }) => `nav-link ${isActive ? "active" : ""}`}>
              Admin Hub
            </NavLink>
          )}
        </nav>

        {/* Right side controls */}
        <div className="nav-right">

          {/* Dependent Location Selector Button */}
          <div style={{ position: "relative" }} ref={modalRef}>
            <button
              className="city-pill"
              onClick={() => setShowLocationModal(!showLocationModal)}
              aria-label="Select location"
              style={{
                display: "flex",
                alignItems: "center",
                gap: "6px",
                padding: "7px 14px",
                background: "rgba(229, 9, 20, 0.12)",
                border: "1px solid rgba(229, 9, 20, 0.35)",
                borderRadius: "20px",
                color: "var(--text-main)",
                fontSize: "13px",
                fontWeight: "600",
                cursor: "pointer",
                transition: "all 0.2s ease"
              }}
            >
              <MapPin size={15} style={{ color: "var(--red-primary, #e50914)" }} />
              <span style={{ maxWidth: "150px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                {displayLocation()}
              </span>
              <ChevronDown size={14} style={{ color: "var(--text-muted, #94a3b8)" }} />
            </button>

            {/* Dependent Location Dropdown Card */}
            {showLocationModal && (
              <div
                style={{
                  position: "absolute",
                  top: "calc(100% + 8px)",
                  right: 0,
                  width: "340px",
                  background: "var(--bg-card)",
                  border: "1px solid var(--border-subtle)",
                  borderRadius: "14px",
                  boxShadow: "var(--shadow-lg)",
                  padding: "18px",
                  zIndex: 1000
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "14px" }}>
                  <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                    <MapPin size={16} color="var(--red-primary, #e50914)" />
                    <span style={{ fontWeight: "700", color: "var(--text-main)", fontSize: "14px" }}>
                      Select Location
                    </span>
                  </div>
                  <button
                    onClick={() => setShowLocationModal(false)}
                    style={{ background: "none", border: "none", color: "var(--text-dim, #64748b)", cursor: "pointer", padding: "2px" }}
                  >
                    <X size={16} />
                  </button>
                </div>

                <div style={{ fontSize: "12px", color: "var(--text-muted, #94a3b8)", marginBottom: "14px" }}>
                  Filter theatres & showtimes by State → District → City.
                </div>

                {/* 1. STATE DROPDOWN */}
                <div style={{ marginBottom: "12px" }}>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "var(--text-dim, #94a3b8)", textTransform: "uppercase", marginBottom: "5px" }}>
                    1. State
                  </label>
                  <select
                    className="form-control"
                    value={tempState}
                    onChange={(e) => {
                      const newState = e.target.value;
                      setTempState(newState);
                      setTempDistrict("All Districts");
                      setTempCity("All Cities");
                    }}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border-subtle)",
                      borderRadius: "8px",
                      color: "var(--text-main)",
                      fontSize: "13px"
                    }}
                  >
                    {availableStates.map((st) => (
                      <option key={st} value={st}>
                        {st === "Himachal Pradesh" ? " Himachal Pradesh (12 Districts)" : st}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 2. DISTRICT DROPDOWN */}
                <div style={{ marginBottom: "12px" }}>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "var(--text-dim, #94a3b8)", textTransform: "uppercase", marginBottom: "5px" }}>
                    2. District
                  </label>
                  <select
                    className="form-control"
                    value={tempDistrict}
                    disabled={tempState === "All States"}
                    onChange={(e) => {
                      setTempDistrict(e.target.value);
                      setTempCity("All Cities");
                    }}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border-subtle)",
                      borderRadius: "8px",
                      color: tempState === "All States" ? "var(--text-dim)" : "var(--text-main)",
                      opacity: tempState === "All States" ? 0.6 : 1,
                      fontSize: "13px"
                    }}
                  >
                    {availableDistricts.map((dst) => (
                      <option key={dst} value={dst}>
                        {dst}
                      </option>
                    ))}
                  </select>
                </div>

                {/* 3. CITY DROPDOWN */}
                <div style={{ marginBottom: "18px" }}>
                  <label style={{ display: "block", fontSize: "11px", fontWeight: "700", color: "var(--text-dim, #94a3b8)", textTransform: "uppercase", marginBottom: "5px" }}>
                    3. City / Town
                  </label>
                  <select
                    className="form-control"
                    value={tempCity}
                    disabled={tempDistrict === "All Districts"}
                    onChange={(e) => setTempCity(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      background: "var(--bg-surface)",
                      border: "1px solid var(--border-subtle)",
                      borderRadius: "8px",
                      color: tempDistrict === "All Districts" ? "var(--text-dim)" : "var(--text-main)",
                      opacity: tempDistrict === "All Districts" ? 0.6 : 1,
                      fontSize: "13px"
                    }}
                  >
                    {availableCities.map((ct) => (
                      <option key={ct} value={ct}>
                        {ct}
                      </option>
                    ))}
                  </select>
                </div>

                {/* ACTION BUTTONS */}
                <div style={{ display: "flex", gap: "10px" }}>
                  <button
                    type="button"
                    onClick={handleResetLocation}
                    className="btn btn-secondary btn-sm"
                    style={{ flex: 1, fontSize: "12px", padding: "8px" }}
                  >
                    Reset All
                  </button>
                  <button
                    type="button"
                    onClick={handleApplyLocation}
                    className="btn btn-primary btn-sm"
                    style={{ flex: 1.5, fontSize: "12px", padding: "8px", display: "flex", alignItems: "center", justifyContent: "center", gap: "6px" }}
                  >
                    <Check size={14} /> Apply Location
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* User Section */}
          {user ? (
            <div style={{ position: "relative" }}>
              <button
                className="user-badge"
                onClick={() => setShowUserMenu(!showUserMenu)}
              >
                <div className="user-avatar">
                  {user.name.charAt(0).toUpperCase()}
                </div>
                <div style={{ textAlign: "left", lineHeight: 1.2 }}>
                  <div style={{ fontSize: "13px", fontWeight: "600", color: "var(--text-main)" }}>
                    {user.name}
                  </div>
                  <span className={`role-tag ${user.role}`}>{user.role}</span>
                </div>
                <ChevronDown size={14} color="var(--text-muted)" />
              </button>

              {showUserMenu && (
                <div className="city-dropdown" style={{ minWidth: "210px" }}>
                  {user.role === "customer" && (
                    <>
                      <Link
                        to="/profile"
                        className="city-option"
                        style={{ display: "flex", alignItems: "center", gap: "8px" }}
                        onClick={() => setShowUserMenu(false)}
                      >
                        <User size={15} /> My Profile
                      </Link>

                      <Link
                        to="/tickets"
                        className="city-option"
                        style={{ display: "flex", alignItems: "center", gap: "8px" }}
                        onClick={() => setShowUserMenu(false)}
                      >
                        <Ticket size={15} /> My Tickets
                      </Link>

                      <Link
                        to="/feedback"
                        className="city-option"
                        style={{ display: "flex", alignItems: "center", gap: "8px" }}
                        onClick={() => setShowUserMenu(false)}
                      >
                        <MessageSquare size={15} /> Give Feedback
                      </Link>
                    </>
                  )}

                  {user.role === "owner" && (
                    <>
                      <Link
                        to="/owner"
                        className="city-option"
                        style={{ display: "flex", alignItems: "center", gap: "8px" }}
                        onClick={() => setShowUserMenu(false)}
                      >
                        <Building2 size={15} /> Owner Dashboard
                      </Link>
                      <Link
                        to="/owner/bookings"
                        className="city-option"
                        style={{ display: "flex", alignItems: "center", gap: "8px" }}
                        onClick={() => setShowUserMenu(false)}
                      >
                        <Ticket size={15} /> Theatre Bookings
                      </Link>
                      <Link
                        to="/owner/profile"
                        className="city-option"
                        style={{ display: "flex", alignItems: "center", gap: "8px" }}
                        onClick={() => setShowUserMenu(false)}
                      >
                        <User size={15} /> Owner Profile
                      </Link>
                    </>
                  )}

                  {user.role === "admin" && (
                    <>
                      <Link
                        to="/admin"
                        className="city-option"
                        style={{ display: "flex", alignItems: "center", gap: "8px" }}
                        onClick={() => setShowUserMenu(false)}
                      >
                        <Shield size={15} /> Admin Hub
                      </Link>
                      <Link
                        to="/admin/profile"
                        className="city-option"
                        style={{ display: "flex", alignItems: "center", gap: "8px" }}
                        onClick={() => setShowUserMenu(false)}
                      >
                        <User size={15} /> Admin Profile
                      </Link>
                    </>
                  )}

                  <div style={{ borderTop: "1px solid var(--border-subtle)", margin: "4px 0" }} />

                  <button
                    className="city-option"
                    style={{
                      display: "flex",
                      alignItems: "center",
                      gap: "8px",
                      width: "100%",
                      color: "#f87171"
                    }}
                    onClick={() => {
                      setShowUserMenu(false);
                      handleLogout();
                    }}
                  >
                    <LogOut size={15} /> Sign Out
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div style={{ display: "flex", gap: "10px" }}>
              <Link to="/login" className="btn btn-secondary btn-sm">
                Sign In
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Sign Up
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
