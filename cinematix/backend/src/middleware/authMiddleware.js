const jwt = require("jsonwebtoken");
const User = require("../models/User");

// ============================
// PROTECT ROUTE
// ============================
const protect = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    // Check authorization header
    if (!authHeader) {
      return res.status(401).json({
        message: "No authorization header"
      });
    }

    // Check Bearer format
    if (!authHeader.startsWith("Bearer ")) {
      return res.status(401).json({
        message: "Invalid authorization format"
      });
    }

    // Extract token
    const token = authHeader.split(" ")[1];

    // Verify token
    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET
    );

    // Find user
    const user = await User.findById(decoded.id).select(
      "-password"
    );

    if (!user) {
      return res.status(401).json({
        message: "User not found"
      });
    }

    // Attach user to request
    req.user = user;

    next();
  } catch (error) {
    return res.status(401).json({
      message: "Invalid or expired token"
    });
  }
};

// Fixed single Administrator email
const FIXED_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@cinematix.com").toLowerCase();

// ============================
// ADMIN ONLY
// ============================
const adminOnly = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      message: "Not authenticated"
    });
  }

  if (req.user.role !== "admin" || req.user.email?.toLowerCase() !== FIXED_ADMIN_EMAIL) {
    return res.status(403).json({
      message: "Fixed Platform Admin access required"
    });
  }

  next();
};

// ============================
// OWNER OR ADMIN
// ============================
const ownerOrAdmin = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({
      message: "Not authenticated"
    });
  }

  if (
    req.user.role !== "owner" &&
    req.user.role !== "admin"
  ) {
    return res.status(403).json({
      message: "Theatre owner or admin access required"
    });
  }

  next();
};

module.exports = {
  protect,
  adminOnly,
  ownerOrAdmin
};
