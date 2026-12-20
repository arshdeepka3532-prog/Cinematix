const mongoose = require("mongoose");
const Show = require("../models/Show");
const Movie = require("../models/Movie");
const Theatre = require("../models/Theatre");
const { buildTheatreLocationConditions, matchesTheatreLocation } = require("../utils/locationFilter");
const { getCache, setCache, invalidateCache } = require("../utils/cache");

let lastBulkLockCleanupAt = 0;
const LOCK_CLEANUP_INTERVAL_MS = 15 * 1000;

const releaseExpiredLocksBulk = async () => {
  const now = Date.now();
  if (now - lastBulkLockCleanupAt < LOCK_CLEANUP_INTERVAL_MS) return;
  lastBulkLockCleanupAt = now;
  try {
    await Show.updateMany(
      { "seats.status": "locked", "seats.lockedUntil": { $lt: new Date(now) } },
      {
        $set: {
          "seats.$[expired].status": "available",
          "seats.$[expired].lockedBy": null,
          "seats.$[expired].lockedUntil": null
        }
      },
      {
        arrayFilters: [
          { "expired.status": "locked", "expired.lockedUntil": { $lt: new Date(now) } }
        ]
      }
    );
  } catch (err) {
    console.warn("Bulk lock release warning:", err.message);
  }
};

// Check if user has permission to manage this theatre's shows
const canManageTheatre = (user, theatre) => {
  if (user.role === "admin") return true;
  return (
    user.role === "owner" &&
    theatre.owner &&
    theatre.owner.toString() === user._id.toString()
  );
};

// Dynamic seat layout generator
const generateSeats = (totalSeats) => {
  const seats = [];
  const cols = 10;
  for (let i = 0; i < totalSeats; i++) {
    const rowNumber = Math.floor(i / cols);
    const row = String.fromCharCode(65 + rowNumber);
    const seatNumber = (i % cols) + 1;
    seats.push({
      seatNumber: `${row}${seatNumber}`,
      status: "available",
      lockedBy: null,
      lockedUntil: null
    });
  }
  return seats;
};

