const express = require("express");

const {
  createBooking,
  getMyBookings,
  getBooking,
  cancelBooking,
  getAllBookings,
  getOwnerBookings,
  getOwnerEarnings,
  getAdminEarnings,
  settleOwnerPayout,
  getPayouts
} = require("../controllers/bookingController");

const {
  protect,
  adminOnly,
  ownerOrAdmin
} = require("../middleware/authMiddleware");

const router = express.Router();

// Fixed paths must stay ABOVE "/:id"
router.get("/my", protect, getMyBookings);
router.get("/owner", protect, ownerOrAdmin, getOwnerBookings);
router.get("/owner/earnings", protect, ownerOrAdmin, getOwnerEarnings);
router.get("/admin/earnings", protect, adminOnly, getAdminEarnings);
router.get("/payouts", protect, ownerOrAdmin, getPayouts);
router.put("/payouts/owner/:ownerId", protect, adminOnly, settleOwnerPayout);

// Admin get all bookings
router.get("/", protect, adminOnly, getAllBookings);

// Direct create booking (fallback)
router.post("/", protect, createBooking);

// Single booking by ID
router.get("/:id", protect, getBooking);

// Cancel booking
router.put("/:id/cancel", protect, cancelBooking);

module.exports = router;
