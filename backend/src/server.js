require("dotenv").config();

const express = require("express");
const mongoose = require("mongoose");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const path = require("path");
const rateLimit = require("express-rate-limit");
const authRoutes = require("./routes/auth");
const rewardsRoutes = require("./routes/rewards");
const achievementsRoutes = require("./routes/achievements");
const referralsRoutes = require("./routes/referrals");
const withdrawalsRoutes = require("./routes/withdrawals");
const adminRoutes = require("./routes/admin");
const profileRoutes = require("./routes/profile");

const app = express();

app.set("trust proxy", 1); // behind Vite dev proxy / local testing, rate limits keyed per real client

app.use(
  helmet({
    // Avatars under /uploads are loaded cross-origin by the frontend, so the
    // default `same-origin` CORP makes the browser block the image
    // (net::ERR_BLOCKED_BY_RESPONSE.NotSameOrigin) and show a broken image.
    crossOriginResourcePolicy: { policy: "cross-origin" },
  }),
);

const allowedOrigins = [
  "http://localhost:5173",
  "http://localhost:5174",
  "http://localhost:4173",
  "http://localhost:4174",
  "https://veloop-user-profile.vercel.app",
  "https://veloop-rewards-pearl.vercel.app",
  "https://vk-veloop-rewards.onrender.com",
  ...(process.env.CLIENT_URL ? process.env.CLIENT_URL.split(",").map((o) => o.trim()) : []),
].filter(Boolean);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow same-origin/no-origin requests (health checks, curl, mobile apps)
      if (!origin || allowedOrigins.includes(origin)) return callback(null, true);
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  }),
);

app.use(express.json({ limit: "10kb" }));
app.use(cookieParser());

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET is missing from backend/.env");
}

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many authentication attempts. Try again later.",
  },
  // The unauthenticated /me probe runs on every page load; don't burn the budget on it.
  skip: (req) => req.method === "GET" && req.path === "/me",
});

app.use("/api/auth", authLimiter, authRoutes);
// Serve locally uploaded avatars (profile pictures chosen from the user's device).
app.use(
  "/uploads",
  express.static(path.join(__dirname, "..", "uploads"), { maxAge: "7d" }),
);
app.use("/api/rewards", rewardsRoutes);
app.use("/api/achievements", achievementsRoutes);
app.use("/api/referrals", referralsRoutes);
app.use("/api/withdrawals", withdrawalsRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/profile", profileRoutes);

app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    message: "VELOop Rewards API is running",
    database:
      mongoose.connection.readyState === 1 ? "connected" : "disconnected",
    timestamp: new Date().toISOString(),
  });
});

app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "API endpoint not found",
  });
});

app.use((error, req, res, next) => {
  console.error("API request failed:", error);
  if (res.headersSent) return next(error);
  return res.status(error.statusCode || 500).json({
    success: false,
    message: "An unexpected server error occurred",
  });
});

async function startServer() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI is missing from backend/.env");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  console.log("MongoDB connected successfully");

  const PORT = process.env.PORT || 5000;

  app.listen(PORT, () => {
    console.log(`VELOop API running at http://localhost:${PORT}`);
  });
}

startServer().catch((error) => {
  console.error("Failed to start VELOop API:", error.message);
  process.exit(1);
});
