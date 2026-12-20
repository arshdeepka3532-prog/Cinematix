const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true
    },

    password: {
      type: String,
      required: true
    },

    // customer = normal ticket buyer
    // owner    = theatre owner (independently manages own theatres, screens, shows, earnings)
    // admin    = platform admin (manages all, approves owners, commissions, payouts)
    role: {
      type: String,
      enum: ["customer", "owner", "admin"],
      default: "customer"
    },

    phone: {
      type: String,
      default: "",
      trim: true
    },

    // Account status: Active vs Deactivated by Admin
    isActive: {
      type: Boolean,
      default: true
    },

    // Approval workflow for theatre owners:
    // When owner registers, approvalStatus is "pending" and isApproved is false
    // Admin must review and approve before owner can access owner features
    isApproved: {
      type: Boolean,
      default: true
    },

    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved"
    },

    // Distinguishes trusted/admin-created pre-approved owners from normal registrations
    isPreApproved: {
      type: Boolean,
      default: false
    },

    theatreName: {
      type: String,
      default: "",
      trim: true
    },

    city: {
      type: String,
      default: "",
      trim: true
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("User", userSchema);