// ==========================================
// GET ALL SHOWS (WITH FILTERING & AUTO-UNLOCK)
// ==========================================
const getShows = async (req, res) => {
  try {
    const { movie, theatre, date, city, district, state, includePending, summary } = req.query;
    const isSummary = summary === "true";
    const cacheKey = `shows:list:${JSON.stringify({
      movie: movie || "",
      theatre: theatre || "",
      date: date || "",
      city: city || "",
      district: district || "",
      state: state || "",
      includePending: includePending === "true",
      summary: isSummary
    })}`;
    const cached = getCache(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    const filter = {};

    if (movie) {
      if (!mongoose.isValidObjectId(movie)) {
        return res.status(400).json({ message: "Invalid movie ID" });
      }
      filter.movie = movie;
    }

    if (theatre) {
      if (!mongoose.isValidObjectId(theatre)) {
        return res.status(400).json({ message: "Invalid theatre ID" });
      }
      filter.theatre = theatre;
    }

    if (date) {
      filter.date = date;
    }

    // Pre-filter matching theatres in MongoDB so we do not download unrelated shows/seats
    const theatreQuery = {};
    if (includePending !== "true") {
      theatreQuery.approvalStatus = "approved";
      theatreQuery.status = "active";
    }
    const locConditions = buildTheatreLocationConditions({ state, district, city });
    if (locConditions.length > 0) {
      theatreQuery.$and = locConditions;
    }

    if (Object.keys(theatreQuery).length > 0) {
      const matchingTheatres = await Theatre.find(theatreQuery, "_id").lean();
      const matchingIds = matchingTheatres.map((t) => t._id);

      if (filter.theatre) {
        const matchesSpecific = matchingIds.some(
          (tid) => tid.toString() === filter.theatre.toString()
        );
        if (!matchesSpecific) {
          const emptyPayload = {
            count: 0,
            filters: { movie: movie || null, theatre: theatre || null, date: date || null, city: city || null },
            shows: []
          };
          setCache(cacheKey, emptyPayload, 15 * 1000);
          return res.status(200).json(emptyPayload);
        }
      } else {
        if (matchingIds.length === 0) {
          const emptyPayload = {
            count: 0,
            filters: { movie: movie || null, theatre: theatre || null, date: date || null, city: city || null },
            shows: []
          };
          setCache(cacheKey, emptyPayload, 15 * 1000);
          return res.status(200).json(emptyPayload);
        }
        filter.theatre = { $in: matchingIds };
      }
    }

    let shows;
    if (isSummary) {
      // Lightweight mode for Home location filtering (no seats array, minimal fields)
      shows = await Show.find(filter, "movie theatre screenName date time price")
        .populate("theatre", "name state district city location approvalStatus status")
        .sort({ date: 1, time: 1 })
        .lean();
    } else {
      await releaseExpiredLocksBulk();
      shows = await Show.find(filter, "movie theatre screenName date time price seats.status")
        .populate("movie", "title posterPath language duration genres status releaseDate rating trailerUrl trailerVerified")
        .populate("theatre", "name location state district city approvalStatus status facilities owner")
        .sort({ date: 1, time: 1 })
        .lean();
    }

    // Guard in JS as well for edge cases where theatre.city is empty and location fallback applies
    shows = shows.filter((s) =>
      matchesTheatreLocation(s.theatre, { state, district, city })
    );

    const payload = {
      count: shows.length,
      filters: {
        movie: movie || null,
        theatre: theatre || null,
        date: date || null,
        city: city || null
      },
      shows
    };
    setCache(cacheKey, payload, 15 * 1000);
    res.status(200).json(payload);
  } catch (error) {
    console.error("Get shows error:", error.message);
    res.status(500).json({
      message: "Failed to fetch shows",
      error: error.message
    });
  }
};

// ==========================================
// GET SINGLE SHOW
// ==========================================
const getShow = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid show ID" });
    }

    const show = await Show.findById(req.params.id)
      .populate("movie")
      .populate({
        path: "theatre",
        populate: { path: "owner", select: "name email" }
      });

    if (!show) {
      return res.status(404).json({ message: "Show not found" });
    }

    // Release any expired locks before returning
    if (show.releaseExpiredLocks()) {
      await show.save();
    }

    res.status(200).json(show);
  } catch (error) {
    console.error("Get show error:", error.message);
    res.status(500).json({
      message: "Failed to fetch show",
      error: error.message
    });
  }
};

// ==========================================
// CREATE SHOW
// ==========================================
const createShow = async (req, res) => {
  try {
    const { movie, theatre, screenName, date, time, price } = req.body;

    if (!movie || !theatre || !screenName || !date || !time || price === undefined) {
      return res.status(400).json({
        message: "Movie, theatre, screen, date, time and price are required"
      });
    }

    if (Number(price) <= 0 || Number.isNaN(Number(price))) {
      return res.status(400).json({
        message: "Price must be greater than 0"
      });
    }

    const existingMovie = await Movie.findById(movie);
    if (!existingMovie) {
      return res.status(404).json({ message: "Movie not found" });
    }

    const existingTheatre = await Theatre.findById(theatre);
    if (!existingTheatre) {
      return res.status(404).json({ message: "Theatre not found" });
    }

    // Multi-tenant authorization check
    if (!canManageTheatre(req.user, existingTheatre)) {
      return res.status(403).json({
        message: "You can create shows only for your own theatre"
      });
    }

    if (req.user.role !== "admin" && existingTheatre.approvalStatus !== "approved") {
      return res.status(403).json({
        message: "This theatre is pending Admin approval. Shows can be scheduled once approved."
      });
    }

    // Find requested screen in theatre
    const selectedScreen = existingTheatre.screens.find(
      (screen) => screen.name === screenName
    );

    if (!selectedScreen) {
      return res.status(404).json({
        message: "Screen not found in this theatre"
      });
    }

    // Check duplicate show at same screen, date, and time
    const existingShow = await Show.findOne({
      theatre,
      screenName,
      date,
      time
    });

    if (existingShow) {
      return res.status(409).json({
        message: "A show already exists at this theatre, screen, date and time"
      });
    }

    // Generate dynamic seat layout
    const seats = generateSeats(selectedScreen.totalSeats);

    const show = await Show.create({
      movie,
      theatre,
      screenName,
      date,
      time,
      price: Number(price),
      seats
    });

    const populatedShow = await Show.findById(show._id)
      .populate("movie")
      .populate("theatre");

    invalidateCache("shows:");

    res.status(201).json({
      message: "Show created successfully",
      show: populatedShow
    });
  } catch (error) {
    console.error("Create show error:", error.message);
    res.status(400).json({
      message: "Failed to create show",
      error: error.message
    });
  }
};

