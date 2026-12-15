import "dotenv/config";
import express from "express";
import cors from "cors";
import { clerkMiddleware } from "@clerk/express";
import { errors } from "./middleware/errors.js";
import { scoreRoutes } from "./routes/scoreRoutes.js";
import { gameRoutes } from "./routes/gameRoutes.js";
import { streamRoutes } from "./routes/streamRoutes.js";
import { personalStatRoutes } from "./routes/personalStatRoutes.js";
import { favouriteRoutes } from "./routes/favouriteRoutes.js";
const app = express();
const origins = (process.env.FRONTEND_URL || "http://localhost:5173").split(",").map(value => value.trim());
app.use((req, res, next) => {
  const origin = req.get("Origin");
  let sameOrigin = false;
  try { sameOrigin = !!origin && new URL(origin).host === req.get("host"); } catch { /* Malformed origins are rejected below. */ }
  if (origin && !sameOrigin && !origins.includes(origin)) { res.status(403).json({ message: "Origin is not allowed." }); return; }
  next();
});
app.use(cors({ origin: origins, methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"] }));
app.use(clerkMiddleware({ authorizedParties: origins }));
app.use(express.json({ limit: "32kb" }));
app.get("/health", (_req, res) => res.json({ status: "ok" }));
app.use("/api/v1/favourites", favouriteRoutes);
app.use("/api/v1/games", gameRoutes);
app.use("/api/v1/scores", scoreRoutes);
app.use("/api/v1/streams", streamRoutes);
app.use("/api/v1/personal-stats", personalStatRoutes);
app.use((_req, res) => res.status(404).json({ message: "Endpoint not found." }));
app.use(errors);
export default app;
