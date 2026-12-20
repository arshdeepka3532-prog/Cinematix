const express = require("express");

const {
  getShows,
  getShow,
  createShow,
  updateShow,
  deleteShow
} = require("../controllers/showController");

const {
  protect,
  ownerOrAdmin
} = require("../middleware/authMiddleware");

const router = express.Router();


// Public routes

router.get("/", getShows);

router.get("/:id", getShow);


// Owner / Admin routes (owner only for own theatre)

router.post(
  "/",
  protect,
  ownerOrAdmin,
  createShow
);

router.put(
  "/:id",
  protect,
  ownerOrAdmin,
  updateShow
);

router.delete(
  "/:id",
  protect,
  ownerOrAdmin,
  deleteShow
);


module.exports = router;