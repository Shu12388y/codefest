import { Hono } from "hono";
import type { PurchaseRouteEnv } from "../auth.middleware.js";
import {
  requirePurchaseAdmin,
  requirePurchaseUser,
} from "../auth.middleware.js";
import { UserPurchaseController } from "../controllers/userPurchase.controller.js";

export const clientUserPurchaseRouter = new Hono<PurchaseRouteEnv>();

clientUserPurchaseRouter.post(
  "/",
  requirePurchaseAdmin,
  UserPurchaseController.create,
);
clientUserPurchaseRouter.get(
  "/",
  requirePurchaseUser,
  UserPurchaseController.findMine,
);
clientUserPurchaseRouter.get(
  "/:purchaseType/:purchaseId",
  requirePurchaseUser,
  UserPurchaseController.checkMine,
);
