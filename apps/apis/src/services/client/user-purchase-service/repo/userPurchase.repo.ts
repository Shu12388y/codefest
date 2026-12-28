import {
  UserPurchase,
  type PurchaseType,
} from "../../../../schema/users-purchases/userPurchases.model.js";

type NewUserPurchase = {
  userId: string;
  purchaseType: PurchaseType;
  purchaseId: string;
};

export class UserPurchaseRepo {
  static async create(data: NewUserPurchase) {
    return UserPurchase.create(data);
  }

  static async findForUser(userId: string, purchaseType?: PurchaseType) {
    return UserPurchase.find({
      userId,
      ...(purchaseType ? { purchaseType } : {}),
    }).sort({ createdAt: -1 });
  }

  static async exists(
    userId: string,
    purchaseType: PurchaseType,
    purchaseId: string,
  ) {
    return UserPurchase.exists({ userId, purchaseType, purchaseId });
  }
}
