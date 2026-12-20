const mongoose = require("mongoose");

const seatCategorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      default: "Standard",
      trim: true
    },
    priceMultiplier: {
      type: Number,
      default: 1.0,
      min: 0.5
    },
    rows: {
      type: [String],
      default: []
    }
  },
  { _id: false }
);

const screenSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    totalSeats: {
      type: Number,
      required: true,
      min: 1,
      default: 60
    },

    screenType: {
      type: String,
      enum: ["2D", "3D", "IMAX", "4DX", "Dolby Atmos"],
      default: "2D"
    },

    seatingLayout: {
      rows: { type: Number, default: 6 },
      cols: { type: Number, default: 10 }
    },

    seatCategories: {
      type: [seatCategorySchema],
      default: [
        { name: "Silver", priceMultiplier: 1.0, rows: ["A", "B"] },
        { name: "Gold", priceMultiplier: 1.25, rows: ["C", "D"] },
        { name: "Platinum", priceMultiplier: 1.5, rows: ["E", "F"] }
      ]
    }
  },
  {
    _id: true
  }
);

const theatreSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },

    location: {
      type: String,
      required: true,
      trim: true
    },

    state: {
      type: String,
      default: "Himachal Pradesh",
      trim: true
    },

    district: {
      type: String,
      default: "Shimla",
      trim: true
    },

    city: {
      type: String,
      default: function () {
        return this.location ? this.location.split(",")[0].trim() : "Chandigarh";
      },
      trim: true
    },

    address: {
      type: String,
      default: "",
      trim: true
    },

    image: {
      type: String,
      default: "",
      trim: true
    },

    // Theatre owner (User with role "owner").
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null
    },

    // Admin approval workflow for theatres:
    // When owner adds a theatre, it is "pending" and inactive until approved
    approvalStatus: {
      type: String,
      enum: ["pending", "approved", "rejected"],
      default: "approved"
    },

    // Configurable theatre-wise commission percentage (optional override).
    // If null, the platform-wide fee from Settings is used.
    commissionPercent: {
      type: Number,
      default: null,
      min: 0,
      max: 100
    },

    screens: {
      type: [screenSchema],
      default: []
    },

    status: {
      type: String,
      enum: ["active", "inactive"],
      default: "active"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Theatre", theatreSchema);
