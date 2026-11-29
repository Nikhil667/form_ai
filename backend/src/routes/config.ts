import { Router } from "express";
import { aiEnabled } from "../env.js";

export const configRouter = Router();

// The frontend calls this on startup to decide whether to show AI features
// (upload any form) or only the built-in sample slip.
configRouter.get("/config", (_req, res) => {
  res.json({ aiEnabled: aiEnabled() });
});
