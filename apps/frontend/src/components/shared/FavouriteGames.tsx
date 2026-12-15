import { SignInButton, useAuth } from "@clerk/react";
import { useState } from "react";
import { useFavourites } from "../../hooks/useFavourites.ts";
import "./Sprint3.css";

/** Shared presentation used by Dashboard, Profile and Admin. The hook delegates
 * rules to a service and storage to a repository; App no longer passes favourites.
 */
export default function FavouriteGames({ allowAdd = false }: { allowAdd?: boolean }) {
  const { isSignedIn } = useAuth();
  const { games, favourites, add, remove, error, notice, loading, saving, loaded, retry } = useFavourites();
  const [selectedId, setSelectedId] = useState("");
  const selected = games.some((game) => String(game.id) === selectedId)
    ? selectedId : String(games[0]?.id ?? "");
  if (!isSignedIn) return <section className="sprint3-panel"><h2>Favourite Games</h2><p>Sign in to save your favourites.</p><SignInButton mode="modal"><button type="button">Sign in</button></SignInButton></section>;
  return (
    <section className="sprint3-panel">
      <h2>Favourite Games</h2>
      {loading && <p role="status">Loading your favourite games...</p>}
      {error && <button type="button" onClick={retry} disabled={loading || saving}>Retry favourites</button>}
      {allowAdd && (
        <form className="sprint3-form" onSubmit={(event) => {
          event.preventDefault(); add(Number(selected));
        }}>
          <label>Choose a favourite game
            <select disabled={loading || saving || !loaded} value={selected} onChange={(event) => setSelectedId(event.target.value)}>
              {!games.length && <option value="">No games available</option>}
              {games.map((game) => <option key={game.id} value={game.id}>{game.name}</option>)}
            </select>
          </label>
          <button type="submit" disabled={!games.length || loading || saving || !loaded}>Add favourite</button>
        </form>
      )}
      {error && <p role="alert">{error}</p>}
      <p role="status">{notice}</p>
      {!favourites.length ? <p>No favourite games yet. Add one from Dashboard.</p> : (
        <ul className="sprint3-list">
          {favourites.map((game) => (
            <li key={game.id}>
              <span>{game.name}</span>
              <button type="button" disabled={loading || saving} onClick={() => remove(game.id)}
                aria-label={"Remove favourite " + game.name}>Remove</button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
