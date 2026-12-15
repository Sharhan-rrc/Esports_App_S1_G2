import { getAuth } from "@clerk/express";
import type { RequestHandler } from "express";
import { prisma } from "../db.js";
import { HttpError } from "./errors.js";
import { scheduleUserReportRefresh } from "../logging/userReport.js";
export const requireUser: RequestHandler = async (req, res, next) => {
  const { userId } = getAuth(req);
  if (!userId) throw new HttpError(401, "Sign in to continue.");
  res.locals.user = await prisma.user.upsert({ where: { clerkId: userId }, create: { clerkId: userId }, update: {} });
  scheduleUserReportRefresh();
  next();
};
export const requireAdmin: RequestHandler = (req, _res, next) => {
  const auth = getAuth(req);
  if (!auth.userId) throw new HttpError(401, "Sign in to continue.");
  const metadata = auth.sessionClaims?.metadata as { role?: string } | undefined;
  if (metadata?.role !== "admin") throw new HttpError(403, "Administrator access required.");
  next();
};
