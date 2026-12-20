require("dotenv").config();

const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const User = require("../models/User");

const createAdmin = async () => {
  if (process.env.NODE_ENV === "production" && !process.env.SEED_ADMIN_PASSWORD) {
    console.error("SEED_ADMIN_PASSWORD is required when seeding admin in production.");
    process.exit(1);
  }

  try {
    // Connect MongoDB
    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected");

    const adminEmail = (process.env.ADMIN_EMAIL || "admin@cinematix.com").toLowerCase();
    const adminPassword = process.env.SEED_ADMIN_PASSWORD || "admin123";

    // Check existing admin
    const existingAdmin = await User.findOne({
      email: adminEmail
    });

    if (existingAdmin) {
      console.log("Fixed Admin already exists:", adminEmail);

      await mongoose.connection.close();

      process.exit(0);
    }

    // Hash admin password
    const hashedPassword = await bcrypt.hash(
      adminPassword,
      10
    );

    // Create admin
    await User.create({
      name: "Cinematix Admin",
      email: adminEmail,
      password: hashedPassword,
      role: "admin"
    });

    console.log("Fixed Admin account initialized:", adminEmail);

    await mongoose.connection.close();

    process.exit(0);
  } catch (error) {
    console.error("Admin creation failed:");
    console.error(error.message);

    await mongoose.connection.close();

    process.exit(1);
  }
};

createAdmin();