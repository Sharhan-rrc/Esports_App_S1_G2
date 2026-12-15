import { request, onSessionChange } from "./http.ts";
/** A subscribed cache of server-confirmed records. Requests run in order. */
export function createApiRepository<T extends { readonly id: number }>(path: string, send: typeof request = request) {
  let generation = 0;
  let records: readonly T[] = Object.freeze([]);
  let state = { loading: false, saving: false, loaded: false, error: "" };
  const listeners = new Set<() => void>();
  let initialLoad: Promise<void> | undefined;
  let queue: Promise<unknown> = Promise.resolve();
  function notify() { listeners.forEach(listener => listener()); }
  function publish(next: readonly T[]) { records = Object.freeze(next.map(row => Object.freeze({ ...row }))); notify(); }
  function run<R>(saving: boolean, action: () => Promise<R>): Promise<R> {
    const version = generation;
    const next = queue.then(async () => {
      if (version !== generation) throw new Error("Account changed. Please retry.");
      state = { ...state, loading: !saving, saving, error: "" }; notify();
      try { return await action(); }
      catch (cause) { if (version === generation) state = { ...state, error: cause instanceof Error ? cause.message : "Request failed." }; throw cause; }
      finally { if (version === generation) { state = { ...state, loading: false, saving: false }; notify(); } }
    });
    queue = next.catch(() => undefined); return next;
  }
  onSessionChange(() => {
    generation++;
    records = Object.freeze([]);
    state = { loading: false, saving: false, loaded: false, error: "" };
    initialLoad = undefined;
    notify();
  });
  const repository = {
    getAll: () => records,
    getById: (id: number) => records.find(row => row.id === id),
    getState: () => state,
    subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; },
    load(force = false): Promise<void> {
      if (!force && state.loaded) return Promise.resolve();
      if (initialLoad) return initialLoad;
      const version = generation;
      initialLoad = run(false, async () => {
        const rows = await send<T[]>(path);
        if (!Array.isArray(rows)) throw new Error("The API returned an invalid list.");
        state = { ...state, loaded: true }; publish(rows);
      }).finally(() => { if (version === generation) initialLoad = undefined; });
      return initialLoad;
    },
    create(draft: Omit<T, "id">, token?: string | null) {
      return run(true, async () => { const row = await send<T>(path, "POST", draft, token); publish([...records, row]); return row; });
    },
    update(id: number, draft: Omit<T, "id">, token?: string | null) {
      return run(true, async () => { const row = await send<T>(path + "/" + id, "PUT", draft, token); publish(records.map(old => old.id === id ? row : old)); return row; });
    },
    delete(id: number, token?: string | null) {
      return run(true, async () => { await send(path + "/" + id, "DELETE", undefined, token); publish(records.filter(row => row.id !== id)); });
    },
  };
  return repository;
}
