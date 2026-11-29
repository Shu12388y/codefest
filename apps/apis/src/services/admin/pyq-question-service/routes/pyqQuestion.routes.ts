import { Hono } from "hono";
import { PyqQuestionController } from "../controllers/pyqQuestion.controller.js";

export const pyqQuestionRouter = new Hono();

pyqQuestionRouter.get("/pyq-questions", PyqQuestionController.findAll);
pyqQuestionRouter.get("/pyq-questions/:id", PyqQuestionController.find);
pyqQuestionRouter.post("/pyq-questions/upload", PyqQuestionController.uploadPdf);
pyqQuestionRouter.patch("/pyq-questions/:id", PyqQuestionController.update);
