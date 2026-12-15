import { prisma } from "../db.js";
import { HttpError } from "../middleware/errors.js";
import type { PersonalStatInput } from "../validations/personalStatSchema.js";
function dto(row: { id:number; hoursPlayed:number; highestScore:number; rank:string; game:{ name:string } }) { return { id:row.id, name:row.game.name, hoursPlayed:row.hoursPlayed, highestScore:row.highestScore, rank:row.rank }; }

async function draft(input:PersonalStatInput,profileKey:string) {
  const game = await prisma.game.findUnique({where:{name:input.name}});
  if (!game) throw new HttpError(400,"Select a game from the catalogue.");
  return { gameId:game.id, profileKey, hoursPlayed:input.hoursPlayed, highestScore:input.highestScore, rank:input.rank };
}
async function requireOwn(id:number,profileKey:string) {
  if (!await prisma.personalStat.findFirst({where:{id,profileKey}})) throw new HttpError(404,"These stats no longer exist.");
}
export const personalStatService = {
  async list(profileKey:string) { return (await prisma.personalStat.findMany({where:{profileKey}, orderBy:{id:"asc"}, include:{game:true}})).map(dto); },
  async create(input:PersonalStatInput,profileKey:string) { return dto(await prisma.personalStat.create({data:await draft(input,profileKey), include:{game:true}})); },
  async update(id:number,input:PersonalStatInput,profileKey:string) { await requireOwn(id,profileKey); return dto(await prisma.personalStat.update({where:{id},data:await draft(input,profileKey), include:{game:true}})); },
  async remove(id:number,profileKey:string) { await requireOwn(id,profileKey); await prisma.personalStat.delete({where:{id}}); },
};
