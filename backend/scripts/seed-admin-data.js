/* Give the admin account itself referral history + unlocked achievements
   so the admin's own pages are not empty. Run: node scripts/seed-admin-data.js */
const mongoose = require("mongoose");
require("dotenv").config();

const Referral = require("../src/models/Referral");
const Achievement = require("../src/models/Achievement");
const UserAchievement = require("../src/models/UserAchievement");
const User = require("../src/models/User");

(async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  const admin = await User.findOne({ role: "admin" }).select("_id").lean();
  if (!admin) throw new Error("no admin user");

  // Referrals where admin is the referrer
  const haveRef = new Set(
    (await Referral.find({ referrer: admin._id }).distinct("referredUser")).map(
      String,
    ),
  );
  const candidates = await User.find({ _id: { $ne: admin._id } })
    .select("_id")
    .limit(6)
    .lean();
  const docs = candidates
    .filter((u) => !haveRef.has(String(u._id)))
    .slice(0, 4)
    .map((u, i) => ({
      referrer: admin._id,
      referredUser: u._id,
      status: i % 4 === 3 ? "pending" : "successful",
      rewardAmount: i % 4 === 3 ? 0 : 50,
      rewardAwardedAt: i % 4 === 3 ? null : new Date(Date.now() - i * 86400000),
    }));
  if (docs.length) {
    await Referral.insertMany(docs);
    console.log(`inserted ${docs.length} referrals for admin`);
  } else console.log("admin referrals already present");

  // Unlocked achievements for admin
  const achievements = await Achievement.find().limit(6).lean();
  const haveAch = new Set(
    (
      await UserAchievement.find({ user: admin._id }).distinct("achievement")
    ).map(String),
  );
  const achDocs = achievements
    .filter((a) => !haveAch.has(String(a._id)))
    .map((a, i) => ({
      user: admin._id,
      achievement: a._id,
      progress: a.target,
      unlockedAt: new Date(Date.now() - i * 3600000),
    }));
  if (achDocs.length) {
    await UserAchievement.insertMany(achDocs);
    console.log(`inserted ${achDocs.length} achievements for admin`);
  } else console.log("admin achievements already present");

  await mongoose.disconnect();
  console.log("done");
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
