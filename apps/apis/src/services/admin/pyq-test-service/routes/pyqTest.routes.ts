import { Hono } from "hono";
import { PyqTestController } from "../controllers/pyqTest.controller.js";

export const pyqTestRouter = new Hono();

pyqTestRouter.get("/pyq-tests", PyqTestController.findAll);
pyqTestRouter.get("/pyq-tests/:id", PyqTestController.find);
pyqTestRouter.post("/pyq-tests", PyqTestController.create);
pyqTestRouter.patch("/pyq-tests/:id", PyqTestController.update);
pyqTestRouter.delete("/pyq-tests/:id", PyqTestController.delete);
