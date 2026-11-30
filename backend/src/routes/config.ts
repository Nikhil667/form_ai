import { Router } from "express";

export const configRouter = Router();

// The frontend calls this on startup to learn which features the server offers.
// Uploading any form (AI reading) is planned but not part of this build.
configRouter.get("/config", (_req, res) => {
  res.json({ aiEnabled: false, languages: ["hi", "en"] });
});
