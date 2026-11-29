import { Hono } from "hono";
import { PyqQuestionController } from "../controllers/pyqQuestion.controller.js";
import { jwtMiddleware } from "../../../../middlewares/admin/jwt-middleware/jwt.middleware.js";

export const pyqQuestionRouter = new Hono();

pyqQuestionRouter.use("*", jwtMiddleware.adminAuth);

pyqQuestionRouter.get("/pyq-questions", PyqQuestionController.findAll);
pyqQuestionRouter.get("/pyq-questions/:id", PyqQuestionController.find);
pyqQuestionRouter.post("/pyq-questions/upload", PyqQuestionController.uploadPdf);
pyqQuestionRouter.patch("/pyq-questions/:id", PyqQuestionController.update);
