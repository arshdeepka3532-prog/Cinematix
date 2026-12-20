const express = require("express");

const {
  getTheatres,
  getMyTheatres,
  getTheatre,
  createTheatre,
  updateTheatre,
  assignOwner,
  deleteTheatre,
  getAllTheatres,
  approveTheatre,
  addScreen,
  updateScreen,
  deleteScreen
} = require("../controllers/theatreController");

const {
  protect,
  adminOnly,
  ownerOrAdmin
} = require("../middleware/authMiddleware");

const router = express.Router();

// Fixed paths MUST be before /:id wildcard
router.get("/", getTheatres);
router.get("/mine", protect, ownerOrAdmin, getMyTheatres);
router.get("/all", protect, adminOnly, getAllTheatres);  // admin-only: all theatres incl. inactive

// Screen management routes (before /:id wildcard or using subpaths)
router.post("/:id/screens", protect, ownerOrAdmin, addScreen);
router.put("/:id/screens/:screenId", protect, ownerOrAdmin, updateScreen);
router.delete("/:id/screens/:screenId", protect, ownerOrAdmin, deleteScreen);

// Admin-only route to approve/reject theatre
router.put("/:id/approve", protect, adminOnly, approveTheatre);

// Admin-only route to assign/change owner
router.put("/:id/owner", protect, adminOnly, assignOwner);

// Wildcard param route (after fixed & specific paths)
router.get("/:id", getTheatre);

// Owner / Admin routes
router.post("/", protect, ownerOrAdmin, createTheatre);
router.put("/:id", protect, ownerOrAdmin, updateTheatre);
router.delete("/:id", protect, ownerOrAdmin, deleteTheatre);

module.exports = router;
