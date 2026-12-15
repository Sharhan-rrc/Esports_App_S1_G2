import type { RequestHandler } from "express";
import { personalStatService } from "../services/personalStatService.js";
export const listPersonalStat:RequestHandler = async (_req,res) => { res.json(await personalStatService.list(res.locals.user.clerkId)); };
export const createPersonalStat:RequestHandler = async (_req,res) => { res.status(201).json(await personalStatService.create(res.locals.input.body,res.locals.user.clerkId)); };
export const updatePersonalStat:RequestHandler = async (_req,res) => { res.json(await personalStatService.update(res.locals.input.params.id,res.locals.input.body,res.locals.user.clerkId)); };
export const deletePersonalStat:RequestHandler = async (_req,res) => { await personalStatService.remove(res.locals.input.params.id,res.locals.user.clerkId);res.status(204).end(); };
