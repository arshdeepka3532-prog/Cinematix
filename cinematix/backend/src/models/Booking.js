const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    bookingId: {
      type: String,
      unique: true,
      required: true,
      default: () => "CMTX-" + Math.floor(100000 + Math.random() * 900000)
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    show: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Show",
      required: true
    },

    // Denormalized theatre reference for fast queries
    theatre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Theatre",
      required: true
    },

    // Theatre owner at time of booking (null if platform-managed theatre)
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    seats: {
      type: [String],
      required: true
    },

    ticketPrice: {
      type: Number,
      default: 0
    },

    // ---------- FINANCIAL BREAKDOWN ----------

    totalAmount: {
      type: Number,
      required: true,
      min: 0
    },

    platformFeePercent: {
      type: Number,
      default: 10
    },

    // Goes to admin / platform
    platformFee: {
      type: Number,
      default: 0,
      min: 0
    },

    // Goes to theatre owner
    ownerAmount: {
      type: Number,
      default: 0,
      min: 0
    },

    // pending  = admin has not yet settled the owner's share
    // paid     = admin settled the owner's share
    // refunded = booking cancelled, share removed
    ownerPayoutStatus: {
      type: String,
      enum: ["pending", "paid", "refunded"],
      default: "pending"
    },

    paymentStatus: {
      type: String,
      enum: ["pending", "paid", "failed", "refunded"],
      default: "pending"
    },

    bookingStatus: {
      type: String,
      enum: ["confirmed", "cancelled", "payment_failed"],
      default: "confirmed"
    },

    paymentDetails: {
      orderId: { type: String, default: "" },
      paymentId: { type: String, default: "" },
      signature: { type: String, default: "" },
      paymentMethod: { type: String, default: "Razorpay" }
    },

    cancelledAt: {
      type: Date,
      default: null
    },

    refundAmount: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Booking", bookingSchema);
