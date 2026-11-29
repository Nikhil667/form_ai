import express from "express";
import cors from "cors";
import { env, aiEnabled } from "./env.js";
import { healthRouter } from "./routes/health.js";
import { configRouter } from "./routes/config.js";

const app = express();

app.disable("x-powered-by");
app.use(
  cors({
    origin: env.allowedOrigins.includes("*") ? true : env.allowedOrigins,
  }),
);
app.use(express.json({ limit: "100kb" }));

app.use("/api", healthRouter);
app.use("/api", configRouter);

// Unknown API route
app.use("/api", (_req, res) => {
  res.status(404).json({ error: "NOT_FOUND" });
});

// Last-resort error handler: never leak stack traces to the client.
app.use(
  (err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err);
    res.status(500).json({ error: "INTERNAL_ERROR" });
  },
);

app.listen(env.port, () => {
  console.log(`Patriq backend listening on :${env.port}`);
  console.log(aiEnabled() ? "AI features: enabled" : "AI features: disabled (GEMINI_API_KEY not set)");
});
