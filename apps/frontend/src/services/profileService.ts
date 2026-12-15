import { createProfileRepository } from "../repositories/profileRepository.ts";
import { validateStats, summarizeGames } from "./profileRules.ts";
import type { StatsForm } from "../types/profile.ts";

export function createProfileService(getToken: () => Promise<string | null>) {
  const repository = createProfileRepository(getToken);

  function draft(form: StatsForm, id?: number) {
    const error = validateStats(form, repository.getAll(), id);
    if (error) throw new Error(error);
    return {
      name: form.name.trim(),
      hoursPlayed: Number(form.hoursPlayed),
      highestScore: Number(form.highestScore),
      rank: form.rank.trim() || "Unranked",
    };
  }

  return {
    getSnapshot: repository.getAll,
    getState: repository.getState,
    subscribe: repository.subscribe,
    load: repository.load,
    summarize: summarizeGames,
    add: (form: StatsForm) => repository.create(draft(form)),
    update: (id: number, form: StatsForm) => repository.update(id, draft(form, id)),
    remove: repository.delete,
  };
}
