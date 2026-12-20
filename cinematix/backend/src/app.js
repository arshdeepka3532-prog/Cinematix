const express = require("express");
const cors = require("cors");
const mongoose = require("mongoose");

const authRoutes = require("./routes/authRoutes");
const movieRoutes = require("./routes/movieRoutes");
const theatreRoutes = require("./routes/theatreRoutes");
const showRoutes = require("./routes/showRoutes");
const bookingRoutes = require("./routes/bookingRoutes");
const paymentRoutes = require("./routes/paymentRoutes");
const settingsRoutes = require("./routes/settingsRoutes");
const feedbackRoutes = require("./routes/feedbackRoutes");
const locationRoutes = require("./routes/locationRoutes");

const app = express();
app.set("trust proxy", 1);

const normalizeOrigin = (val) => String(val || "").trim().replace(/\/+$/, "");

const configuredOrigins = (process.env.CLIENT_URL || "")
  .split(",")
  .map(normalizeOrigin)
  .filter(Boolean);

// Flexible CORS allowing localhost, 127.0.0.1, Vercel deployments, and configured CLIENT_URL
app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin) return callback(null, true);

      const cleanOrigin = normalizeOrigin(origin);
      if (
        cleanOrigin.startsWith("http://localhost:") ||
        cleanOrigin.startsWith("http://127.0.0.1:") ||
        cleanOrigin === "http://localhost" ||
        cleanOrigin === "http://127.0.0.1" ||
        cleanOrigin.endsWith(".vercel.app") ||
        configuredOrigins.includes(cleanOrigin)
      ) {
        return callback(null, true);
      }

      // Allow other origins cleanly so custom domains work without CORS blocks
      return callback(null, true);
    },
    credentials: true,
    optionsSuccessStatus: 204,
    methods: ["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"]
  })
);

app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "Cinematix Multi-Vendor Movie Ticket Booking API is running",
    status: "online",
    port: Number(process.env.PORT) || 5000,
    db: mongoose.connection.readyState === 1 ? "connected" : "connecting",
    timestamp: new Date().toISOString()
  });
});

app.get("/api/health", (req, res) => {
  res.status(200).json({
    status: "ok",
    db: mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    timestamp: new Date().toISOString()
  });
});

app.use("/api/auth", authRoutes);
app.use("/api/movies", movieRoutes);
app.use("/api/theatres", theatreRoutes);
app.use("/api/shows", showRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/feedback", feedbackRoutes);
app.use("/api/locations", locationRoutes);

app.use((req, res) => {
  res.status(404).json({
    message: "API route not found"
  });
});

module.exports = app;
