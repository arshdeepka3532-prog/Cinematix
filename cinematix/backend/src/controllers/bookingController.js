const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Show = require("../models/Show");
const Theatre = require("../models/Theatre");
const User = require("../models/User");
const Settings = require("../models/Settings");
const Payout = require("../models/Payout");
const { invalidateCache } = require("../utils/cache");
const { isShowCompleted, toAppDateKey } = require("../utils/showTime");

const round2 = (number) => Math.round(number * 100) / 100;

// Populates all related models for a booking query
const populateBooking = (query) =>
  query
    .populate("user", "name email phone")
    .populate({
      path: "show",
      populate: [
        { path: "movie" },
        { path: "theatre" }
      ]
    })
    .populate("theatre", "name location city")
    .populate("owner", "name email phone theatreName");

// Scope helper: Owner only sees own bookings, Admin sees all
const ownerScope = async (user) => {
  if (user.role === "admin") return {};
  const myTheatres = await Theatre.find({ owner: user._id }).select("_id");
  const theatreIds = myTheatres.map((t) => t._id);
  return {
    $or: [
      { owner: user._id },
      { theatre: { $in: theatreIds } }
    ]
  };
};

// Date as YYYY-MM-DD in app timezone
const dateKey = (date) => toAppDateKey(date);

// ==========================================
// CREATE BOOKING (DIRECT / DEMO BACKUP)
// ==========================================
const createBooking = async (req, res) => {
  try {
    if (req.user && (req.user.role === "admin" || req.user.role === "owner")) {
      return res.status(403).json({
        message: `${req.user.role === "admin" ? "Administrators" : "Theatre owners"} cannot book tickets. Please use a customer account.`
      });
    }

    const { showId, seats } = req.body;

    if (!showId || !seats || !Array.isArray(seats) || seats.length === 0) {
      return res.status(400).json({
        message: "Show ID and an array of seats are required"
      });
    }

    const uniqueSeats = [...new Set(seats)];
    if (uniqueSeats.length !== seats.length) {
      return res.status(400).json({ message: "Duplicate seats are not allowed" });
    }

    if (!mongoose.isValidObjectId(showId)) {
      return res.status(400).json({ message: "Invalid show ID" });
    }

    const show = await Show.findById(showId);
    if (!show) {
      return res.status(404).json({ message: "Show not found" });
    }

    if (isShowCompleted(show.date, show.time)) {
      return res.status(400).json({
        message: "This show has already been completed. You cannot book tickets for a completed show."
      });
    }

    const theatre = await Theatre.findById(show.theatre);
    if (!theatre) {
      return res.status(404).json({ message: "Theatre not found" });
    }

    // Release stale locks first
    show.releaseExpiredLocks();

    // Check if show is Housefull
    const availableSeatsCount = show.seats.filter((s) => s.status === "available").length;
    if (availableSeatsCount === 0) {
      return res.status(400).json({
        message: "This show is Housefull. No more seats are available."
      });
    }

    for (const seatNumber of uniqueSeats) {
      const seat = show.seats.find((item) => item.seatNumber === seatNumber);
      if (!seat) {
        return res.status(400).json({
          message: `Seat ${seatNumber} does not exist`
        });
      }
      if (seat.status === "booked") {
        return res.status(409).json({
          message: `Seat ${seatNumber} is already booked`
        });
      }
    }

    const totalAmount = round2(show.price * uniqueSeats.length);
    const settings = await Settings.getSettings();
    const platformFeePercent = settings.platformFeePercent;

    let platformFee = 0;
    let ownerAmount = 0;

    if (theatre.owner) {
      platformFee = round2((totalAmount * platformFeePercent) / 100);
      ownerAmount = round2(totalAmount - platformFee);
    } else {
      platformFee = round2(totalAmount);
      ownerAmount = 0;
    }

    // Mark seats as booked
    for (const seatNumber of uniqueSeats) {
      const seat = show.seats.find((item) => item.seatNumber === seatNumber);
      seat.status = "booked";
      seat.lockedBy = null;
      seat.lockedUntil = null;
    }
    await show.save();
    invalidateCache("shows:");

    const randomCode = Math.floor(100000 + Math.random() * 900000);
    const bookingId = `CMTX-${randomCode}`;

    const booking = await Booking.create({
      bookingId,
      user: req.user._id,
      show: showId,
      theatre: theatre._id,
      owner: theatre.owner || null,
      seats: uniqueSeats,
      ticketPrice: show.price,
      totalAmount,
      platformFeePercent,
      platformFee,
      ownerAmount,
      ownerPayoutStatus: "pending",
      paymentStatus: "paid",
      bookingStatus: "confirmed",
      paymentDetails: {
        orderId: `order_demo_${Date.now()}`,
        paymentId: `pay_demo_${Date.now()}`,
        signature: "demo_verified",
        paymentMethod: "Demo Gateway"
      }
    });

    const populated = await populateBooking(Booking.findById(booking._id));

    res.status(201).json({
      message: "Booking created successfully",
      booking: populated
    });
  } catch (error) {
    console.error("Create booking error:", error.message);
    res.status(500).json({
      message: "Failed to create booking",
      error: error.message
    });
  }
};

