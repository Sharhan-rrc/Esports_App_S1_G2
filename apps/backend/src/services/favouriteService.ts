import { prisma } from "../db.js";
import { HttpError } from "../middleware/errors.js";
export const favouriteService = {
  list(userId: number) { return prisma.userGame.findMany({ where: { userId }, select: { id: true, gameId: true }, orderBy: { id: "asc" } }); },
  async create(userId: number, gameId: number) {
    if (!await prisma.game.findUnique({where:{id:gameId}})) throw new HttpError(400,"Select a game from the catalogue.");
    return prisma.userGame.create({ data:{userId,gameId}, select:{id:true,gameId:true} });
  },
  async remove(userId: number, id: number) {
    const result=await prisma.userGame.deleteMany({where:{userId,id}});
    if (!result.count) throw new HttpError(404,"This favourite is unavailable.");
  },
};
