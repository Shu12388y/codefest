import { Hono } from "hono";
import {
  requireClientUserAuth,
  type ClientUserRouteEnv,
} from "../../../../middlewares/client/user-auth.middleware.js";
import { BlogController } from "../controllers/blog.controller.js";

export const clientBlogRouter = new Hono<ClientUserRouteEnv>();

clientBlogRouter.use("*", requireClientUserAuth);
clientBlogRouter.get("/blogs", BlogController.findAll);
clientBlogRouter.get("/blog/:title", BlogController.find);
