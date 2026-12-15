import { getAuth } from "@clerk/express";
import { Router } from "express";
import { validate,empty,idParams } from "../middleware/validate.js";
import { personalStatSchema } from "../validations/personalStatSchema.js";
import { listPersonalStat,createPersonalStat,updatePersonalStat,deletePersonalStat } from "../controllers/personalStatController.js";
import { requireUser } from "../middleware/auth.js";
export const personalStatRoutes=Router();
personalStatRoutes.use((req, res, next) => {
  res.set("Cache-Control", "private, no-store");
  if (!getAuth(req).userId) {
    res.status(401).json({ message: "Sign in to access your profile." });
    return;
  }
  next();
});
personalStatRoutes.use(requireUser);
personalStatRoutes.get("/",validate(),listPersonalStat);
personalStatRoutes.post("/",validate(personalStatSchema),createPersonalStat);
personalStatRoutes.put("/:id",validate(personalStatSchema,idParams),updatePersonalStat);
personalStatRoutes.delete("/:id",validate(empty,idParams),deletePersonalStat);
