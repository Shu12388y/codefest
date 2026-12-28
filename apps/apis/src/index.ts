import { DB_CONNECT } from "./database/db.js";
import { ENV } from "./env/env.js";
import { serve as nodeServe } from "@hono/node-server";
import { Hono } from "hono";
import morgan from "morgan";
import type { IncomingMessage, ServerResponse } from "node:http";
import { authRouter } from "./services/admin/auth-service/routes/auth.routes.js";
import { blogsRouter } from "./services/admin/blogs-service/routes/blogs.routes.js";
import { dsaQuestionRouter } from "./services/admin/dsa-question-service/routes/dsaQuestion.route.js";
import { jobPostRouter } from "./services/admin/job-service/routes/jobPost.route.js";
import { openRouterRoute } from "./services/admin/open-router-service/routes/openRouter.routes.js";
import { analysisRouter } from "./services/admin/analysis-service/routes/analysis.routes.js";
import { submissionRouter } from "./services/admin/submission-service/routes/submission.routes.js";
import { clientBlogRouter } from "./services/client/blog-service/routes/blog.routes.js";
import { clientJobPostRouter } from "./services/client/jobPost-service/routes/jobPost.routes.js";
import { cors } from "hono/cors";
import { serve as inngestServe } from "inngest/hono";
import { inngest,functions } from "./utils/inngest/inngest.js";
import { judgeRouter } from "./services/client/code-engine-service/routes/judge.repo.js";
import { quizRouter } from "./services/client/quiz-service/routes/quiz.routes.js";
import { pyqTestRouter } from "./services/admin/pyq-test-service/routes/pyqTest.routes.js";
import { pyqQuestionRouter } from "./services/admin/pyq-question-service/routes/pyqQuestion.routes.js";
import { clientPyqRouter } from "./services/client/pyq-service/routes/pyq.routes.js";
import { videoRouter } from "./services/admin/video-service/routes/video.routes.js";
import { clientUserAuthRouter } from "./services/client/auth-service/routes/userAuth.routes.js";
import { clientUserPurchaseRouter } from "./services/client/user-purchase-service/routes/userPurchase.routes.js";
import { clientNotesRouter } from "./services/client/notes-service/routes/notes.routes.js";
import { notesRouter } from "./services/admin/notes-service/routes/notes.routes.js";
import { clientDsaQuestionRouter } from "./services/client/dsa-question-service/routes/dsaQuestion.routes.js";


type NodeBindings = {
  incoming: IncomingMessage;
  outgoing: ServerResponse;
};

const requestLogger = morgan("dev");

export const app = new Hono<{ Bindings: NodeBindings }>();

app.use("*", async (c, next) => {
  await new Promise<void>((resolve, reject) => {
    requestLogger(c.env.incoming, c.env.outgoing, (error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
  await next();
});

app.use(
  cors({
    origin: ENV.CORS_ORIGINS,
  }),
);
app.on(
  ["GET", "PUT", "POST"],
  ["/api/inngest"],
  inngestServe({
    client: inngest,
    functions,
  })
);


app.get("/api/v1/admin/health", (c) => {
  c.status(200);
  return c.json("Healthy");
});

app.route("/api/v1/admin", authRouter);
app.route("/api/v1/admin", blogsRouter);
app.route("/api/v1/admin", dsaQuestionRouter);
app.route("/api/v1/admin", jobPostRouter);
app.route("/api/v1/admin", openRouterRoute);
app.route("/api/v1/admin", analysisRouter);
app.route("/api/v1/admin", submissionRouter);
app.route("/api/v1/admin", pyqTestRouter);
app.route("/api/v1/admin", pyqQuestionRouter);
app.route("/api/v1/admin", videoRouter);
app.route("/api/v1/admin", notesRouter);

// Mount public and role-specific routes before the root client routers' wildcard auth middleware.
app.route("/api/v1/user-auth", clientUserAuthRouter);
app.route("/api/v1/user-purchases", clientUserPurchaseRouter);
app.route("/api/v1", clientBlogRouter);
app.route("/api/v1", clientNotesRouter);
app.route("/api/v1", clientJobPostRouter);
app.route("/api/v1", clientDsaQuestionRouter);
app.route("/api/v1", judgeRouter);
app.route("/api/v1", quizRouter);
app.route("/api/v1", clientPyqRouter);


DB_CONNECT(ENV.DB_URI)
    .then(() => {
      nodeServe(
        {
          fetch: app.fetch,
          port: parseInt(ENV.PORT),
        },
        (info) => {
          console.log(`Server is running on http://localhost:${info.port}`);
        },
      );
    })
    .catch((e) => {
      console.log(e);
    });
export default app;