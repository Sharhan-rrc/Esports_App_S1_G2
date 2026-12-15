import { createApiRepository } from "./apiRepository.ts";
import type { Favourite } from "../types/game.ts";
export const favouriteRepository=createApiRepository<Favourite>("/favourites");
