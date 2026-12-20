const express = require("express");
const { submitFeedback, getAllFeedback, getMyFeedback, getMovieReviews, updateFeedback, deleteFeedback } = require("../controllers/feedbackController");
const { protect, adminOnly } = require("../middleware/authMiddleware");

const router = express.Router();

// Public: get customer reviews for a movie
router.get("/movie/:movieId", getMovieReviews);

// Customer: submit feedback or movie review
router.post("/", protect, submitFeedback);

// Customer: get own feedback
router.get("/my", protect, getMyFeedback);

// Admin: get all feedback
router.get("/", protect, adminOnly, getAllFeedback);

// Admin: update feedback status / note
router.put("/:id", protect, adminOnly, updateFeedback);

// Admin: delete feedback
router.delete("/:id", protect, adminOnly, deleteFeedback);

module.exports = router;
