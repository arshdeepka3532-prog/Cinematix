const crypto = require("crypto");
const mongoose = require("mongoose");
const Razorpay = require("razorpay");
const Show = require("../models/Show");
const Theatre = require("../models/Theatre");
const Booking = require("../models/Booking");
const Settings = require("../models/Settings");
const { invalidateCache } = require("../utils/cache");
const { isShowCompleted } = require("../utils/showTime");

const round2 = (num) => Math.round(num * 100) / 100;

// Initialize Razorpay instance if keys are present
let razorpayInstance = null;
if (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET) {
  try {
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET
    });
  } catch (err) {
    console.warn("Razorpay instance init warning:", err.message);
  }
}

// ==========================================
// CREATE PAYMENT ORDER & LOCK SEATS
// ==========================================
const createPaymentOrder = async (req, res) => {
  try {
    if (req.user && (req.user.role === "admin" || req.user.role === "owner")) {
      return res.status(403).json({
        message: `${req.user.role === "admin" ? "Administrators" : "Theatre owners"} cannot book tickets. Please use a customer account.`
      });
    }

    const { showId, seats } = req.body;

    if (!showId || !seats || !Array.isArray(seats) || seats.length === 0) {
      return res.status(400).json({
        message: "Valid show ID and at least one seat are required"
      });
    }

    if (!mongoose.isValidObjectId(showId)) {
      return res.status(400).json({ message: "Invalid show ID" });
    }

    const show = await Show.findById(showId).populate("theatre movie");
    if (!show) {
      return res.status(404).json({ message: "Show not found" });
    }

    if (isShowCompleted(show.date, show.time)) {
      return res.status(400).json({
        message: "This show has already been completed. You cannot book tickets for a completed show."
      });
    }

    // Release any stale locks before checking availability
    show.releaseExpiredLocks();

    // Check if show is Housefull
    const availableSeatsCount = show.seats.filter((s) => s.status === "available").length;
    if (availableSeatsCount === 0) {
      return res.status(400).json({
        message: "This show is Housefull. No more seats are available."
      });
    }

    const uniqueSeats = [...new Set(seats)];
    const now = new Date();
    const lockUntil = new Date(now.getTime() + 10 * 60 * 1000); // 10 minutes lock

    // Verify each seat
    for (const seatNumber of uniqueSeats) {
      const seat = show.seats.find((s) => s.seatNumber === seatNumber);
      if (!seat) {
        return res.status(400).json({
          message: `Seat ${seatNumber} does not exist in this show`
        });
      }

      if (seat.status === "booked") {
        return res.status(409).json({
          message: `Seat ${seatNumber} is already booked`
        });
      }

      // Check if locked by another user
      if (
        seat.status === "locked" &&
        seat.lockedBy &&
        seat.lockedBy.toString() !== req.user._id.toString() &&
        seat.lockedUntil &&
        seat.lockedUntil > now
      ) {
        return res.status(409).json({
          message: `Seat ${seatNumber} is currently held by another customer. Please select another seat.`
        });
      }
    }

    // Atomically lock the selected seats for this customer
    for (const seatNumber of uniqueSeats) {
      const seat = show.seats.find((s) => s.seatNumber === seatNumber);
      seat.status = "locked";
      seat.lockedBy = req.user._id;
      seat.lockedUntil = lockUntil;
    }

    await show.save();
    invalidateCache("shows:");

    const totalAmount = round2(show.price * uniqueSeats.length);
    const amountInPaise = Math.round(totalAmount * 100);

    let orderId = `order_sim_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    let realOrderCreated = false;

    // If Razorpay instance is active, attempt order creation with API
    if (razorpayInstance && process.env.RAZORPAY_KEY_ID && !process.env.RAZORPAY_KEY_ID.includes("CinematixDemo")) {
      try {
        const order = await razorpayInstance.orders.create({
          amount: amountInPaise,
          currency: "INR",
          receipt: `rcpt_${show._id.toString().slice(-4)}_${Date.now().toString().slice(-6)}`,
          notes: {
            showId: show._id.toString(),
            movie: show.movie?.title,
            seats: uniqueSeats.join(",")
          }
        });
        orderId = order.id;
        realOrderCreated = true;
      } catch (rzpErr) {
        console.warn("Razorpay order API error (falling back to standard order ID):", rzpErr.message);
      }
    }

    res.status(200).json({
      success: true,
      orderId,
      amount: amountInPaise,
      currency: "INR",
      keyId: realOrderCreated ? process.env.RAZORPAY_KEY_ID : "rzp_test_CinematixDemo",
      totalAmount,
      seats: uniqueSeats,
      show: {
        id: show._id,
        movieTitle: show.movie?.title,
        theatreName: show.theatre?.name,
        date: show.date,
        time: show.time,
        price: show.price
      },
      lockExpiresAt: lockUntil
    });
  } catch (error) {
    console.error("Create payment order error:", error.message);
    res.status(500).json({
      message: "Failed to initiate payment",
      error: error.message
    });
  }
};

// ==========================================
// VERIFY PAYMENT & CONFIRM BOOKING
// ==========================================
const verifyPaymentAndBook = async (req, res) => {
  try {
    if (req.user && (req.user.role === "admin" || req.user.role === "owner")) {
      return res.status(403).json({
        message: `${req.user.role === "admin" ? "Administrators" : "Theatre owners"} cannot book tickets. Please use a customer account.`
      });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      showId,
      seats,
      paymentMethod = "Razorpay"
    } = req.body;

    if (!showId || !seats || !Array.isArray(seats) || seats.length === 0) {
      return res.status(400).json({
        message: "Show ID and seats are required"
      });
    }

    const show = await Show.findById(showId);
    if (!show) {
      return res.status(404).json({ message: "Show not found" });
    }

    if (isShowCompleted(show.date, show.time)) {
      let released = false;
      for (const seatNumber of seats) {
        const seat = show.seats.find((s) => s.seatNumber === seatNumber);
        if (seat && seat.status === "locked" && seat.lockedBy?.toString() === req.user._id.toString()) {
          seat.status = "available";
          seat.lockedBy = null;
          seat.lockedUntil = null;
          released = true;
        }
      }
      if (released) {
        await show.save();
        invalidateCache("shows:");
      }
      return res.status(400).json({
        message: "This show has already been completed. You cannot book tickets for a completed show."
      });
    }

    const theatre = await Theatre.findById(show.theatre);
    if (!theatre) {
      return res.status(404).json({ message: "Theatre not found" });
    }

    // Verify payment signature
    let isSignatureValid = false;

    // Check simulation / test bypass
    const isSimulated =
      razorpay_signature === "simulated_success" ||
      !razorpay_signature ||
      (process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_ID.includes("CinematixDemo"));

    if (isSimulated) {
      isSignatureValid = true;
    } else if (process.env.RAZORPAY_KEY_SECRET && razorpay_order_id && razorpay_payment_id) {
      const generatedSignature = crypto
        .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
        .update(`${razorpay_order_id}|${razorpay_payment_id}`)
        .digest("hex");

      isSignatureValid = generatedSignature === razorpay_signature;
    }

    if (!isSignatureValid) {
      // Payment failed or tempered -> Release seat locks immediately!
      for (const seatNumber of seats) {
        const seat = show.seats.find((s) => s.seatNumber === seatNumber);
        if (seat && seat.status === "locked" && seat.lockedBy?.toString() === req.user._id.toString()) {
          seat.status = "available";
          seat.lockedBy = null;
          seat.lockedUntil = null;
        }
      }
      await show.save();
    invalidateCache("shows:");

      return res.status(400).json({
        message: "Payment verification failed. Your reserved seats have been released."
      });
    }

    // Mark seats as BOOKED permanently
    for (const seatNumber of seats) {
      const seat = show.seats.find((s) => s.seatNumber === seatNumber);
      if (seat) {
        seat.status = "booked";
        seat.lockedBy = null;
        seat.lockedUntil = null;
      }
    }
    await show.save();
    invalidateCache("shows:");

    // Financial calculations
    const totalAmount = round2(show.price * seats.length);

    // Get dynamic platform fee percentage from Settings
    const settings = await Settings.getSettings();
    const platformFeePercent = settings.platformFeePercent;

    let platformFee = 0;
    let ownerAmount = 0;

    if (theatre.owner) {
      platformFee = round2((totalAmount * platformFeePercent) / 100);
      ownerAmount = round2(totalAmount - platformFee);
    } else {
      // Platform-managed theatre: 100% stays with platform
      platformFee = round2(totalAmount);
      ownerAmount = 0;
    }

    // Generate readable Booking ID
    const randomCode = Math.floor(100000 + Math.random() * 900000);
    const bookingId = `CMTX-${randomCode}`;

    const booking = await Booking.create({
      bookingId,
      user: req.user._id,
      show: show._id,
      theatre: theatre._id,
      owner: theatre.owner || null,
      seats,
      ticketPrice: show.price,
      totalAmount,
      platformFeePercent,
      platformFee,
      ownerAmount,
      ownerPayoutStatus: "pending",
      paymentStatus: "paid",
      bookingStatus: "confirmed",
      paymentDetails: {
        orderId: razorpay_order_id || `order_${Date.now()}`,
        paymentId: razorpay_payment_id || `pay_${Date.now()}`,
        signature: razorpay_signature || "verified",
        paymentMethod
      }
    });

    const populatedBooking = await Booking.findById(booking._id)
      .populate("user", "name email phone")
      .populate({
        path: "show",
        populate: [
          { path: "movie" },
          { path: "theatre" }
        ]
      });

    res.status(201).json({
      success: true,
      message: "Payment successful! Booking confirmed.",
      booking: populatedBooking
    });
  } catch (error) {
    console.error("Payment verification error:", error.message);
    res.status(500).json({
      message: "Failed to confirm booking after payment",
      error: error.message
    });
  }
};

// ==========================================
// RELEASE SEAT LOCKS (CANCEL OR BACK BUTTON)
// ==========================================
const cancelSeatLock = async (req, res) => {
  try {
    const { showId, seats } = req.body;

    if (!showId || !seats || !Array.isArray(seats)) {
      return res.status(400).json({ message: "Show ID and seats are required" });
    }

    const show = await Show.findById(showId);
    if (!show) {
      return res.status(404).json({ message: "Show not found" });
    }

    if (isShowCompleted(show.date, show.time)) {
      let released = false;
      for (const seatNumber of seats) {
        const seat = show.seats.find((s) => s.seatNumber === seatNumber);
        if (seat && seat.status === "locked" && seat.lockedBy?.toString() === req.user._id.toString()) {
          seat.status = "available";
          seat.lockedBy = null;
          seat.lockedUntil = null;
          released = true;
        }
      }
      if (released) {
        await show.save();
        invalidateCache("shows:");
      }
      return res.status(400).json({
        message: "This show has already been completed. You cannot book tickets for a completed show."
      });
    }

    let modified = false;
    for (const seatNumber of seats) {
      const seat = show.seats.find((s) => s.seatNumber === seatNumber);
      if (
        seat &&
        seat.status === "locked" &&
        seat.lockedBy &&
        seat.lockedBy.toString() === req.user._id.toString()
      ) {
        seat.status = "available";
        seat.lockedBy = null;
        seat.lockedUntil = null;
        modified = true;
      }
    }

    if (modified) {
      await show.save();
    invalidateCache("shows:");
    }

    res.status(200).json({
      success: true,
      message: "Seat reservation released successfully"
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createPaymentOrder,
  verifyPaymentAndBook,
  cancelSeatLock
};
