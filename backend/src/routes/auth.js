const express = require("express");
const bcrypt = require("bcryptjs");
const multer = require("multer");
const path = require("path");
const fs = require("fs");
const { z } = require("zod");
const User = require("../models/User");
const Referral = require("../models/Referral");
const Wallet = require("../models/Wallet");
const RewardTransaction = require("../models/RewardTransaction");
const {
  authCookieName,
  requireAuth,
  setAuthCookie,
  signToken,
} = require("../middleware/auth");

const router = express.Router();

// ---- avatar upload (from the user's device) ----
const avatarDir = path.join(__dirname, "..", "..", "uploads", "avatars");
fs.mkdirSync(avatarDir, { recursive: true });
const ALLOWED_MIME = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif",
};
const avatarUpload = multer({
  storage: multer.diskStorage({
    destination: avatarDir,
    filename: (req, file, cb) => {
      const ext = ALLOWED_MIME[file.mimetype] || ".jpg";
      cb(null, `${req.user._id}_${Date.now()}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (req, file, cb) => {
    if (ALLOWED_MIME[file.mimetype]) return cb(null, true);
    cb(new Error("Only JPG, PNG, WEBP or GIF images are allowed"));
  },
});

router.post(
  "/me/avatar",
  requireAuth,
  (req, res, next) => {
    avatarUpload.single("avatar")(req, res, (error) => {
      if (error) {
        const message = /file/i.test(error.message)
          ? error.message
          : "Avatar must be an image under 5 MB (JPG, PNG, WEBP or GIF)";
        return res.status(400).json({ success: false, message });
      }
      return next();
    });
  },
  async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({ success: false, message: "No image file received" });
      }
      const previous = req.user.avatarUrl;
      // remove the old local avatar so the uploads folder does not grow forever
      if (previous && previous.startsWith("/uploads/avatars/")) {
        const oldPath = path.join(__dirname, "..", "..", previous);
        fs.promises.unlink(oldPath).catch(() => {});
      }
      const avatarUrl = `/uploads/avatars/${req.file.filename}`;
      const user = await User.findByIdAndUpdate(
        req.user._id,
        { $set: { avatarUrl } },
        { new: true, runValidators: true },
      );
      return res.status(200).json({ success: true, data: user.toSafeObject() });
    } catch (error) {
      return next(error);
    }
  },
);

// ---- avatar delete (remove the profile picture) ----
router.delete("/me/avatar", requireAuth, async (req, res, next) => {
  try {
    const previous = req.user.avatarUrl;
    // remove the stored file (device uploads) so the uploads folder stays clean
    if (previous && previous.startsWith("/uploads/avatars/")) {
      const oldPath = path.join(__dirname, "..", "..", previous);
      fs.promises.unlink(oldPath).catch(() => {});
    }
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: { avatarUrl: "" } },
      { new: true, runValidators: true },
    );
    return res.status(200).json({ success: true, data: user.toSafeObject() });
  } catch (error) {
    return next(error);
  }
});

// Emails are stored lowercase in the User model (email schema has
// `lowercase: true`), so normalize on input too: without this, registering
// "User@Example.com" stores it lowercase, but the duplicate check then
// compares the mixed-case string against stored lowercase ones and wrongly
// reports "already registered" while login also misses the account.
const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email()
  .max(254);

const credentialsSchema = z.object({
  email: emailSchema,
  password: z.string().min(8).max(72),
});

const registrationSchema = credentialsSchema.extend({
  fullName: z.string().trim().min(2).max(100),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,30}$/),
  referralCode: z
    .string()
    .trim()
    .toUpperCase()
    .min(6)
    .max(20)
    .optional()
    .or(z.literal("")),
});

const profileUpdateSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,30}$/),
  // Accept a full https URL (pasted online link) OR a relative
  // /uploads/avatars/... path (picture chosen from the user's device).
  avatarUrl: z
    .string()
    .trim()
    .max(500)
    .refine(
      (value) =>
        value === "" ||
        /^(https?:\/\/)/i.test(value) ||
        /^\/uploads\/avatars\/[\w.-]+$/i.test(value),
      { message: "Avatar must be an image URL or an uploaded picture path" },
    ),
});

function validationError(res, error) {
  return res.status(400).json({
    success: false,
    message: "Invalid request data",
    errors: error.issues.map((issue) => ({
      field: issue.path.join("."),
      message: issue.message,
    })),
  });
}

router.post("/register", async (req, res, next) => {
  const parsed = registrationSchema.safeParse(req.body);

  if (!parsed.success) {
    return validationError(res, parsed.error);
  }

  try {
    const { fullName, username, email, password, referralCode } = parsed.data;
    const existingUser = await User.findOne({
      $or: [{ email }, { username }],
    }).select("_id email username");

    if (existingUser) {
      const field = existingUser.email === email ? "email" : "username";
      return res.status(409).json({
        success: false,
        message: `A user with this ${field} already exists`,
      });
    }

    const passwordHash = await bcrypt.hash(password, 12);
    const referrer = referralCode
      ? await User.findOne({ referralCode, status: "active" }).select("_id")
      : null;
    if (referralCode && !referrer) {
      return res
        .status(400)
        .json({ success: false, message: "Referral code is invalid" });
    }
    const generatedReferralCode =
      `${username.slice(0, 8)}${Math.random().toString(36).slice(2, 8)}`.toUpperCase();
    const user = await User.create({
      fullName,
      username,
      email,
      passwordHash,
      referralCode: generatedReferralCode,
      referredBy: referrer?._id || null,
    });
    await Wallet.create({ user: user._id, ve: 50, sve: 50, gems: 50, tokens: 25, xp: 50 });
    await RewardTransaction.create({
      user: user._id,
      type: "tokens",
      amount: 25,
      description: "Welcome bonus — 25 trial tokens to explore VELOop",
      source: "signup_bonus",
    });
    for (const [type, amount] of [["ve", 50], ["sve", 50], ["gems", 50], ["xp", 50]]) {
      await RewardTransaction.create({
        user: user._id,
        type,
        amount,
        description: `Welcome bonus — ${amount} starter ${type.toUpperCase()}`,
        source: "signup_bonus",
      });
    }
    await RewardTransaction.create({
      user: user._id,
      type: "xp",
      amount: 50,
      description: "Welcome bonus — starter XP",
      source: "signup_bonus",
    });
    if (referrer) {
      await Referral.create({ referrer: referrer._id, referredUser: user._id });
    }
    const token = signToken(user._id);
    setAuthCookie(res, token);
    return res.status(201).json({ success: true, token, data: user.toSafeObject() });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email or username is already in use",
      });
    }
    return next(error);
  }
});

router.post("/login", async (req, res, next) => {
  const parsed = credentialsSchema.safeParse(req.body);

  if (!parsed.success) {
    return validationError(res, parsed.error);
  }

  try {
    const { email, password } = parsed.data;
    const user = await User.findOne({ email }).select("+passwordHash");
    const passwordMatches = user
      ? await bcrypt.compare(password, user.passwordHash)
      : false;

    if (!user || !passwordMatches || user.status !== "active") {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    const token = signToken(user._id);
    setAuthCookie(res, token);
    // Also return the token so clients on browsers that block third-party
    // cookies can fall back to an Authorization header.
    return res.status(200).json({ success: true, token, data: user.toSafeObject() });
  } catch (error) {
    return next(error);
  }
});

router.post("/logout", (req, res) => {
  res.clearCookie(authCookieName, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
  });
  return res.status(200).json({ success: true, message: "Logged out" });
});

router.get("/me", requireAuth, (req, res) => {
  return res.status(200).json({ success: true, data: req.user.toSafeObject() });
});

router.patch("/me", requireAuth, async (req, res, next) => {
  const parsed = profileUpdateSchema.safeParse(req.body);

  if (!parsed.success) {
    return validationError(res, parsed.error);
  }

  try {
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: parsed.data },
      { new: true, runValidators: true },
    );

    return res.status(200).json({ success: true, data: user.toSafeObject() });
  } catch (error) {
    if (error.code === 11000) {
      return res
        .status(409)
        .json({ success: false, message: "Username is already in use" });
    }
    return next(error);
  }
});

module.exports = router;
