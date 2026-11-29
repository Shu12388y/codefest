import { Hono } from "hono";
import { JobPostController } from "../controllers/jobPost.controller.js";
import { jwtMiddleware } from "../../../../middlewares/admin/jwt-middleware/jwt.middleware.js";

export const jobPostRouter = new Hono();

jobPostRouter.use("*", jwtMiddleware.adminAuth);

jobPostRouter.get("/jobs", JobPostController.findAll);
jobPostRouter.get("/job/:title", JobPostController.find);
jobPostRouter.post("/job", JobPostController.create);
jobPostRouter.patch("/job/:id", JobPostController.update);
jobPostRouter.delete("/job/:id", JobPostController.delete);