// ==========================================
// UPDATE SHOW
// ==========================================
const updateShow = async (req, res) => {
  try {
    const { movie, theatre, screenName, date, time, price } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid show ID" });
    }

    const show = await Show.findById(req.params.id);
    if (!show) {
      return res.status(404).json({ message: "Show not found" });
    }

    // Multi-tenant check
    const currentShowTheatre = await Theatre.findById(show.theatre);
    if (!currentShowTheatre || !canManageTheatre(req.user, currentShowTheatre)) {
      return res.status(403).json({
        message: "You can edit shows only of your own theatre"
      });
    }

    if (movie) {
      const existingMovie = await Movie.findById(movie);
      if (!existingMovie) {
        return res.status(404).json({ message: "Movie not found" });
      }
      show.movie = movie;
    }

    if (theatre) {
      const existingTheatre = await Theatre.findById(theatre);
      if (!existingTheatre) {
        return res.status(404).json({ message: "Theatre not found" });
      }
      if (!canManageTheatre(req.user, existingTheatre)) {
        return res.status(403).json({
          message: "You can move shows only to your own theatre"
        });
      }
      show.theatre = theatre;
    }

    if (screenName) {
      const currentTheatre = await Theatre.findById(show.theatre);
      const screen = currentTheatre?.screens.find((s) => s.name === screenName);
      if (!screen) {
        return res.status(404).json({ message: "Screen not found in this theatre" });
      }
      show.screenName = screenName;
    }

    if (date) show.date = date;
    if (time) show.time = time;

    // Check for duplicate/overlapping show on same screen, date, and time
    const conflictShow = await Show.findOne({
      theatre: show.theatre,
      screenName: show.screenName,
      date: show.date,
      time: show.time,
      _id: { $ne: show._id }
    });

    if (conflictShow) {
      return res.status(409).json({
        message: "Another show already exists at this theatre, screen, date and time"
      });
    }

    if (price !== undefined) {
      if (Number(price) <= 0 || Number.isNaN(Number(price))) {
        return res.status(400).json({ message: "Price must be greater than 0" });
      }
      show.price = Number(price);
    }

    await show.save();

    const updatedShow = await Show.findById(show._id)
      .populate("movie")
      .populate("theatre");

    invalidateCache("shows:");

    res.status(200).json({
      message: "Show updated successfully",
      show: updatedShow
    });
  } catch (error) {
    console.error("Update show error:", error.message);
    res.status(400).json({
      message: "Failed to update show",
      error: error.message
    });
  }
};

// ==========================================
// DELETE SHOW
// ==========================================
const deleteShow = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid show ID" });
    }

    const show = await Show.findById(req.params.id);
    if (!show) {
      return res.status(404).json({ message: "Show not found" });
    }

    // Multi-tenant check
    const showTheatre = await Theatre.findById(show.theatre);
    if (!showTheatre || !canManageTheatre(req.user, showTheatre)) {
      return res.status(403).json({
        message: "You can delete shows only of your own theatre"
      });
    }

    await show.deleteOne();
    invalidateCache("shows:");

    res.status(200).json({
      message: "Show deleted successfully"
    });
  } catch (error) {
    console.error("Delete show error:", error.message);
    res.status(500).json({
      message: "Failed to delete show",
      error: error.message
    });
  }
};

module.exports = {
  getShows,
  getShow,
  createShow,
  updateShow,
  deleteShow
};
