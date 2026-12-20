import { Routes, Route, Navigate, Outlet, Link } from "react-router-dom";
import Navbar from "./components/Navbar";
import Footer from "./components/Footer";
import { RoleBasedRoute } from "./components/ProtectedRoute";

import Home from "./pages/Home";
import Movies from "./pages/Movies";
import MovieDetail from "./pages/MovieDetail";
import Theatres from "./pages/Theatres";
import SeatSelect from "./pages/SeatSelect";
import BookingSummary from "./pages/BookingSummary";
import BookingSuccess from "./pages/BookingSuccess";
import MyTickets from "./pages/MyTickets";
import Profile from "./pages/Profile";
import Feedback from "./pages/Feedback";
import Login from "./pages/Login";
import Register from "./pages/Register";
import RegisterSuccess from "./pages/RegisterSuccess";
import OwnerDashboard from "./pages/OwnerDashboard";
import AdminDashboard from "./pages/AdminDashboard";

function PublicLayout() {
  return (
    <div className="app-container">
      <Navbar />
      <main style={{ flex: 1 }}>
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}

function AuthLayout() {
  return (
    <div
      style={{
        minHeight: "100vh",
        background: "var(--bg-main, #0a0e17)",
        display: "flex",
        flexDirection: "column",
        justifyContent: "center"
      }}
    >
      <Outlet />
    </div>
  );
}

export default function App() {
  return (
    <Routes>
      {/* ── ADMIN ROUTES (Fixed Admin Role Only) ── */}
      <Route
        path="/admin"
        element={
          <RoleBasedRoute allowedRoles={["admin"]}>
            <AdminDashboard />
          </RoleBasedRoute>
        }
      >
        <Route index element={null} />
        <Route path="users" element={null} />
        <Route path="approvals" element={null} />
        <Route path="theatres" element={null} />
        <Route path="movies" element={null} />
        <Route path="bookings" element={null} />
        <Route path="feedback" element={null} />
        <Route path="revenue" element={null} />
        <Route path="settlements" element={null} />
        <Route path="profile" element={null} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Route>

      {/* ── THEATRE OWNER ROUTES (Owner Role Only) ── */}
      <Route
        path="/owner"
        element={
          <RoleBasedRoute allowedRoles={["owner"]}>
            <OwnerDashboard />
          </RoleBasedRoute>
        }
      >
        <Route index element={null} />
        <Route path="theatres" element={null} />
        <Route path="screens" element={null} />
        <Route path="shows" element={null} />
        <Route path="bookings" element={null} />
        <Route path="revenue" element={null} />
        <Route path="settlements" element={null} />
        <Route path="profile" element={null} />
        <Route path="*" element={<Navigate to="/owner" replace />} />
      </Route>

      {/* ── INDEPENDENT AUTHENTICATION ROUTES (No Navbar) ── */}
      <Route element={<AuthLayout />}>
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="/register/success" element={<RegisterSuccess />} />
      </Route>

      {/* ── CUSTOMER & PUBLIC ROUTES ── */}
      <Route element={<PublicLayout />}>
        {/* Public Pages */}
        <Route path="/" element={<Home />} />
        <Route path="/movies" element={<Movies />} />
        <Route path="/movie/:id" element={<MovieDetail />} />
        <Route path="/movies/:id" element={<MovieDetail />} />
        <Route path="/theatres" element={<Theatres />} />

        {/* Seat Selection Preview */}
        <Route path="/book/:id" element={<SeatSelect />} />
        <Route path="/show/:id" element={<SeatSelect />} />

        {/* Customer-Only Protected Routes */}
        <Route
          path="/book/:id/summary"
          element={
            <RoleBasedRoute allowedRoles={["customer"]}>
              <BookingSummary />
            </RoleBasedRoute>
          }
        />
        <Route
          path="/booking/success/:id"
          element={
            <RoleBasedRoute allowedRoles={["customer"]}>
              <BookingSuccess />
            </RoleBasedRoute>
          }
        />
        <Route
          path="/tickets"
          element={
            <RoleBasedRoute allowedRoles={["customer"]}>
              <MyTickets />
            </RoleBasedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <RoleBasedRoute allowedRoles={["customer"]}>
              <Profile />
            </RoleBasedRoute>
          }
        />
        <Route path="/feedback" element={<Feedback />} />

        {/* 404 Fallback */}
        <Route
          path="*"
          element={
            <div className="main-content" style={{ textAlign: "center", padding: "100px 20px" }}>
              <h2 style={{ fontSize: "36px", color: "#fff", marginBottom: "12px" }}>404</h2>
              <p style={{ color: "var(--text-muted)", marginBottom: "24px" }}>
                The requested page could not be found.
              </p>
              <Link to="/" className="btn btn-primary">
                Return Home
              </Link>
            </div>
          }
        />
      </Route>
    </Routes>
  );
}
