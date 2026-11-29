import { Hono } from "hono";
import { PyqTestController } from "../controllers/pyqTest.controller.js";
import { jwtMiddleware } from "../../../../middlewares/admin/jwt-middleware/jwt.middleware.js";

export const pyqTestRouter = new Hono();

pyqTestRouter.use("*", jwtMiddleware.adminAuth);

pyqTestRouter.get("/pyq-tests", PyqTestController.findAll);
pyqTestRouter.get("/pyq-tests/:id", PyqTestController.find);
pyqTestRouter.post("/pyq-tests", PyqTestController.create);
pyqTestRouter.patch("/pyq-tests/:id", PyqTestController.update);
pyqTestRouter.delete("/pyq-tests/:id", PyqTestController.delete);