// ==========================================
// GET MY BOOKINGS (CUSTOMER)
// ==========================================
const getMyBookings = async (req, res) => {
  try {
    const rawBookings = await populateBooking(
      Booking.find({ user: req.user._id })
    ).sort({ createdAt: -1 });

    const bookings = rawBookings.map((b) => {
      const obj = b.toObject();
      obj.isShowCompleted =
        obj.bookingStatus !== "cancelled" &&
        isShowCompleted(obj.show?.date, obj.show?.time);
      return obj;
    });

    res.status(200).json({
      count: bookings.length,
      bookings
    });
  } catch (error) {
    console.error("Get my bookings error:", error.message);
    res.status(500).json({
      message: "Failed to fetch your bookings",
      error: error.message
    });
  }
};

// ==========================================
// GET SINGLE BOOKING
// ==========================================
const getBooking = async (req, res) => {
  try {
    const { id } = req.params;

    let booking = null;
    if (mongoose.isValidObjectId(id)) {
      booking = await populateBooking(Booking.findById(id));
    }
    if (!booking) {
      booking = await populateBooking(Booking.findOne({ bookingId: id }));
    }

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    const isAdmin = req.user.role === "admin";
    const isCustomer =
      booking.user?._id?.toString() === req.user._id.toString();
    const isOwner =
      booking.owner && booking.owner._id?.toString() === req.user._id.toString();

    if (!isAdmin && !isCustomer && !isOwner) {
      return res.status(403).json({
        message: "You are not authorized to view this booking"
      });
    }

    res.status(200).json({ booking });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch booking",
      error: error.message
    });
  }
};

// ==========================================
// CANCEL BOOKING & PROCESS REFUND
// ==========================================
const cancelBooking = async (req, res) => {
  try {
    const { id } = req.params;

    let booking = null;
    if (mongoose.isValidObjectId(id)) {
      booking = await Booking.findById(id);
    }
    if (!booking) {
      booking = await Booking.findOne({ bookingId: id });
    }

    if (!booking) {
      return res.status(404).json({ message: "Booking not found" });
    }

    // Role check: customer can only cancel own booking
    if (
      req.user.role !== "admin" &&
      booking.user.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        message: "You are not authorized to cancel this booking"
      });
    }

    if (booking.bookingStatus === "cancelled") {
      return res.status(400).json({ message: "Booking is already cancelled" });
    }

    if (booking.ownerPayoutStatus === "paid" && req.user.role !== "admin") {
      return res.status(400).json({
        message:
          "This booking cannot be cancelled because the theatre owner has already received the payout"
      });
    }

    // Prevent customer from cancelling after show date & time have passed
    const show = await Show.findById(booking.show);
    if (show && isShowCompleted(show.date, show.time) && req.user.role !== "admin") {
      return res.status(400).json({
        message: "Cannot cancel this booking because the scheduled show has already passed."
      });
    }

    // Release seats in the show
    if (show) {
      for (const seatNumber of booking.seats) {
        const seat = show.seats.find((s) => s.seatNumber === seatNumber);
        if (seat) {
          seat.status = "available";
          seat.lockedBy = null;
          seat.lockedUntil = null;
        }
      }
      await show.save();
    invalidateCache("shows:");
    }

    // Mark booking cancelled and refunded
    booking.bookingStatus = "cancelled";
    booking.paymentStatus = "refunded";
    booking.ownerPayoutStatus = "refunded";
    booking.cancelledAt = new Date();
    booking.refundAmount = booking.totalAmount;

    await booking.save();

    const updated = await populateBooking(Booking.findById(booking._id));

    res.status(200).json({
      message: "Booking cancelled successfully. Refund of " + booking.totalAmount + " initiated.",
      booking: updated
    });
  } catch (error) {
    console.error("Cancel booking error:", error.message);
    res.status(500).json({
      message: "Failed to cancel booking",
      error: error.message
    });
  }
};

