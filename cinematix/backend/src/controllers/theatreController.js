const mongoose = require("mongoose");
const Theatre = require("../models/Theatre");
const User = require("../models/User");
const {
  escapeRegex,
  buildTheatreLocationConditions
} = require("../utils/locationFilter");
const { getCache, setCache, invalidateCache } = require("../utils/cache");

// Helper to verify if user owns this theatre or is admin
const canManageTheatre = (user, theatre) => {
  if (user.role === "admin") return true;
  return (
    user.role === "owner" &&
    theatre.owner &&
    theatre.owner.toString() === user._id.toString()
  );
};

// ==========================================
// GET ALL THEATRES (PUBLIC)
// Optional filters: ?city=..., ?search=...
// ==========================================
const getTheatres = async (req, res) => {
  try {
    const { city, state, district, search } = req.query;
    const cacheKey = `theatres:list:${JSON.stringify({ city: city || "", state: state || "", district: district || "", search: search || "" })}`;
    const cached = getCache(cacheKey);
    if (cached) {
      return res.status(200).json(cached);
    }

    // Available to customers only if active and approved by admin
    const filter = {
      status: "active",
      approvalStatus: "approved"
    };

    const locationConditions = buildTheatreLocationConditions({ state, district, city });
    const andConditions = [...locationConditions];

    if (search && search.trim()) {
      const searchRegex = new RegExp(escapeRegex(search.trim()), "i");
      andConditions.push({
        $or: [
          { name: searchRegex },
          { location: searchRegex },
          { city: searchRegex },
          { district: searchRegex },
          { state: searchRegex }
        ]
      });
    }

    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }

    const theatres = await Theatre.find(filter)
      .populate("owner", "name email phone")
      .sort({ createdAt: -1 })
      .lean();

    // Reuse loaded list when no extra search/location filters are applied
    const allTheatres =
      andConditions.length === 0
        ? theatres
        : await Theatre.find({}, "city location state district").lean();

    const citiesSet = new Set();
    const districtsSet = new Set();
    const statesSet = new Set();
    allTheatres.forEach((t) => {
      const c = t.city || (t.location ? t.location.split(",")[0].trim() : "");
      if (c) citiesSet.add(c);
      if (t.district) districtsSet.add(t.district);
      if (t.state) statesSet.add(t.state);
    });

    const payload = {
      count: theatres.length,
      cities: Array.from(citiesSet),
      districts: Array.from(districtsSet),
      states: Array.from(statesSet),
      theatres
    };
    setCache(cacheKey, payload, 60 * 1000);
    res.status(200).json(payload);
  } catch (error) {
    console.error("Get theatres error:", error.message);
    res.status(500).json({
      message: "Failed to fetch theatres",
      error: error.message
    });
  }
};

// ==========================================
// GET MY THEATRES
// OWNER (sees ONLY own theatres) / ADMIN (sees all)
// ==========================================
const getMyTheatres = async (req, res) => {
  try {
    const filter =
      req.user.role === "admin"
        ? {}
        : { owner: req.user._id };

    const theatres = await Theatre.find(filter)
      .populate("owner", "name email phone")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: theatres.length,
      theatres
    });
  } catch (error) {
    console.error("Get my theatres error:", error.message);
    res.status(500).json({
      message: "Failed to fetch your theatres",
      error: error.message
    });
  }
};

// ==========================================
// GET SINGLE THEATRE
// ==========================================
const getTheatre = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid theatre ID" });
    }

    const theatre = await Theatre.findById(req.params.id).populate(
      "owner",
      "name email phone"
    );

    if (!theatre) {
      return res.status(404).json({ message: "Theatre not found" });
    }

    res.status(200).json(theatre);
  } catch (error) {
    console.error("Get theatre error:", error.message);
    res.status(500).json({
      message: "Failed to fetch theatre",
      error: error.message
    });
  }
};

