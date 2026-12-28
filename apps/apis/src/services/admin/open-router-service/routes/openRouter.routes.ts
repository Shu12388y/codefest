import { Hono } from "hono";
import { openRouterController } from "../controller/openRouter.controller.js";
import { jwtMiddleware } from "../../../../middlewares/admin/jwt-middleware/jwt.middleware.js";
import { requireClientUserAuth } from "../../../../middlewares/client/user-auth.middleware.js";

export const openRouterRoute = new Hono();

openRouterRoute.post("/call", jwtMiddleware.adminAuth, openRouterController.call);
openRouterRoute.post("/hint", requireClientUserAuth, openRouterController.hint);