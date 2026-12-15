type TokenGetter = () => Promise<string | null>;
let sessionId: string | null = null;
let sessionVersion = 0;
let tokenGetter: TokenGetter = async () => null;
const sessionListeners = new Set<() => void>();
export function configureSession(id: string | null, getToken: TokenGetter) {
  tokenGetter = getToken;
  if (sessionId === id) return;
  sessionId = id; sessionVersion++;
  sessionListeners.forEach(listener => listener());
}
export function onSessionChange(listener: () => void) {
  sessionListeners.add(listener);
}
const baseUrl = (import.meta.env?.VITE_API_BASE_URL ?? (import.meta.env?.PROD ? "" : "http://localhost:3000")).replace(/\/$/, "");
export async function request<T>(path: string, method = "GET", data?: unknown, token?: string | null): Promise<T> {
  const version = sessionVersion;
  token ??= await tokenGetter();
  if (version !== sessionVersion) throw new Error("Account changed. Please retry.");
  let response: Response;
  try {
    response = await fetch(baseUrl + "/api/v1" + path, {
      method, headers: { ...(data === undefined ? {} : { "Content-Type": "application/json" }), ...(token ? { Authorization: "Bearer " + token } : {}) },
      body: data === undefined ? undefined : JSON.stringify(data), signal: AbortSignal.timeout(10000),
    });
  } catch { throw new Error("Cannot reach the API. Check the backend is running, then retry."); }
  if (version !== sessionVersion) throw new Error("Account changed. Please retry.");
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new Error(typeof body?.message === "string" ? body.message : "Request failed. Please try again.");
  }
  const result = response.status === 204 ? undefined as T : await response.json();
  if (version !== sessionVersion) throw new Error("Account changed. Please retry.");
  return result;
}
