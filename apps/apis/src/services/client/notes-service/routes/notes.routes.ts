import { Hono } from "hono";
import {
	requireClientUserAuth,
	type ClientUserRouteEnv,
} from "../../../../middlewares/client/user-auth.middleware.js";
import { ClientNotesController } from "../controllers/notes.controller.js";

export const clientNotesRouter = new Hono<ClientUserRouteEnv>();

clientNotesRouter.use("*", requireClientUserAuth);
clientNotesRouter.get("/notes", ClientNotesController.findAll);
clientNotesRouter.get("/notes/:id", ClientNotesController.find);
