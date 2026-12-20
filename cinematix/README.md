# CinemaTix — Multi-Vendor Movie Ticket Booking System

A complete full-stack MERN application for movie discovery, dynamic seat reservation, multi-vendor theatre operations, Razorpay online payments, and automated revenue splits. Inspired by the BookMyShow design and modern dark-themed cinema aesthetics.

---

## 🌟 Key Features

### 1. Three Roles with Granular Access Control (RBAC)
- **Admin**:
  - Review & approve/reject theatre owner registration applications.
  - Manage all platform theatres, auditoriums, and screens.
  - Dynamically configure platform commission percentage (saved in MongoDB `Settings`).
  - View gross sales, platform fee revenue, and owner settlement dues.
  - Settle theatre owner payouts with automated transaction ledger records.
  - Live TMDB integration: sync popular movies with trailers, backdrops, and cast info.
  - View, monitor, and cancel/refund platform bookings.
- **Theatre Owner**:
  - Independent registration flow with pending status awaiting Admin verification.
  - Strict multi-tenant data isolation: owners manage **only** their own theatres, screens, showtimes, seat maps, pricing, and bookings.
  - Create and manage theatres, screen capacities, and showtimes.
  - Real-time earnings dashboard: track 7-day revenue trends, pending admin payouts, and settled amounts.
  - Zero access to or modification of other theatre owners' venues, shows, or earnings.
- **Customer**:
  - Register, login, and manage profile with JWT authentication.
  - Browse movies fetched dynamically from TMDB with live search, genre filters, and status toggles (Now Showing / Upcoming).
  - Rich movie detail view: synopsis, duration, ratings, cast, and embedded YouTube trailer modal.
  - Multi-city theatre selection and date navigation (Today, Tomorrow, next 7 days).
  - Interactive seat layout with real-time seat availability (Available, Selected, Booked, Reserved).
  - **Seat Locking & Concurrency Protection**: 10-minute temporary seat lock during checkout to prevent double-booking.
  - Razorpay payment gateway integration (supports UPI, Card, Net Banking, and instant test simulation).
  - Instant booking confirmation with printable/downloadable boarding pass ticket (QR/Barcode, theatre, screen, seats).
  - Booking history with Upcoming / Past filters, ticket modal, and one-click cancellation with automated refund and seat release.

---

## 💳 Payment & Commission Architecture
- Customer pays the full ticket amount via the platform payment gateway (Razorpay).
- Backend verifies the HMAC SHA256 payment signature.
- On verification:
  - Seats are permanently marked as `booked`.
  - Configurable platform commission (e.g. 10%) is calculated.
  - Theatre owner's share (e.g. 90%) is credited to the owner's ledger with status `pending`.
  - A unique Booking ID (`CMTX-XXXXXX`) is generated and returned with populated details.
- Admin reviews pending owner amounts and settles payouts with persistent transaction logging.
- If payment fails or is cancelled, reserved seats are automatically released back to `available`.

---

## 📁 Project Architecture

