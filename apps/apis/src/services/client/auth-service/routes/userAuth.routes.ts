import { Hono } from "hono";
import { UserAuthController } from "../controllers/userAuth.controller.js";

export const clientUserAuthRouter = new Hono();

clientUserAuthRouter.post("/signup", UserAuthController.signup);
clientUserAuthRouter.post("/login", UserAuthController.login);
