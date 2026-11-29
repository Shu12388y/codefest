import { Hono } from "hono";
import { DSAQuestionController } from "../controllers/dsaQuestion.controller.js";
import { jwtMiddleware } from "../../../../middlewares/admin/jwt-middleware/jwt.middleware.js";

export const dsaQuestionRouter = new Hono();

dsaQuestionRouter.use("*", jwtMiddleware.adminAuth);

dsaQuestionRouter.get("/questions", DSAQuestionController.findAll);
dsaQuestionRouter.get("/question/:id",DSAQuestionController.find);
dsaQuestionRouter.post("/question",DSAQuestionController.create);
dsaQuestionRouter.patch("/question/:id", DSAQuestionController.update);
dsaQuestionRouter.delete("/question/:id", DSAQuestionController.delete);