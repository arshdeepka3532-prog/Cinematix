const mongoose = require("mongoose");

const feedbackSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    booking: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Booking",
      default: null
    },

    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Movie",
      default: null
    },

    overallRating: {
      type: Number,
      required: true,
      min: 1,
      max: 5
    },

    bookingRating: {
      type: Number,
      default: 5,
      min: 1,
      max: 5
    },

    paymentRating: {
      type: Number,
      default: 5,
      min: 1,
      max: 5
    },

    platformRating: {
      type: Number,
      default: 5,
      min: 1,
      max: 5
    },

    category: {
      type: String,
      enum: ["General", "Booking", "Payment", "Theatre Experience", "App UI", "Movie Review"],
      default: "General"
    },

    comment: {
      type: String,
      required: true,
      trim: true,
      maxlength: 1500
    },

    status: {
      type: String,
      enum: ["new", "reviewed", "resolved"],
      default: "new"
    },

    adminNote: {
      type: String,
      default: "",
      trim: true,
      maxlength: 500
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Feedback", feedbackSchema);
