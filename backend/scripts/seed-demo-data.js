/* Seed demo data so no section of the app renders empty:
   - referrals for users
   - unlocked user achievements (userachievements)
   Run: node scripts/seed-demo-data.js */
const mongoose = require("mongoose");
require("dotenv").config();

const Referral = require("../src/models/Referral");
const Achievement = require("../src/models/Achievement");
const UserAchievement = require("../src/models/UserAchievement");
const User = require("../src/models/User");

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log("connected");

  const users = await User.find({ role: { $ne: "admin" } })
    .select("_id username")
    .lean();
  const referrers = users.slice(0, Math.ceil(users.length / 2));
  const referees = users.slice(Math.ceil(users.length / 2));

  // ---- Referrals ----
  const existingReferrals = await Referral.countDocuments();
  if (existingReferrals === 0) {
    const docs = [];
    referees.forEach((referee, i) => {
      const referrer = referrers[i % referrers.length];
      if (!referrer) return;
      docs.push({
        referrer: referrer._id,
        referredUser: referee._id,
        status: i % 3 === 0 ? "pending" : "successful",
        rewardAmount: i % 3 !== 0 ? 50 : 0,
        rewardAwardedAt:
          i % 3 !== 0 ? new Date(Date.now() - i * 86400000) : null,
        createdAt: new Date(Date.now() - i * 86400000),
      });
    });
    if (docs.length) {
      await Referral.insertMany(docs);
      console.log(`inserted ${docs.length} referrals`);
    }
  } else {
    console.log(`referrals already present: ${existingReferrals}`);
  }

  // ---- User achievements ----
  const existingUnlocks = await UserAchievement.countDocuments();
  if (existingUnlocks === 0) {
    const achievements = await Achievement.find().limit(6).lean();
    const docs = [];
    users.forEach((user, ui) => {
      achievements.forEach((ach, ai) => {
        // unlock roughly half of achievements for half the users
        if ((ui + ai) % 2 === 0) {
          docs.push({
            user: user._id,
            achievement: ach._id,
            progress: ach.target,
            unlockedAt: new Date(Date.now() - ai * 3600000),
          });
        } else if (ai % 2 === 0) {
          docs.push({
            user: user._id,
            achievement: ach._id,
            progress: Math.max(1, Math.floor((ach.target || 10) * 0.4)),
          });
        }
      });
    });
    if (docs.length) {
      await UserAchievement.insertMany(docs);
      console.log(`inserted ${docs.length} user achievements`);
    }
  } else {
    console.log(`user achievements already present: ${existingUnlocks}`);
  }

  await mongoose.disconnect();
  console.log("done");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
