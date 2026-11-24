// One-time backfill: ensure every wallet holds at least 50 VE / SVE / GEMS / XP.
// The admin account additionally gets VE / SVE / GEMS / XP topped up to be
// equal to (or greater than) its TOKENS balance.
require("dotenv").config();

const mongoose = require("mongoose");
const Wallet = require("../src/models/Wallet");
const RewardTransaction = require("../src/models/RewardTransaction");
const User = require("../src/models/User");

const MIN_BALANCE = 50;
const ASSETS = ["ve", "sve", "gems", "xp"];

async function backfill() {
  if (!process.env.MONGODB_URI) throw new Error("MONGODB_URI is required");
  await mongoose.connect(process.env.MONGODB_URI);

  const wallets = await Wallet.find({}).lean();
  if (!wallets.length) {
    console.log("No wallets found — nothing to backfill.");
    await mongoose.disconnect();
    return;
  }

  const adminEmail = (process.env.ADMIN_SEED_EMAIL || "").toLowerCase();
  const admin = adminEmail
    ? await User.findOne({ email: adminEmail }).select("_id").lean()
    : null;

  let updated = 0;
  for (const wallet of wallets) {
    const set = {};
    for (const asset of ASSETS) {
      let target = Math.max(wallet[asset] || 0, MIN_BALANCE);
      // Admin: match TOKENS balance at minimum.
      if (admin && String(wallet.user) === String(admin._id)) {
        target = Math.max(target, wallet.tokens || 0);
      }
      if (target > (wallet[asset] || 0)) set[asset] = target;
    }
    if (!Object.keys(set).length) continue;

    await Wallet.updateOne({ _id: wallet._id }, { $set: set });
    await RewardTransaction.insertMany(
      Object.entries(set).map(([asset, amount]) => ({
        user: wallet.user,
        type: asset,
        amount: amount - (wallet[asset] || 0),
        description: `Balance top-up to minimum ${MIN_BALANCE} (${asset.toUpperCase()})`,
        source: "system_backfill",
        idempotencyKey: `backfill_${wallet._id}_${asset}_${Date.now()}`,
      })),
    );
    console.log(`Wallet ${wallet.user}: topped up ${JSON.stringify(set)}`);
    updated += 1;
  }

  console.log(`Done. ${updated} wallet(s) updated.`);
  await mongoose.disconnect();
}

backfill().catch(async (error) => {
  console.error("Backfill failed:", error.message);
  await mongoose.disconnect().catch(() => {});
  process.exitCode = 1;
});
