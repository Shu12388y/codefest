import { Hono } from "hono";
import {
  requireClientUserAuth,
  type ClientUserRouteEnv,
} from "../../../../middlewares/client/user-auth.middleware.js";
import { DSAQuestionController } from "../../../admin/dsa-question-service/controllers/dsaQuestion.controller.js";

export const clientDsaQuestionRouter = new Hono<ClientUserRouteEnv>();

clientDsaQuestionRouter.use("*", requireClientUserAuth);
clientDsaQuestionRouter.get("/questions", DSAQuestionController.findAll);
clientDsaQuestionRouter.get("/question/:id", DSAQuestionController.find);
