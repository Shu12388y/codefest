import type { Context } from "hono";
import mongoose from "mongoose";
import { DB_CONNECT } from "../../../../database/db.js";
import { ENV } from "../../../../env/env.js";
import { UserAuth } from "../../../../schema/user-auth/userAuth.model.js";
import { PyqTest } from "../../../../schema/pyq-test/pyqTest.Schema.js";
import type { PurchaseRouteEnv } from "../auth.middleware.js";
import { UserPurchaseRepo } from "../repo/userPurchase.repo.js";
import {isDuplicateKeyError,isRecord,isPurchaseType} from "../helper/helper.js";


export class UserPurchaseController {
  static async create(c: Context<PurchaseRouteEnv>) {
    let body: unknown;
    try {
      body = await c.req.json();
    } catch {
      c.status(400);
      return c.json({ message: "Invalid JSON request body" });
    }

    if (
      !isRecord(body) ||
      typeof body.userId !== "string" ||
      !mongoose.isValidObjectId(body.userId) ||
      !isPurchaseType(body.purchaseType) ||
      typeof body.purchaseId !== "string" ||
      !mongoose.isValidObjectId(body.purchaseId)
    ) {
      c.status(400);
      return c.json({
        message:
          "A valid userId, purchaseId, and purchaseType (course or test-series) are required",
      });
    }

    try {
      await DB_CONNECT(ENV.DB_URI);
      const userExists = await UserAuth.exists({ _id: body.userId });
      if (!userExists) {
        c.status(404);
        return c.json({ message: "User not found" });
      }

      if (body.purchaseType === "test-series") {
        const testSeries = await PyqTest.exists({
          _id: body.purchaseId,
          isActive: { $ne: false },
        });
        if (!testSeries) {
          c.status(404);
          return c.json({ message: "Test series not found" });
        }
      }

      const purchase = await UserPurchaseRepo.create({
        userId: body.userId,
        purchaseType: body.purchaseType,
        purchaseId: body.purchaseId,
      });

      c.status(201);
      return c.json({ message: "Purchase recorded", data: purchase });
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        c.status(409);
        return c.json({ message: "This purchase has already been recorded" });
      }

      console.error("Could not record user purchase", error);
      c.status(500);
      return c.json({ message: "Could not record user purchase" });
    }
  }

  static async findMine(c: Context<PurchaseRouteEnv>) {
    const principal = c.get("purchasePrincipal");
    if (principal.kind !== "user") {
      c.status(403);
      return c.json({ message: "Forbidden" });
    }

    const requestedType = c.req.query("purchaseType");
    if (requestedType !== undefined && !isPurchaseType(requestedType)) {
      c.status(400);
      return c.json({ message: "purchaseType must be course or test-series" });
    }

    try {
      await DB_CONNECT(ENV.DB_URI);
      const purchases = await UserPurchaseRepo.findForUser(
        principal.userId,
        requestedType,
      );
      c.status(200);
      return c.json({ message: "Purchases found", data: purchases });
    } catch (error) {
      console.error("Could not load user purchases", error);
      c.status(500);
      return c.json({ message: "Could not load user purchases" });
    }
  }

  static async checkMine(c: Context<PurchaseRouteEnv>) {
    const principal = c.get("purchasePrincipal");
    if (principal.kind !== "user") {
      c.status(403);
      return c.json({ message: "Forbidden" });
    }

    const purchaseType = c.req.param("purchaseType");
    const purchaseId = c.req.param("purchaseId");
    if (
      !isPurchaseType(purchaseType) ||
      typeof purchaseId !== "string" ||
      !mongoose.isValidObjectId(purchaseId)
    ) {
      c.status(400);
      return c.json({ message: "A valid purchaseType and purchaseId are required" });
    }

    try {
      await DB_CONNECT(ENV.DB_URI);
      const purchased = await UserPurchaseRepo.exists(
        principal.userId,
        purchaseType,
        purchaseId,
      );
      c.status(200);
      return c.json({ message: "Purchase status found", data: { purchased: Boolean(purchased) } });
    } catch (error) {
      console.error("Could not check user purchase", error);
      c.status(500);
      return c.json({ message: "Could not check user purchase" });
    }
  }
}
