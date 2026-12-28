import mongoose from "mongoose";

export const PURCHASE_TYPES = ["course", "test-series"] as const;
export type PurchaseType = (typeof PURCHASE_TYPES)[number];

const userPurchaseSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      trim: true,
    },
    purchaseType: {
      type: String,
      required: true,
      enum: PURCHASE_TYPES,
    },
    purchaseId: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
  },
);

userPurchaseSchema.index(
  { userId: 1, purchaseType: 1, purchaseId: 1 },
  { unique: true },
);

export const UserPurchase =
  mongoose.models.userpurchase ||
  mongoose.model("userpurchase", userPurchaseSchema);
