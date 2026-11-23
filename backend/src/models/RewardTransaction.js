const mongoose = require("mongoose");

const rewardTransactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ["ve", "sve", "gems", "tokens", "xp"], required: true },
    amount: { type: Number, required: true },
    status: { type: String, enum: ["pending", "approved", "rejected"], default: "approved" },
    description: { type: String, required: true, trim: true, maxlength: 300 },
    source: { type: String, trim: true, maxlength: 100 },
    idempotencyKey: { type: String, trim: true },
  },
  { timestamps: true }
);

rewardTransactionSchema.index({ user: 1, createdAt: -1 });
// Unique idempotency guard. A sparse index is NOT enough here: Mongoose
// persists an unset `idempotencyKey` as null and null IS indexed, so a user
// with two keyless transactions (e.g. the two signup-bonus entries created on
// register) trips a duplicate-key error and registration 409s after the user
// row was already written. A partial filter on the field's type only enforces
// uniqueness for real keys and lets multiple null/absent keys coexist.
rewardTransactionSchema.index(
  { user: 1, idempotencyKey: 1 },
  {
    unique: true,
    partialFilterExpression: { idempotencyKey: { $type: "string" } },
  },
);

module.exports = mongoose.model("RewardTransaction", rewardTransactionSchema);
