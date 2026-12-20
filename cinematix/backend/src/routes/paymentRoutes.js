const express = require("express");
const {
  createPaymentOrder,
  verifyPaymentAndBook,
  cancelSeatLock
} = require("../controllers/paymentController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

router.post("/create-order", protect, createPaymentOrder);
router.post("/verify", protect, verifyPaymentAndBook);
router.post("/cancel-lock", protect, cancelSeatLock);

module.exports = router;
