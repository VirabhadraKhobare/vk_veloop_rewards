const mongoose = require("mongoose");

const walletSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    // Minimum 50 starting balance for every user (VE, SVE, GEMS, XP),
    // matching or exceeding the TOKENS balance.
    ve: { type: Number, min: 0, default: 50 },
    sve: { type: Number, min: 0, default: 50 },
    gems: { type: Number, min: 0, default: 50 },
    tokens: { type: Number, min: 0, default: 0 },
    xp: { type: Number, min: 0, default: 50 },
    reservedWithdrawal: { type: Number, min: 0, default: 0 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Wallet", walletSchema);