// ==========================================
// GET ALL BOOKINGS (ADMIN ONLY)
// ==========================================
const getAllBookings = async (req, res) => {
  try {
    const bookings = await populateBooking(Booking.find()).sort({
      createdAt: -1
    });

    res.status(200).json({
      count: bookings.length,
      bookings
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch all bookings",
      error: error.message
    });
  }
};

// ==========================================
// GET OWNER'S BOOKINGS
// OWNER (sees ONLY own theatre bookings) / ADMIN (sees all)
// ==========================================
const getOwnerBookings = async (req, res) => {
  try {
    const scope = await ownerScope(req.user);
    const bookings = await populateBooking(
      Booking.find(scope)
    ).sort({ createdAt: -1 });

    // Aggregate total bookings for each theatre
    const myTheatres = await Theatre.find(req.user.role === "admin" ? {} : { owner: req.user._id }).lean();
    const theatreMap = {};
    myTheatres.forEach((t) => {
      theatreMap[t._id.toString()] = {
        theatreId: t._id,
        theatreName: t.name,
        location: t.location || "",
        city: t.city || "",
        totalBookings: 0,
        confirmedBookings: 0,
        totalSeats: 0,
        totalRevenue: 0
      };
    });

    bookings.forEach((b) => {
      const tId = b.theatre?._id?.toString() || b.theatre?.toString();
      if (tId && theatreMap[tId]) {
        theatreMap[tId].totalBookings++;
        if (b.bookingStatus === "confirmed") {
          theatreMap[tId].confirmedBookings++;
          theatreMap[tId].totalSeats += b.seats?.length || 0;
          theatreMap[tId].totalRevenue += b.totalAmount || 0;
        }
      }
    });

    res.status(200).json({
      count: bookings.length,
      bookings,
      theatreBreakdown: Object.values(theatreMap)
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch theatre bookings",
      error: error.message
    });
  }
};