// ==========================================
// CREATE THEATRE
// OWNER (creates for themselves) / ADMIN (can create for anyone)
// ==========================================
const createTheatre = async (req, res) => {
  try {
    const { name, location, state, district, city, address, image, screens, owner } = req.body;

    if (!name || !location) {
      return res.status(400).json({
        message: "Theatre name and location are required"
      });
    }

    // Default screens if none provided
    const screensList =
      Array.isArray(screens) && screens.length > 0
        ? screens
        : [
          { name: "Screen 1", totalSeats: 60, screenType: "2D" },
          { name: "Screen 2", totalSeats: 80, screenType: "3D" }
        ];

    // Validate screens
    for (const screen of screensList) {
      if (!screen.name || !screen.totalSeats || screen.totalSeats < 1) {
        return res.status(400).json({
          message: "Each screen must have a valid name and totalSeats > 0"
        });
      }
    }

    // Determine owner:
    // If user is owner, they own it automatically
    // If admin, they can specify an owner or leave it null
    let ownerId = null;
    const isOwner = req.user.role === "owner";
    if (isOwner) {
      ownerId = req.user._id;
    } else if (req.user.role === "admin" && owner) {
      if (!mongoose.isValidObjectId(owner)) {
        return res.status(400).json({ message: "Invalid owner ID" });
      }
      const ownerUser = await User.findById(owner);
      if (!ownerUser || ownerUser.role !== "owner") {
        return res.status(400).json({
          message: "Specified owner must be a registered theatre owner"
        });
      }
      ownerId = ownerUser._id;
    }

    // REQUIREMENT 1: One owner can own a maximum of 3 theatres. Do not allow adding a fourth theatre.
    if (ownerId) {
      const existingTheatresCount = await Theatre.countDocuments({ owner: ownerId });
      if (existingTheatresCount >= 3) {
        return res.status(400).json({
          message: "A theatre owner can own a maximum of 3 theatres. You have reached the limit of 3 theatres and cannot add another."
        });
      }
    }

    const derivedCity =
      city?.trim() || location.split(",")[0].trim() || "Chandigarh";

    // Newly registered theatres by owners must remain unavailable until admin approval
    const approvalStatus = isOwner ? "pending" : "approved";
    const status = isOwner ? "inactive" : "active";

    const theatre = await Theatre.create({
      name: name.trim(),
      location: location.trim(),
      state: state?.trim() || "Himachal Pradesh",
      district: district?.trim() || "Shimla",
      city: derivedCity,
      address: address?.trim() || "",
      image: image?.trim() || "",
      screens: screensList,
      owner: ownerId,
      approvalStatus,
      status
    });

    const populatedTheatre = await Theatre.findById(theatre._id).populate(
      "owner",
      "name email"
    );

    invalidateCache("theatres:");
    invalidateCache("shows:");

    res.status(201).json({
      message: isOwner
        ? "Approval request sent to Admin! Your theatre will remain pending until Admin approves it."
        : "Theatre registered successfully",
      theatre: populatedTheatre
    });
  } catch (error) {
    console.error("Create theatre error:", error.message);
    res.status(400).json({
      message: "Failed to create theatre",
      error: error.message
    });
  }
};

// ==========================================
// UPDATE THEATRE
// OWNER (only own theatre) / ADMIN (any theatre)
// ==========================================
const updateTheatre = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid theatre ID" });
    }

    const theatre = await Theatre.findById(req.params.id);
    if (!theatre) {
      return res.status(404).json({ message: "Theatre not found" });
    }

    // Multi-tenant check: Owner cannot touch another owner's theatre
    if (!canManageTheatre(req.user, theatre)) {
      return res.status(403).json({
        message: "You are not authorized to modify this theatre"
      });
    }

    const updates = { ...req.body };
    // Owners cannot reassign ownership, self-approve, or activate a pending/rejected theatre
    if (req.user.role !== "admin") {
      delete updates.owner;
      delete updates.approvalStatus;
      if (theatre.approvalStatus !== "approved") {
        delete updates.status;
      }
    }

    if (updates.name) theatre.name = updates.name.trim();
    if (updates.location) theatre.location = updates.location.trim();
    if (updates.state) theatre.state = updates.state.trim();
    if (updates.district) theatre.district = updates.district.trim();
    if (updates.city) theatre.city = updates.city.trim();
    if (updates.address !== undefined) theatre.address = updates.address.trim();
    if (updates.image !== undefined) theatre.image = updates.image.trim();
    if (updates.status) theatre.status = updates.status;
    if (Array.isArray(updates.screens)) theatre.screens = updates.screens;
    // Admin-only: set theatre-specific commission override (null = use platform default)
    if (req.user.role === "admin" && updates.commissionPercent !== undefined) {
      theatre.commissionPercent =
        updates.commissionPercent === null || updates.commissionPercent === ""
          ? null
          : Number(updates.commissionPercent);
    }

    await theatre.save();

    const updated = await Theatre.findById(theatre._id).populate(
      "owner",
      "name email"
    );

    invalidateCache("theatres:");
    invalidateCache("shows:");

    res.status(200).json({
      message: "Theatre updated successfully",
      theatre: updated
    });
  } catch (error) {
    console.error("Update theatre error:", error.message);
    res.status(400).json({
      message: "Failed to update theatre",
      error: error.message
    });
  }
};

