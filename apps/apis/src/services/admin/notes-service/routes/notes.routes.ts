import { Hono } from "hono";
import { jwtMiddleware } from "../../../../middlewares/admin/jwt-middleware/jwt.middleware.js";
import { NotesController } from "../controllers/notes.controller.js";

export const notesRouter = new Hono();

notesRouter.use("*", jwtMiddleware.adminAuth);

notesRouter.get("/notes/folders", NotesController.findAllFolders);
notesRouter.post("/notes/folders", NotesController.createFolder);
notesRouter.patch("/notes/folders/:id", NotesController.updateFolder);
notesRouter.delete("/notes/folders/:id", NotesController.deleteFolder);
notesRouter.get("/notes/folders/:folderId/files", NotesController.findFilesInFolder);
notesRouter.post("/notes/folders/:folderId/files", NotesController.uploadFiles);
notesRouter.get("/notes", NotesController.findAllFiles);
notesRouter.get("/notes/:id", NotesController.findFile);
notesRouter.patch("/notes/:id", NotesController.replaceFile);
notesRouter.delete("/notes/:id", NotesController.deleteFile);
