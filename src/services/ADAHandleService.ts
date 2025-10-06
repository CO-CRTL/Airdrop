export class ADAHandleService {
  private static instance: ADAHandleService;

  private constructor() {}

  public static getInstance(): ADAHandleService {
    if (!ADAHandleService.instance) {
      ADAHandleService.instance = new ADAHandleService();
    }
    return ADAHandleService.instance;
  }

  // Resolve first ADA handle for an address; returns null if none
  public async getFirstHandleForAddress(address: string): Promise<string | null> {
    try {
      if (!address) return null;
      // If an ADA Handle resolver API is configured, try it first
      const apiBase = (globalThis as any).process?.env?.ADAHANDLE_API_URL || (typeof process !== 'undefined' ? (process as any).env?.ADAHANDLE_API_URL : undefined);
      if (apiBase) {
        try {
          const res = await fetch(`${apiBase.replace(/\/$/, '')}/address/${encodeURIComponent(address)}`);
          if (res.ok) {
            const data = await res.json();
            // Expecting shape: { handle: "name" } or { handles: ["name1", ...] }
            const handle = (data && (data.handle || (Array.isArray(data.handles) && data.handles[0]))) || null;
            if (handle && typeof handle === 'string') return handle;
          }
        } catch (_) {}
      }
      // Fallback: no resolver configured or no handle found
      return null;
    } catch {
      return null;
    }
  }
}

export default ADAHandleService;

