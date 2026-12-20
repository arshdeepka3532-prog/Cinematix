const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const Theatre = require("../models/Theatre");
const Booking = require("../models/Booking");

const FIXED_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || "admin@cinematix.com").toLowerCase();

// Only initially configured / trusted partner emails bypass pending queue
const isTrustedPreApprovedOwnerEmail = (email) => {
  const configured = (process.env.PRE_APPROVED_OWNER_EMAILS || "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return configured.includes(email.toLowerCase());
};

/* ==========================================
   CREATE JWT TOKEN
========================================== */
const createToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET || "cinematix_secret_key_2026",
    { expiresIn: "7d" }
  );
};

/* ==========================================
   EMAIL VALIDATION
========================================== */
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
};

/* ==========================================
   REGISTER
========================================== */
const register = async (req, res) => {
  try {
    let { name, email, password, role = "customer", phone = "", theatreName = "", city = "" } = req.body;

    name = name?.trim();
    email = email?.trim().toLowerCase();
    phone = phone?.trim();

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required"
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters"
      });
    }

    if (role === "admin") {
      return res.status(403).json({
        message: "Admin registration is disabled. Only one fixed Administrator account is permitted."
      });
    }

    const validRole = role === "owner" ? "owner" : "customer";

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({
        message: "An account with this email already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const isOwner = validRole === "owner";
    const isPreApprovedOwner = isOwner && isTrustedPreApprovedOwnerEmail(email);
    const isApproved = !isOwner || isPreApprovedOwner;
    const approvalStatus = isApproved ? "approved" : "pending";

    const user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: validRole,
      phone,
      isActive: true,
      isApproved,
      approvalStatus,
      isPreApproved: isPreApprovedOwner,
      theatreName: isOwner ? theatreName : "",
      city
    });

    if (isOwner && !isPreApprovedOwner) {
      return res.status(201).json({
        message:
          "Theatre Owner registration submitted successfully! Your account is pending administrator approval before you can log in.",
        requiresApproval: true,
        user: {
          id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          approvalStatus: user.approvalStatus,
          isPreApproved: false,
          isActive: user.isActive
        }
      });
    }

    const token = createToken(user._id);

    res.status(201).json({
      message: "Registration successful! Welcome to CinemaTix.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        approvalStatus: user.approvalStatus,
        isActive: user.isActive
      }
    });
  } catch (error) {
    console.error("Register error:", error.message);
    res.status(500).json({
      message: "Server error during registration",
      error: error.message
    });
  }
};

