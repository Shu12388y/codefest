import { Hono } from "hono";
import { jwtMiddleware } from "../../../../middlewares/admin/jwt-middleware/jwt.middleware.js";
import { VideoController } from "../controllers/video.controller.js";

export const videoRouter = new Hono();

videoRouter.use("*", jwtMiddleware.adminAuth);

videoRouter.get("/video-folders", VideoController.findAll);
videoRouter.get("/video-folders/:id", VideoController.find);
videoRouter.post("/video-folders", VideoController.create);
videoRouter.patch("/video-folders/:id", VideoController.update);
videoRouter.delete("/video-folders/:id", VideoController.delete);
