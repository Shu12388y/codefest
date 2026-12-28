import type { MiddlewareHandler } from "hono";
import { getAuthenticatedClientUserId } from "../../../middlewares/client/user-auth.middleware.js";
import { getAuthenticatedAdminEmail } from "../../../middlewares/admin/jwt-middleware/jwt.middleware.js";

type PurchasePrincipal =
  | { kind: "user"; userId: string }
  | { kind: "admin"; email: string };

export type PurchaseRouteEnv = {
  Variables: {
    purchasePrincipal: PurchasePrincipal;
  };
};

export const requirePurchaseUser: MiddlewareHandler<PurchaseRouteEnv> = async (
  c,
  next,
) => {
  const userId = getAuthenticatedClientUserId(c.req.header("Authorization"));
  if (!userId) {
    c.status(401);
    return c.json({ message: "Unauthorized" });
  }

  c.set("purchasePrincipal", { kind: "user", userId });
  await next();
};

export const requirePurchaseAdmin: MiddlewareHandler<PurchaseRouteEnv> = async (
  c,
  next,
) => {
  const email = getAuthenticatedAdminEmail(c.req.header("Authorization"));
  if (!email) {
    c.status(401);
    return c.json({ message: "Unauthorized" });
  }

  c.set("purchasePrincipal", { kind: "admin", email });
  await next();
};
