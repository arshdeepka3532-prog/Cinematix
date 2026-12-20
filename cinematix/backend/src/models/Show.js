const mongoose = require("mongoose");

const seatSchema = new mongoose.Schema(
  {
    seatNumber: {
      type: String,
      required: true
    },

    status: {
      type: String,
      enum: ["available", "locked", "booked"],
      default: "available"
    },

    // Temporary lock for concurrency handling during checkout
    lockedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    lockedUntil: {
      type: Date,
      default: null
    }
  },
  {
    _id: false
  }
);

const showSchema = new mongoose.Schema(
  {
    movie: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Movie",
      required: true
    },

    theatre: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Theatre",
      required: true
    },

    screenName: {
      type: String,
      required: true
    },

    date: {
      type: String,
      required: true
    },

    time: {
      type: String,
      required: true
    },

    price: {
      type: Number,
      required: true,
      min: 1
    },

    seats: {
      type: [seatSchema],
      default: []
    }
  },
  {
    timestamps: true
  }
);

// Method to release any expired seat locks automatically
showSchema.methods.releaseExpiredLocks = function () {
  const now = new Date();
  let modified = false;

  for (const seat of this.seats) {
    if (seat.status === "locked" && seat.lockedUntil && seat.lockedUntil < now) {
      seat.status = "available";
      seat.lockedBy = null;
      seat.lockedUntil = null;
      modified = true;
    }
  }

  return modified;
};

showSchema.index({ movie: 1, date: 1, time: 1 });
showSchema.index({ theatre: 1, date: 1, time: 1 });
showSchema.index({ date: 1, time: 1 });

module.exports = mongoose.model("Show", showSchema);
