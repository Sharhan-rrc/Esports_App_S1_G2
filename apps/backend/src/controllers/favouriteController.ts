import type { RequestHandler } from "express";
import { favouriteService } from "../services/favouriteService.js";
export const listFavourites: RequestHandler = async (_req,res) => { res.json(await favouriteService.list(res.locals.user.id)); };
export const addFavourite: RequestHandler = async (_req,res) => { res.status(201).json(await favouriteService.create(res.locals.user.id,res.locals.input.body.gameId)); };
export const removeFavourite: RequestHandler = async (_req,res) => { await favouriteService.remove(res.locals.user.id,res.locals.input.params.id);res.status(204).end(); };