// ==========================================
// GET OWNER'S EARNINGS
// Multi-tenant: Owner sees ONLY their own earnings!
// ==========================================
const getOwnerEarnings = async (req, res) => {
  try {
    const scope = await ownerScope(req.user);
    const filter = {
      ...scope,
      bookingStatus: "confirmed"
    };

    const bookings = await Booking.find(filter).populate("theatre", "name city location");

    let grossSales = 0;
    let platformDeductions = 0;
    let totalEarned = 0;
    let pendingPayout = 0;
    let paidOut = 0;
    let ticketsSold = 0;

    const byTheatreMap = {};

    // 7 days timeline
    const last7Days = [];
    const dayMap = {};

    for (let i = 6; i >= 0; i--) {
      const day = new Date();
      day.setDate(day.getDate() - i);
      const key = dateKey(day);
      const entry = { date: key, amount: 0, sales: 0, deductions: 0, tickets: 0 };
      last7Days.push(entry);
      dayMap[key] = entry;
    }

    for (const booking of bookings) {
      grossSales += booking.totalAmount || 0;
      platformDeductions += booking.platformFee || 0;
      totalEarned += booking.ownerAmount || 0;
      ticketsSold += (booking.seats || []).length;

      if (booking.ownerPayoutStatus === "paid") {
        paidOut += booking.ownerAmount || 0;
      } else {
        pendingPayout += booking.ownerAmount || 0;
      }

      // Group by Theatre
      const theatreId = booking.theatre ? booking.theatre._id.toString() : "unassigned";
      if (!byTheatreMap[theatreId]) {
        byTheatreMap[theatreId] = {
          theatreId,
          name: booking.theatre?.name || "Independent Theatre",
          location: booking.theatre?.location || "",
          city: booking.theatre?.city || "",
          grossSales: 0,
          platformDeductions: 0,
          netEarnings: 0,
          amount: 0,
          tickets: 0,
          bookingsCount: 0
        };
      }
      byTheatreMap[theatreId].grossSales += booking.totalAmount || 0;
      byTheatreMap[theatreId].platformDeductions += booking.platformFee || 0;
      byTheatreMap[theatreId].netEarnings += booking.ownerAmount || 0;
      byTheatreMap[theatreId].amount += booking.ownerAmount || 0;
      byTheatreMap[theatreId].tickets += (booking.seats || []).length;
      byTheatreMap[theatreId].bookingsCount += 1;

      // Group by Day
      const key = dateKey(new Date(booking.createdAt));
      if (dayMap[key]) {
        dayMap[key].amount += booking.ownerAmount || 0;
        dayMap[key].sales += booking.totalAmount || 0;
        dayMap[key].deductions += booking.platformFee || 0;
        dayMap[key].tickets += (booking.seats || []).length;
      }
    }

    res.status(200).json({
      grossSales: round2(grossSales),
      platformDeductions: round2(platformDeductions),
      netEarnings: round2(totalEarned),
      totalEarned: round2(totalEarned),
      pendingPayout: round2(pendingPayout),
      paidOut: round2(paidOut),
      ticketsSold,
      bookingsCount: bookings.length,
      last7Days: last7Days.map((d) => ({
        date: d.date,
        amount: round2(d.amount),
        sales: round2(d.sales),
        deductions: round2(d.deductions),
        tickets: d.tickets
      })),
      byTheatre: Object.values(byTheatreMap).map((t) => ({
        ...t,
        grossSales: round2(t.grossSales),
        platformDeductions: round2(t.platformDeductions),
        netEarnings: round2(t.netEarnings),
        amount: round2(t.amount)
      }))
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch earnings",
      error: error.message
    });
  }
};

// ==========================================
// ADMIN EARNINGS & OWNER PAYOUT DUES
// ==========================================
const getAdminEarnings = async (req, res) => {
  try {
    const bookings = await Booking.find({
      bookingStatus: "confirmed"
    }).populate("owner", "name email phone theatreName");

    let grossSales = 0;
    let platformEarned = 0;
    let ownersPending = 0;
    let ownersPaid = 0;

    const ownerMap = {};

    for (const booking of bookings) {
      grossSales += booking.totalAmount;
      platformEarned += booking.platformFee;

      if (!booking.owner) continue;

      const ownerId = booking.owner._id.toString();
      if (!ownerMap[ownerId]) {
        ownerMap[ownerId] = {
          owner: {
            _id: ownerId,
            name: booking.owner.name,
            email: booking.owner.email,
            theatreName: booking.owner.theatreName || ""
          },
          pending: 0,
          paid: 0,
          tickets: 0
        };
      }

      ownerMap[ownerId].tickets += booking.seats.length;

      if (booking.ownerPayoutStatus === "paid") {
        ownersPaid += booking.ownerAmount;
        ownerMap[ownerId].paid += booking.ownerAmount;
      } else {
        ownersPending += booking.ownerAmount;
        ownerMap[ownerId].pending += booking.ownerAmount;
      }
    }

    const settings = await Settings.getSettings();

    // Payout transactions history
    const recentPayouts = await Payout.find()
      .populate("owner", "name email theatreName")
      .populate("settledBy", "name")
      .sort({ createdAt: -1 })
      .limit(20);

    res.status(200).json({
      grossSales: round2(grossSales),
      platformEarned: round2(platformEarned),
      ownersPending: round2(ownersPending),
      ownersPaid: round2(ownersPaid),
      bookingsCount: bookings.length,
      platformFeePercent: settings.platformFeePercent,
      owners: Object.values(ownerMap).map((o) => ({
        ...o,
        pending: round2(o.pending),
        paid: round2(o.paid)
      })),
      recentPayouts,
      // nested earnings object for frontend compatibility
      earnings: {
        totalRevenue: round2(grossSales),
        platformRevenue: round2(platformEarned),
        ownersPending: round2(ownersPending),
        ownersPaid: round2(ownersPaid),
        bookingsCount: bookings.length,
        owners: Object.values(ownerMap).map((o) => ({
          ownerId: o.owner._id,
          ownerName: o.owner.name,
          ownerEmail: o.owner.email,
          totalOwnerAmount: round2(o.paid + o.pending),
          paid: round2(o.paid),
          pending: round2(o.pending),
          tickets: o.tickets
        }))
      }
    });
  } catch (error) {
    res.status(500).json({
      message: "Failed to fetch admin earnings",
      error: error.message
    });
  }
};

