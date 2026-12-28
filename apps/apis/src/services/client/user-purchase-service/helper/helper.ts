import { PURCHASE_TYPES, type PurchaseType } from "../../../../schema/users-purchases/userPurchases.model.js";


export function isPurchaseType(value: unknown): value is PurchaseType {
  return PURCHASE_TYPES.some((purchaseType) => purchaseType === value);
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}


export function isDuplicateKeyError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    error.code === 11000
  );
}