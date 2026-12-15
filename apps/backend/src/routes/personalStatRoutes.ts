import { Router } from "express";
import { clerkMiddleware, getAuth } from "@clerk/express";
import { validate,empty,idParams } from "../middleware/validate.js";
import { personalStatSchema } from "../validations/personalStatSchema.js";
import { listPersonalStat,createPersonalStat,updatePersonalStat,deletePersonalStat } from "../controllers/personalStatController.js";
export const personalStatRoutes=Router();
personalStatRoutes.use((req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  if (!req.get("Authorization")) {
    res.status(401).json({ message: "Sign in to access your profile." });
    return;
  }
  if (!process.env.CLERK_SECRET_KEY || !process.env.CLERK_PUBLISHABLE_KEY) {
    res.status(503).json({ message: "Profile sign-in is unavailable." });
    return;
  }
  next();
});
personalStatRoutes.use(clerkMiddleware({
  authorizedParties: (process.env.FRONTEND_URL || "http://localhost:5173")
    .split(",").map(origin => origin.trim()).filter(Boolean),
}));
personalStatRoutes.use((req, res, next) => {
  const { userId } = getAuth(req);
  if (!userId) {
    res.status(401).json({ message: "Sign in to access your profile." });
    return;
  }
  res.locals.profileKey = userId;
  next();
});
personalStatRoutes.get("/",validate(),listPersonalStat);
personalStatRoutes.post("/",validate(personalStatSchema),createPersonalStat);
personalStatRoutes.put("/:id",validate(personalStatSchema,idParams),updatePersonalStat);
personalStatRoutes.delete("/:id",validate(empty,idParams),deletePersonalStat);
