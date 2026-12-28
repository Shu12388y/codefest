import { Hono } from "hono";
import {
  requireClientUserAuth,
  type ClientUserRouteEnv,
} from "../../../../middlewares/client/user-auth.middleware.js";
import { QuizController } from "../controllers/quiz.controller.js";

export const quizRouter = new Hono<ClientUserRouteEnv>();

quizRouter.use("*", requireClientUserAuth);
quizRouter.post("/quiz/question", QuizController.generateQuestion);
quizRouter.get("/quiz/question/:id", QuizController.getQuestion);
