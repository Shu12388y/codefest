import { Hono } from "hono";
import {
  requireClientUserAuth,
  type ClientUserRouteEnv,
} from "../../../../middlewares/client/user-auth.middleware.js";
import { PyqController } from "../controllers/pyq.controller.js";

export const clientPyqRouter = new Hono<ClientUserRouteEnv>();

clientPyqRouter.use("*", requireClientUserAuth);
clientPyqRouter.get("/pyq-tests", PyqController.findAll);
clientPyqRouter.get("/pyq-tests/:id", PyqController.find);
clientPyqRouter.post("/pyq-tests/:id/submit", PyqController.submit);
