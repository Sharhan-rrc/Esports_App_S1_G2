import type { GameStat } from "../types/profile.ts";
import { createApiRepository } from "./apiRepository.ts";
import { request } from "./http.ts";

export function createProfileRepository(getToken: () => Promise<string | null>) {
  return createApiRepository<GameStat>("/personal-stats", async (path, method, data) => {
    const token = await getToken();
    if (!token) throw new Error("Your session expired. Sign in again.");
    return request(path, method, data, token);
  });
}