// ==========================================
// ASSIGN OWNER TO THEATRE (ADMIN ONLY)
// ==========================================
const assignOwner = async (req, res) => {
  try {
    const { ownerId } = req.body;

    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid theatre ID" });
    }

    const theatre = await Theatre.findById(req.params.id);
    if (!theatre) {
      return res.status(404).json({ message: "Theatre not found" });
    }

    if (!ownerId) {
      theatre.owner = null;
    } else {
      if (!mongoose.isValidObjectId(ownerId)) {
        return res.status(400).json({ message: "Invalid owner ID" });
      }

      const ownerUser = await User.findById(ownerId);
      if (!ownerUser || ownerUser.role !== "owner") {
        return res.status(400).json({
          message: "Owner must be a user with the owner role"
        });
      }

      // Check 3 theatres limit
      const existingCount = await Theatre.countDocuments({
        owner: ownerId,
        _id: { $ne: theatre._id }
      });
      if (existingCount >= 3) {
        return res.status(400).json({
          message: "This owner already owns the maximum allowed 3 theatres."
        });
      }

      theatre.owner = ownerUser._id;
    }

    await theatre.save();

    const updated = await Theatre.findById(theatre._id).populate(
      "owner",
      "name email"
    );

    res.status(200).json({
      message: "Theatre owner assigned successfully",
      theatre: updated
    });
  } catch (error) {
    console.error("Assign owner error:", error.message);
    res.status(500).json({
      message: "Failed to assign owner",
      error: error.message
    });
  }
};

// ==========================================
// GET ALL THEATRES (ADMIN ONLY - includes inactive)
// ==========================================
const getAllTheatres = async (req, res) => {
  try {
    const theatres = await Theatre.find({})
      .populate("owner", "name email phone")
      .sort({ createdAt: -1 });

    res.status(200).json({
      count: theatres.length,
      theatres
    });
  } catch (error) {
    console.error("Get all theatres error:", error.message);
    res.status(500).json({
      message: "Failed to fetch all theatres",
      error: error.message
    });
  }
};

// ==========================================
// DELETE THEATRE
// OWNER (only own theatre) / ADMIN (any theatre)
// ==========================================
const deleteTheatre = async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(400).json({ message: "Invalid theatre ID" });
    }

    const theatre = await Theatre.findById(req.params.id);
    if (!theatre) {
      return res.status(404).json({ message: "Theatre not found" });
    }

    // Multi-tenant check: Owner cannot delete another owner's theatre
    if (!canManageTheatre(req.user, theatre)) {
      return res.status(403).json({
        message: "You are not authorized to delete this theatre"
      });
    }

    await theatre.deleteOne();
    invalidateCache("theatres:");
    invalidateCache("shows:");

    res.status(200).json({
      message: "Theatre deleted successfully"
    });
  } catch (error) {
    console.error("Delete theatre error:", error.message);
    res.status(500).json({
      message: "Failed to delete theatre",
      error: error.message
    });
  }
};

