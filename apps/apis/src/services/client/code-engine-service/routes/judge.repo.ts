import { Hono } from "hono";
import {
  requireClientUserAuth,
  type ClientUserRouteEnv,
} from "../../../../middlewares/client/user-auth.middleware.js";
import { JudgeController } from "../controller/judge.controller.js";

export const judgeRouter = new Hono<ClientUserRouteEnv>();

judgeRouter.use("*", requireClientUserAuth);
judgeRouter.post("/submit",JudgeController.submit);
judgeRouter.get("/result",JudgeController.result);