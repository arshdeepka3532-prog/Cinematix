const express = require("express");

const {
  register,
  login,
  getMe,
  updateProfile,
  getUsers,
  toggleUserStatus,
  approveOwner,
  createOwner,
  getOwners,
  deleteUser
} = require("../controllers/authController");

const {
  protect,
  adminOnly
} = require("../middleware/authMiddleware");

const router = express.Router();

// Public auth routes
router.post("/register", register);
router.post("/login", login);

// Authenticated user profile
router.get("/me", protect, getMe);
router.put("/profile", protect, updateProfile);

// Admin user management & owner approvals
router.get("/users", protect, adminOnly, getUsers);
router.put("/users/:id/status", protect, adminOnly, toggleUserStatus);
router.put("/owners/:id/approve", protect, adminOnly, approveOwner);
router.post("/owners", protect, adminOnly, createOwner);
router.get("/owners", protect, adminOnly, getOwners);
router.delete("/users/:id", protect, adminOnly, deleteUser);

module.exports = router;
