import { Hono } from "hono";
import { openRouterController } from "../controller/openRouter.controller.js";
import { jwtMiddleware } from "../../../../middlewares/admin/jwt-middleware/jwt.middleware.js";

export const openRouterRoute = new Hono();

openRouterRoute.post("/call", jwtMiddleware.adminAuth, openRouterController.call);
// This route is used by the student-facing web app.
openRouterRoute.post("/hint", openRouterController.hint);