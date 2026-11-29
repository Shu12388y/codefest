import { Hono } from "hono";
import { AnalysisController } from "../controller/analysis.controller.js";
import { jwtMiddleware } from "../../../../middlewares/admin/jwt-middleware/jwt.middleware.js";

export const analysisRouter = new Hono();

analysisRouter.use("*", jwtMiddleware.adminAuth);

analysisRouter.get("/analysis", AnalysisController.overview);