// ==========================================
// APPROVE / REJECT THEATRE (ADMIN ONLY)
// ==========================================
const approveTheatre = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body; // "approved" or "rejected"

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be approved or rejected" });
    }

    const theatre = await Theatre.findById(id).populate("owner", "name email");
    if (!theatre) return res.status(404).json({ message: "Theatre not found" });

    theatre.approvalStatus = status;
    theatre.status = status === "approved" ? "active" : "inactive";
    await theatre.save();
    invalidateCache("theatres:");
    invalidateCache("shows:");

    res.status(200).json({
      message: `Theatre ${theatre.name} has been ${status}`,
      theatre
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// ==========================================
// SCREEN MANAGEMENT: ADD SCREEN
// ==========================================
const addScreen = async (req, res) => {
  try {
    const { id } = req.params;
    const { name, totalSeats, screenType, seatingLayout, seatCategories } = req.body;

    const theatre = await Theatre.findById(id);
    if (!theatre) return res.status(404).json({ message: "Theatre not found" });

    if (!canManageTheatre(req.user, theatre)) {
      return res.status(403).json({ message: "Not authorized to manage this theatre" });
    }

    if (!name || !totalSeats) {
      return res.status(400).json({ message: "Screen name and total seats are required" });
    }

    const trimmedName = name.trim();
    if (theatre.screens.some((s) => s.name.toLowerCase() === trimmedName.toLowerCase())) {
      return res.status(409).json({ message: `Screen "${trimmedName}" already exists in this theatre` });
    }

    const seatsNum = Number(totalSeats);
    const layout = seatingLayout || { rows: Math.ceil(seatsNum / 10), cols: 10 };
    const categories = seatCategories && Array.isArray(seatCategories) && seatCategories.length > 0
      ? seatCategories
      : [
        { name: "Silver", priceMultiplier: 1.0, rows: ["A", "B"] },
        { name: "Gold", priceMultiplier: 1.25, rows: ["C", "D"] },
        { name: "Platinum", priceMultiplier: 1.5, rows: ["E", "F"] }
      ];

    theatre.screens.push({
      name: trimmedName,
      totalSeats: seatsNum,
      screenType: screenType || "2D",
      seatingLayout: layout,
      seatCategories: categories
    });

    await theatre.save();

    res.status(201).json({
      message: `Screen "${trimmedName}" added successfully`,
      theatre
    });
  } catch (error) {
    console.error("Add screen error:", error.message);
    res.status(400).json({ message: error.message });
  }
};

// ==========================================
// SCREEN MANAGEMENT: UPDATE SCREEN
// ==========================================
const updateScreen = async (req, res) => {
  try {
    const { id, screenId } = req.params;
    const { name, totalSeats, screenType, seatingLayout, seatCategories } = req.body;

    const theatre = await Theatre.findById(id);
    if (!theatre) return res.status(404).json({ message: "Theatre not found" });

    if (!canManageTheatre(req.user, theatre)) {
      return res.status(403).json({ message: "Not authorized to manage this theatre" });
    }

    const screen = theatre.screens.id(screenId);
    if (!screen) return res.status(404).json({ message: "Screen not found" });

    if (name) {
      const trimmedName = name.trim();
      const duplicate = theatre.screens.some(
        (s) => s._id.toString() !== screenId && s.name.toLowerCase() === trimmedName.toLowerCase()
      );
      if (duplicate) {
        return res.status(409).json({ message: `Another screen named "${trimmedName}" already exists` });
      }
      screen.name = trimmedName;
    }

    if (totalSeats) screen.totalSeats = Number(totalSeats);
    if (screenType) screen.screenType = screenType;
    if (seatingLayout) screen.seatingLayout = seatingLayout;
    if (seatCategories) screen.seatCategories = seatCategories;

    await theatre.save();

    res.status(200).json({
      message: `Screen "${screen.name}" updated successfully`,
      theatre
    });
  } catch (error) {
    console.error("Update screen error:", error.message);
    res.status(400).json({ message: error.message });
  }
};

// ==========================================
// SCREEN MANAGEMENT: DELETE SCREEN
// ==========================================
const deleteScreen = async (req, res) => {
  try {
    const { id, screenId } = req.params;

    const theatre = await Theatre.findById(id);
    if (!theatre) return res.status(404).json({ message: "Theatre not found" });

    if (!canManageTheatre(req.user, theatre)) {
      return res.status(403).json({ message: "Not authorized to manage this theatre" });
    }

    const screen = theatre.screens.id(screenId);
    if (!screen) return res.status(404).json({ message: "Screen not found" });

    // Check if any active shows exist on this screen
    const Show = require("../models/Show");
    const activeShow = await Show.findOne({ theatre: id, screenName: screen.name });
    if (activeShow) {
      return res.status(400).json({
        message: `Cannot delete screen "${screen.name}" because shows are scheduled on it`
      });
    }

    theatre.screens.pull(screenId);
    await theatre.save();

    res.status(200).json({
      message: `Screen "${screen.name}" removed successfully`,
      theatre
    });
  } catch (error) {
    console.error("Delete screen error:", error.message);
    res.status(400).json({ message: error.message });
  }
};

module.exports = {
  getTheatres,
  getMyTheatres,
  getTheatre,
  createTheatre,
  updateTheatre,
  assignOwner,
  deleteTheatre,
  getAllTheatres,
  approveTheatre,
  addScreen,
  updateScreen,
  deleteScreen
};
