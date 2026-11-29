import { Hono } from "hono";
import { PyqController } from "../controllers/pyq.controller.js";

export const clientPyqRouter = new Hono();

clientPyqRouter.get("/pyq-tests", PyqController.findAll);
clientPyqRouter.get("/pyq-tests/:id", PyqController.find);
clientPyqRouter.post("/pyq-tests/:id/submit", PyqController.submit);
