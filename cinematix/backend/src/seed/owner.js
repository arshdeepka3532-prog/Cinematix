require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("../models/User");
const Theatre = require("../models/Theatre");

const createOwner = async () => {
  if (process.env.NODE_ENV === "production") {
    console.error("Demo owner seed script is restricted to development/testing environments only.");
    process.exit(1);
  }

  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("MongoDB connected");

    const ownerEmail = process.env.SEED_OWNER_EMAIL || "owner@cinematix.com";
    const ownerPassword = process.env.SEED_OWNER_PASSWORD || "owner123";

    let owner = await User.findOne({ email: ownerEmail });

    if (owner) {
      console.log("Trusted pre-approved owner already exists. Ensuring approval...");
      owner.isApproved = true;
      owner.approvalStatus = "approved";
      owner.isPreApproved = true;
      await owner.save();
    } else {
      const hashedPassword = await bcrypt.hash(ownerPassword, 10);

      owner = await User.create({
        name: "Demo Theatre Owner",
        email: ownerEmail,
        password: hashedPassword,
        role: "owner",
        isApproved: true,
        approvalStatus: "approved",
        isPreApproved: true,
        theatreName: "PVR Cinemas"
      });

      console.log("Dev/test pre-approved owner seeded:", ownerEmail);
    }

    // Assign owner to PVR Cinemas if unassigned
    const freeTheatre = await Theatre.findOne({ owner: null });
    if (freeTheatre) {
      freeTheatre.owner = owner._id;
      await freeTheatre.save();
      console.log(`Theatre "${freeTheatre.name}" assigned to this owner`);
    }

    await mongoose.connection.close();
    process.exit(0);
  } catch (error) {
    console.error("Owner creation failed:", error.message);
    await mongoose.connection.close();
    process.exit(1);
  }
};

createOwner();