// ==========================================
// SETTLE PAYOUT FOR AN OWNER (ADMIN ONLY)
// Records Payout transaction and marks bookings paid
// ==========================================
const settleOwnerPayout = async (req, res) => {
  try {
    const { ownerId } = req.params;
    const { notes } = req.body;

    if (!mongoose.isValidObjectId(ownerId)) {
      return res.status(400).json({ message: "Invalid owner ID" });
    }

    const owner = await User.findById(ownerId);
    if (!owner || owner.role !== "owner") {
      return res.status(404).json({ message: "Theatre owner not found" });
    }

    // Find pending bookings
    const pendingBookings = await Booking.find({
      owner: ownerId,
      bookingStatus: "confirmed",
      ownerPayoutStatus: "pending"
    });

    if (pendingBookings.length === 0) {
      return res.status(400).json({
        message: "No pending payouts found for this theatre owner"
      });
    }

    const payoutAmount = round2(
      pendingBookings.reduce((sum, b) => sum + b.ownerAmount, 0)
    );

    // Update bookings
    const bookingIds = pendingBookings.map((b) => b._id);
    await Booking.updateMany(
      { _id: { $in: bookingIds } },
      { $set: { ownerPayoutStatus: "paid" } }
    );

    // Create persistent payout transaction record
    const payoutRecord = await Payout.create({
      payoutId: `PAY-${Date.now()}-${Math.floor(100 + Math.random() * 900)}`,
      owner: ownerId,
      amount: payoutAmount,
      bookingsCount: pendingBookings.length,
      bookingIds,
      settledBy: req.user._id,
      status: "completed",
      reference: `NEFT-CMTX-${Date.now()}`,
      notes: notes || "Direct settlement to theatre owner"
    });

    res.status(200).json({
      message: `Payout of ₹${payoutAmount} successfully settled for ${owner.name}`,
      settledBookings: pendingBookings.length,
      payout: payoutRecord
    });
  } catch (error) {
    console.error("Settle payout error:", error.message);
    res.status(500).json({
      message: "Failed to settle payout",
      error: error.message
    });
  }
};

// ==========================================
// GET PAYOUT TRANSACTIONS HISTORY
// ==========================================
const getPayouts = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? {}
        : { owner: req.user._id };

    const payouts = await Payout.find(filter)
      .populate("owner", "name email theatreName")
      .populate("settledBy", "name")
      .sort({ createdAt: -1 });

    res.status(200).json({ count: payouts.length, payouts });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  createBooking,
  getMyBookings,
  getBooking,
  cancelBooking,
  getAllBookings,
  getOwnerBookings,
  getOwnerEarnings,
  getAdminEarnings,
  settleOwnerPayout,
  getPayouts
};
