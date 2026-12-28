import { Hono } from "hono";
import {
  requireClientUserAuth,
  type ClientUserRouteEnv,
} from "../../../../middlewares/client/user-auth.middleware.js";
import { JobPostController } from "../controllers/jobPost.controller.js";

export const clientJobPostRouter = new Hono<ClientUserRouteEnv>();

clientJobPostRouter.use("*", requireClientUserAuth);
clientJobPostRouter.get("/jobs", JobPostController.findAll);
clientJobPostRouter.get("/job/:title", JobPostController.find);
