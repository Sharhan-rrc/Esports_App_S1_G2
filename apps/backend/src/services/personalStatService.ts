import { prisma } from "../db.js";
import { HttpError } from "../middleware/errors.js";
import type { PersonalStatInput } from "../validations/personalStatSchema.js";
function dto(row: { id:number; hoursPlayed:number; highestScore:number; rank:string; game:{ name:string } }) { return { id:row.id, name:row.game.name, hoursPlayed:row.hoursPlayed, highestScore:row.highestScore, rank:row.rank }; }
async function draft(input:PersonalStatInput) {
  const game = await prisma.game.findUnique({where:{name:input.name}});
  if (!game) throw new HttpError(400,"Select a game from the catalogue.");
  return { gameId:game.id, hoursPlayed:input.hoursPlayed, highestScore:input.highestScore, rank:input.rank };
}
export const personalStatService = {
  async list(profileKey: string) { return (await prisma.personalStat.findMany({where:{profileKey}, orderBy:{id:"asc"}, include:{game:true}})).map(dto); },
  async create(profileKey: string, input: PersonalStatInput) {
    const data = await draft(input);
    return dto(await prisma.personalStat.create({ data: { ...data, profileKey }, include: { game: true } }));
  },
  async update(profileKey: string, id: number, input: PersonalStatInput) {
    const data = await draft(input);
    return dto(await prisma.personalStat.update({ where: { id, profileKey }, data, include: { game: true } }));
  },
  async remove(profileKey: string, id: number) {
    await prisma.personalStat.delete({ where: { id, profileKey } });
  },
};