```
cinematix/
├── backend/
│   ├── src/
│   │   ├── config/db.js               # MongoDB Atlas connection
│   │   ├── controllers/
│   │   │   ├── authController.js       # Register, login, profile, owner approval
│   │   │   ├── bookingController.js    # Customer bookings, owner earnings, payouts
│   │   │   ├── movieController.js      # Movie CRUD, TMDB dynamic sync & search
│   │   │   ├── paymentController.js    # Seat locking, Razorpay orders & verification
│   │   │   ├── settingsController.js   # Dynamic platform commission settings
│   │   │   ├── showController.js       # Dynamic seat generation, show scheduling
│   │   │   └── theatreController.js    # Multi-tenant theatre & screen management
│   │   ├── middleware/
│   │   │   └── authMiddleware.js       # protect, adminOnly, ownerOrAdmin
│   │   ├── models/
│   │   │   ├── Booking.js              # Booking records, money split, payment details
│   │   │   ├── Movie.js                # Movie catalog, TMDB ID, trailer, cast, genres
│   │   │   ├── Payout.js               # Settlement transaction ledger
│   │   │   ├── Settings.js             # Platform fee & application configuration
│   │   │   ├── Show.js                 # Shows, dynamic seats, concurrency seat locks
│   │   │   ├── Theatre.js              # Venues, screens, capacities, owner reference
│   │   │   └── User.js                 # Users, roles (customer, owner, admin), approval
│   │   ├── routes/                     # REST API endpoints
│   │   ├── seed/                       # Database seed scripts (admin & owner)
│   │   ├── app.js                      # Express application setup & middleware
│   │   └── server.js                   # Server entrypoint (Port 5000)
│   └── test_e2e.js                     # 17-step end-to-end integration test suite
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── Navbar.jsx              # Brand, navigation, city picker, user menu
    │   │   ├── Footer.jsx              # Footer links, trust badges, copyright
    │   │   ├── Poster.jsx              # Movie poster with fallback handling
    │   │   ├── ProtectedRoute.jsx      # Role-based route guard
    │   │   ├── TicketCard.jsx          # Printable/downloadable boarding pass ticket
    │   │   └── TrailerModal.jsx        # YouTube trailer player modal
    │   ├── pages/
    │   │   ├── Home.jsx                # Hero banner, now showing, upcoming, genres
    │   │   ├── Movies.jsx              # Full movie catalog with search & filters
    │   │   ├── MovieDetail.jsx         # Backdrop banner, trailer, cast, showtimes
    │   │   ├── Theatres.jsx            # City-wise theatre and screen directory
    │   │   ├── SeatSelect.jsx          # Interactive seat map & real-time statuses
    │   │   ├── BookingSummary.jsx      # Order summary & Razorpay payment options
    │   │   ├── BookingSuccess.jsx      # Confirmation with ticket boarding pass
    │   │   ├── MyTickets.jsx           # Upcoming & past tickets, cancellation
    │   │   ├── Profile.jsx             # User account settings & password update
    │   │   ├── Login.jsx               # Sign in with demo quick-fill buttons
    │   │   ├── Register.jsx            # Sign up as Customer or Theatre Owner
    │   │   ├── RegisterSuccess.jsx     # Registration confirmation & pending notice
    │   │   ├── AdminDashboard.jsx      # Analytics, owner approvals, theatres, payouts
    │   │   └── OwnerDashboard.jsx      # Owner earnings, own venues, shows, bookings
    │   ├── api.js                      # Fetch wrapper, currency & date utilities
    │   ├── AuthContext.jsx             # Authentication & user session provider
    │   ├── ToastContext.jsx            # Modern floating toast notifications
    │   └── index.css                   # Premium cinema dark theme design system
    └── index.html                      # Razorpay Checkout script & fonts
```

---

## 🚀 Running the Project

### Prerequisites
- Node.js (v18+)
- MongoDB Atlas (configured in `backend/.env`)

### 1. Start Backend API
```bash
cd backend
npm install
npm run seed:admin     # Seeds admin account: admin@cinematix.com / admin123
npm run seed:owner     # Seeds owner account: owner@cinematix.com / owner123
npm run dev            # Starts backend on http://localhost:5000
```

### 2. Start Frontend App
```bash
cd frontend
npm install
npm run dev            # Starts Vite dev server on http://localhost:5173
```
Visit **http://localhost:5173** in your browser.

---

## 🧪 Testing the Complete Suite
Run the automated 17-step end-to-end integration test:
```bash
cd backend
npm test
```
This tests:
1. Customer registration & JWT token generation
2. Theatre Owner registration (initial `approvalStatus: pending`)
3. Prevention of unapproved owner login (HTTP 403)
4. Admin authentication & owner approval workflow
5. Approved owner authentication
6. Owner creating their own theatre & screen capacities
7. TMDB dynamic movie catalog retrieval
8. Owner scheduling showtimes with dynamic seat generation
9. Concurrency seat reservation & 10-minute seat locking
10. Double-booking conflict rejection (HTTP 409)
11. Razorpay payment verification & booking confirmation
12. Revenue split calculation (platform fee vs owner share)
13. Multi-tenant owner earnings visibility
14. Admin financial dashboard & owner dues tracking
15. Admin payout settlement & persistent transaction recording
16. Booking cancellation & automated refund processing
17. Real-time seat restoration back to `available` in MongoDB

---

## 🔑 Demo Credentials

| Role | Email | Password | Access |
|---|---|---|---|
| **Admin** | `admin@cinematix.com` | `admin123` | Full control, owner approvals, all venues, payouts, TMDB sync |
| **Theatre Owner** | `owner@cinematix.com` | `owner123` | Own theatres, screens, shows, bookings, earnings |
| **Customer** | `arshdeep@gmail.com` | `customer123` | Browse, select seats, Razorpay payment, cancel/refund |