/* ==========================================
   LOGIN
========================================== */
const login = async (req, res) => {
  try {
    let { email, password } = req.body;
    email = email?.trim().toLowerCase();

    if (!email || !password) {
      return res.status(400).json({
        message: "Email and password are required"
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    // Account active check
    if (user.isActive === false) {
      return res.status(403).json({
        message: "Your account has been deactivated by the platform administrator. Please contact support."
      });
    }

    const isPasswordCorrect = await bcrypt.compare(password, user.password);
    if (!isPasswordCorrect) {
      return res.status(401).json({
        message: "Invalid email or password"
      });
    }

    // Single fixed admin enforcement
    if (user.role === "admin" && user.email.toLowerCase() !== FIXED_ADMIN_EMAIL) {
      return res.status(403).json({
        message: "Access denied. Only the fixed Platform Administrator account can log in as Admin."
      });
    }

    // Theatre owner approval check
    if (user.role === "owner") {
      if (user.approvalStatus === "pending" || !user.isApproved) {
        return res.status(403).json({
          message:
            "Your Theatre Owner account is currently pending approval by an administrator. Please check back later.",
          approvalStatus: "pending"
        });
      }

      if (user.approvalStatus === "rejected") {
        return res.status(403).json({
          message:
            "Your Theatre Owner registration was reviewed and rejected by the administrator.",
          approvalStatus: "rejected"
        });
      }
    }

    const token = createToken(user._id);

    res.status(200).json({
      message: "Login successful",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || "",
        approvalStatus: user.approvalStatus,
        isActive: user.isActive !== false,
        city: user.city || "",
        theatreName: user.theatreName || "",
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    console.error("Login error:", error.message);
    res.status(500).json({
      message: "Server error during login",
      error: error.message
    });
  }
};

/* ==========================================
   GET CURRENT USER
========================================== */
const getMe = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select("-password");
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    res.status(200).json({
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || "",
        approvalStatus: user.approvalStatus,
        isActive: user.isActive !== false,
        city: user.city || "",
        theatreName: user.theatreName || "",
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ==========================================
   UPDATE USER PROFILE & PASSWORD
========================================== */
const updateProfile = async (req, res) => {
  try {
    const { name, phone, city, theatreName, currentPassword, password } = req.body;
    const user = await User.findById(req.user._id);

    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (name !== undefined) {
      const cleanName = String(name).trim();
      if (!cleanName || cleanName.length < 2) {
        return res.status(400).json({
          message: "Full name is required and must be at least 2 characters"
        });
      }
      if (cleanName.length > 60) {
        return res.status(400).json({
          message: "Full name cannot exceed 60 characters"
        });
      }
      user.name = cleanName;
    }

    if (phone !== undefined) {
      const cleanPhone = String(phone).trim();
      if (cleanPhone) {
        const digitsOnly = cleanPhone.replace(/\D/g, "");
        if (!/^[+\d\s\-()]+$/.test(cleanPhone) || digitsOnly.length < 10 || digitsOnly.length > 15) {
          return res.status(400).json({
            message: "Please enter a valid mobile number (10 to 15 digits)"
          });
        }
      }
      user.phone = cleanPhone;
    }

    if (city !== undefined) {
      const cleanCity = String(city).trim();
      if (cleanCity && (cleanCity.length < 2 || cleanCity.length > 80)) {
        return res.status(400).json({
          message: "City name must be between 2 and 80 characters"
        });
      }
      user.city = cleanCity;
    }

    if (theatreName !== undefined && user.role === "owner") {
      user.theatreName = String(theatreName).trim();
    }

    if (password !== undefined && password !== "") {
      if (currentPassword !== undefined) {
        if (!String(currentPassword)) {
          return res.status(400).json({
            message: "Current password is required"
          });
        }
        const isCurrentMatch = await bcrypt.compare(String(currentPassword), user.password);
        if (!isCurrentMatch) {
          return res.status(400).json({
            message: "Current password does not match"
          });
        }
      }

      if (String(password).length < 6) {
        return res.status(400).json({
          message: "New password must be at least 6 characters"
        });
      }
      user.password = await bcrypt.hash(String(password), 10);
    }

    await user.save();

    res.status(200).json({
      message: "Profile updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone || "",
        approvalStatus: user.approvalStatus,
        isActive: user.isActive !== false,
        city: user.city || "",
        theatreName: user.theatreName || "",
        createdAt: user.createdAt
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ==========================================
   ADMIN: GET ALL USERS (WITH SEARCH & ENRICHED STATS)
========================================== */
const getUsers = async (req, res) => {
  try {
    const { role, approvalStatus, isActive, search } = req.query;
    const filter = {};

    if (role && role !== "all") filter.role = role;
    if (approvalStatus && approvalStatus !== "all") filter.approvalStatus = approvalStatus;
    if (isActive !== undefined && isActive !== "all") {
      filter.isActive = isActive === "true";
    }

    if (search && search.trim()) {
      const regex = new RegExp(search.trim(), "i");
      filter.$or = [
        { name: regex },
        { email: regex },
        { phone: regex },
        { theatreName: regex }
      ];
    }

    const rawUsers = await User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 });

    // Enrich with operational statistics
    const usersWithStats = await Promise.all(
      rawUsers.map(async (u) => {
        const userObj = u.toObject();
        if (u.role === "customer") {
          const bookingCount = await Booking.countDocuments({ user: u._id });
          userObj.bookingCount = bookingCount;
        } else if (u.role === "owner") {
          const theatreCount = await Theatre.countDocuments({ owner: u._id });
          userObj.theatreCount = theatreCount;
        }
        return userObj;
      })
    );

    res.status(200).json({
      count: usersWithStats.length,
      users: usersWithStats
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ==========================================
   ADMIN: ACTIVATE / DEACTIVATE USER
========================================== */
const toggleUserStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (id === req.user._id.toString()) {
      return res.status(400).json({
        message: "You cannot deactivate your own administrator account"
      });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "admin" || user.email === "admin@cinematix.com") {
      return res.status(403).json({
        message: "The fixed Platform Admin account cannot be deactivated."
      });
    }

    user.isActive = Boolean(isActive);
    await user.save();

    res.status(200).json({
      message: `User ${user.name} has been ${user.isActive ? "activated" : "deactivated"}`,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        isActive: user.isActive
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ==========================================
   ADMIN: APPROVE / REJECT THEATRE OWNER
========================================== */
const approveOwner = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({
        message: "Status must be either 'approved' or 'rejected'"
      });
    }

    const owner = await User.findById(id);
    if (!owner || owner.role !== "owner") {
      return res.status(404).json({
        message: "Theatre owner not found"
      });
    }

    owner.approvalStatus = status;
    owner.isApproved = status === "approved";
    await owner.save();

    res.status(200).json({
      message: `Theatre owner ${owner.name} has been ${status}`,
      owner: {
        id: owner._id,
        name: owner.name,
        email: owner.email,
        role: owner.role,
        approvalStatus: owner.approvalStatus,
        isApproved: owner.isApproved
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ==========================================
   ADMIN: CREATE PRE-APPROVED THEATRE OWNER
========================================== */
const createOwner = async (req, res) => {
  try {
    let { name, email, password, phone, theatreName, city } = req.body;

    name = name?.trim();
    email = email?.trim().toLowerCase();

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "Name, email and password are required"
      });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({
        message: "Please enter a valid email address"
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        message: "Password must contain at least 6 characters"
      });
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res.status(409).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    const owner = await User.create({
      name,
      email,
      password: hashedPassword,
      role: "owner",
      phone: phone || "",
      theatreName: theatreName || "",
      city: city || "",
      isApproved: true,
      approvalStatus: "approved",
      isPreApproved: true,
      isActive: true
    });

    res.status(201).json({
      message: "Pre-approved theatre owner account created successfully",
      owner: {
        id: owner._id,
        name: owner.name,
        email: owner.email,
        role: owner.role,
        approvalStatus: owner.approvalStatus,
        isApproved: owner.isApproved,
        isPreApproved: owner.isPreApproved
      }
    });
  } catch (error) {
    console.error("Create owner error:", error.message);
    res.status(500).json({
      message: "Server error creating owner",
      error: error.message
    });
  }
};

/* ==========================================
   ADMIN: LIST ALL THEATRE OWNERS WITH STATS
========================================== */
const getOwners = async (req, res) => {
  try {
    const owners = await User.find({ role: "owner" })
      .select("-password")
      .sort({ createdAt: -1 });

    const ownersWithTheatres = await Promise.all(
      owners.map(async (owner) => {
        const theatreCount = await Theatre.countDocuments({ owner: owner._id });
        return {
          ...owner.toObject(),
          theatreCount
        };
      })
    );

    res.status(200).json({
      count: ownersWithTheatres.length,
      owners: ownersWithTheatres
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

/* ==========================================
   ADMIN: DELETE USER (CUSTOMERS & OWNERS ONLY - ADMIN CANNOT BE DELETED)
========================================== */
const deleteUser = async (req, res) => {
  try {
    const { id } = req.params;
    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: "User not found" });
    }

    if (user.role === "admin" || user.email === "admin@cinematix.com") {
      return res.status(403).json({
        message: "The fixed Platform Administrator account cannot be deleted."
      });
    }

    await user.deleteOne();
    res.status(200).json({ message: `User ${user.name} has been deleted successfully` });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
  getUsers,
  toggleUserStatus,
  approveOwner,
  createOwner,
  getOwners,
  deleteUser
};
