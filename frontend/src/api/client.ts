// Calls to the backend. Empty VITE_API_URL = same address (Docker / dev proxy).

const BASE = (import.meta.env.VITE_API_URL ?? "").replace(/\/$/, "");

export interface AppConfig {
  aiEnabled: boolean;
  /** false when the backend could not be reached at all */
  backendReachable: boolean;
}

export async function getConfig(): Promise<AppConfig> {
  try {
    const r = await fetch(`${BASE}/api/config`, { signal: AbortSignal.timeout(8000) });
    if (!r.ok) return { aiEnabled: false, backendReachable: false };
    const c = (await r.json()) as { aiEnabled?: boolean };
    return { aiEnabled: !!c.aiEnabled, backendReachable: true };
  } catch {
    // The sample slip works without the backend, so this is not fatal.
    return { aiEnabled: false, backendReachable: false };
  }
}
