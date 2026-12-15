import { useEffect, useSyncExternalStore } from "react";
import { useAuth } from "@clerk/react";
import { favouriteService } from "../services/favouriteService.ts";
import { useGames } from "./useGames.ts";
import { useAsyncFeedback } from "./useAsyncFeedback.ts";
export function useFavourites() {
  const { isSignedIn, userId }=useAuth();
  const games=useGames();
  const entries=useSyncExternalStore(favouriteService.subscribe,favouriteService.getSnapshot,favouriteService.getSnapshot);
  const state=useSyncExternalStore(favouriteService.subscribe,favouriteService.getState,favouriteService.getState);
  const feedback=useAsyncFeedback();
  useEffect(()=>{if(isSignedIn) void favouriteService.load().catch(()=>undefined);},[isSignedIn,userId]);
  return {games,favourites:isSignedIn?favouriteService.getGames(entries,games):[],...state,
    error:feedback.error||state.error,notice:feedback.notice,clear:feedback.clear,
    retry:()=>{void favouriteService.load(true).catch(()=>undefined);},
    add:(gameId:number)=>feedback.run(()=>favouriteService.addFavourite(gameId),"Favourite saved to your account."),
    remove:(gameId:number)=>feedback.run(()=>favouriteService.removeFavourite(gameId),"Favourite removed."),
  };
}
