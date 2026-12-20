const express = require("express");

const {
  getMovies,
  getMovie,
  getMovieTrailer,
  createMovie,
  updateMovie,
  deleteMovie,
  syncTMDBMovies,
  searchTMDB
} = require("../controllers/movieController");

const {
  protect,
  adminOnly
} = require("../middleware/authMiddleware");

const router = express.Router();

// Public routes - list movies
router.get("/", getMovies);

// Fixed paths before /:id wildcard
router.post("/sync/tmdb", protect, adminOnly, syncTMDBMovies);
router.get("/search/tmdb", protect, adminOnly, searchTMDB);

// Public movie trailer fetcher
router.get("/:id/trailer", getMovieTrailer);

// Public movie details by ID
router.get("/:id", getMovie);

// Admin movie CRUD
router.post("/", protect, adminOnly, createMovie);
router.put("/:id", protect, adminOnly, updateMovie);
router.delete("/:id", protect, adminOnly, deleteMovie);

module.exports = router;
