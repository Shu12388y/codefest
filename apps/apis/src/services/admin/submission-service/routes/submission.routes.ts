import { Hono } from "hono";
import { SubmissionController } from "../controllers/submission.controller.js";
import { jwtMiddleware } from "../../../../middlewares/admin/jwt-middleware/jwt.middleware.js";

export const submissionRouter = new Hono();

submissionRouter.use("*", jwtMiddleware.adminAuth);

submissionRouter.get("/submissions", SubmissionController.findAll);