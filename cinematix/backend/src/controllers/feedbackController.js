const Feedback = require("../models/Feedback");
const Booking = require("../models/Booking");

// ── POST /api/feedback ─────────────────────────────────────────────
// Submit feedback or movie review (authenticated customers)
const submitFeedback = async (req, res) => {
  try {
    const {
      overallRating,
      bookingRating,
      paymentRating,
      platformRating,
      category,
      comment,
      booking,
      movie
    } = req.body;

    if (!overallRating || !comment) {
      return res.status(400).json({ message: "Overall rating and comment are required" });
    }

    // If reviewing a specific booking, verify ownership and update/prevent duplicate review
    if (booking) {
      const bookingDoc = await Booking.findById(booking);
      if (!bookingDoc || bookingDoc.user.toString() !== req.user._id.toString()) {
        return res.status(403).json({ message: "You can only review your own completed bookings" });
      }

      const existingReview = await Feedback.findOne({
        user: req.user._id,
        booking
      });

      if (existingReview) {
        existingReview.overallRating = overallRating;
        existingReview.comment = comment;
        existingReview.category = category || existingReview.category;
        if (movie) existingReview.movie = movie;
        await existingReview.save();
        const populated = await Feedback.findById(existingReview._id)
          .populate("movie", "title posterPath")
          .populate("booking", "bookingId");
        return res.status(200).json({
          message: "Your movie review has been updated!",
          feedback: populated
        });
      }
    }

    const feedback = await Feedback.create({
      user: req.user._id,
      booking: booking || null,
      movie: movie || null,
      overallRating,
      bookingRating: bookingRating || 5,
      paymentRating: paymentRating || 5,
      platformRating: platformRating || 5,
      category: category || (movie ? "Movie Review" : "General"),
      comment
    });

    const populated = await Feedback.findById(feedback._id)
      .populate("movie", "title posterPath")
      .populate("booking", "bookingId");

    res.status(201).json({ message: "Thank you for your feedback!", feedback: populated });
  } catch (err) {
    console.error("submitFeedback error:", err);
    res.status(500).json({ message: "Failed to submit feedback" });
  }
};

// ── GET /api/feedback ──────────────────────────────────────────────
// Get all feedback (admin only)
const getAllFeedback = async (req, res) => {
  try {
    const { category, page = 1, limit = 20 } = req.query;
    const filter = category && category !== "All" ? { category } : {};

    const [feedbacks, total] = await Promise.all([
      Feedback.find(filter)
        .populate("user", "name email")
        .populate("booking", "_id bookingId")
        .populate("movie", "title")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(Number(limit)),
      Feedback.countDocuments(filter)
    ]);

    // Compute averages across all documents (not just this page)
    const agg = await Feedback.aggregate([
      {
        $group: {
          _id: null,
          avgOverall: { $avg: "$overallRating" },
          avgBooking: { $avg: "$bookingRating" },
          avgPayment: { $avg: "$paymentRating" },
          avgPlatform: { $avg: "$platformRating" },
          count: { $sum: 1 }
        }
      }
    ]);

    const averages = agg[0] || { avgOverall: 0, avgBooking: 0, avgPayment: 0, avgPlatform: 0, count: 0 };

    res.json({ feedbacks, total, averages, page: Number(page), limit: Number(limit) });
  } catch (err) {
    console.error("getAllFeedback error:", err);
    res.status(500).json({ message: "Failed to fetch feedback" });
  }
};

// ── GET /api/feedback/my ───────────────────────────────────────────
// Get current user's feedback
const getMyFeedback = async (req, res) => {
  try {
    const feedbacks = await Feedback.find({ user: req.user._id })
      .populate("movie", "title posterPath")
      .populate("booking", "bookingId")
      .sort({ createdAt: -1 });
    res.json({ feedbacks });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch your feedback" });
  }
};

// ── GET /api/feedback/movie/:movieId ───────────────────────────────
// Public: get verified customer reviews for a specific movie
const getMovieReviews = async (req, res) => {
  try {
    const reviews = await Feedback.find({ movie: req.params.movieId })
      .populate("user", "name")
      .sort({ createdAt: -1 });
    const count = reviews.length;
    const avgRating =
      count > 0
        ? Math.round((reviews.reduce((sum, r) => sum + (r.overallRating || 0), 0) / count) * 10) / 10
        : 0;
    res.json({ reviews, count, avgRating });
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch movie reviews" });
  }
};

// ── PUT /api/feedback/:id ──────────────────────────────────────────
// Update feedback status / admin note (admin only)
const updateFeedback = async (req, res) => {
  try {
    const { status, adminNote } = req.body;
    const feedback = await Feedback.findById(req.params.id);
    if (!feedback) {
      return res.status(404).json({ message: "Feedback not found" });
    }

    if (status && ["new", "reviewed", "resolved"].includes(status)) {
      feedback.status = status;
    }
    if (adminNote !== undefined) {
      feedback.adminNote = String(adminNote).trim();
    }

    await feedback.save();
    const populated = await Feedback.findById(feedback._id).populate("user", "name email");
    res.json({ message: "Feedback updated", feedback: populated });
  } catch (err) {
    res.status(500).json({ message: "Failed to update feedback" });
  }
};

// ── DELETE /api/feedback/:id ───────────────────────────────────────
// Delete feedback (admin only)
const deleteFeedback = async (req, res) => {
  try {
    const feedback = await Feedback.findById(req.params.id);
    if (!feedback) {
      return res.status(404).json({ message: "Feedback not found" });
    }
    await feedback.deleteOne();
    res.json({ message: "Feedback deleted successfully" });
  } catch (err) {
    res.status(500).json({ message: "Failed to delete feedback" });
  }
};

module.exports = { submitFeedback, getAllFeedback, getMyFeedback, getMovieReviews, updateFeedback, deleteFeedback };
