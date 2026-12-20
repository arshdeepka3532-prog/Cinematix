const mongoose = require("mongoose");

const castMemberSchema = new mongoose.Schema(
  {
    name: { type: String, default: "" },
    role: { type: String, default: "" },
    profilePath: { type: String, default: "" }
  },
  { _id: false }
);

const movieSchema = new mongoose.Schema(
  {
    tmdbId: {
      type: Number,
      unique: true,
      sparse: true
    },

    title: {
      type: String,
      required: true,
      trim: true
    },

    overview: {
      type: String,
      default: ""
    },

    posterPath: {
      type: String,
      default: ""
    },

    backdropPath: {
      type: String,
      default: ""
    },

    releaseDate: {
      type: String,
      default: ""
    },

    rating: {
      type: Number,
      default: 0
    },

    genres: {
      type: [String],
      default: ["Action", "Drama"]
    },

    duration: {
      type: String,
      default: "2h 15m"
    },

    language: {
      type: String,
      default: "English",
      trim: true
    },

    trailerUrl: {
      type: String,
      default: ""
    },

    trailerVerified: {
      type: Boolean,
      default: false
    },

    trailerVerifiedAt: {
      type: Date,
      default: null
    },

    cast: {
      type: [castMemberSchema],
      default: []
    },

    status: {
      type: String,
      enum: ["now_showing", "upcoming"],
      default: "now_showing"
    }
  },
  {
    timestamps: true
  }
);

module.exports = mongoose.model("Movie", movieSchema);
