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

  // Get all handles for an address
  public async getAllHandlesForAddress(address: string): Promise<string[]> {
    try {
      if (!address) return [];
      const apiBase = (globalThis as any).process?.env?.ADAHANDLE_API_URL || (typeof process !== 'undefined' ? (process as any).env?.ADAHANDLE_API_URL : undefined);
      if (apiBase) {
        try {
          const res = await fetch(`${apiBase.replace(/\/$/, '')}/address/${encodeURIComponent(address)}`);
          if (res.ok) {
            const data = await res.json();
            if (data.handles && Array.isArray(data.handles)) {
              return data.handles;
            }
          }
        } catch (_) {}
      }
      return [];
    } catch {
      return [];
    }
  }

  // Resolve address from handle
  public async getAddressFromHandle(handle: string): Promise<string | null> {
    try {
      if (!handle) return null;
      const apiBase = (globalThis as any).process?.env?.ADAHANDLE_API_URL || (typeof process !== 'undefined' ? (process as any).env?.ADAHANDLE_API_URL : undefined);
      if (apiBase) {
        try {
          const res = await fetch(`${apiBase.replace(/\/$/, '')}/handle/${encodeURIComponent(handle)}`);
          if (res.ok) {
            const data = await res.json();
            return data.address || null;
          }
        } catch (_) {}
      }
      return null;
    } catch {
      return null;
    }
  }

  // Format display name with handle fallback
  public async getDisplayName(address: string, fallbackName?: string): Promise<string> {
    try {
      const handle = await this.getFirstHandleForAddress(address);
      if (handle) {
        return `$${handle}`;
      }
      return fallbackName || address.slice(0, 8) + '...' + address.slice(-8);
    } catch {
      return fallbackName || address.slice(0, 8) + '...' + address.slice(-8);
    }
  }

  // Check if a string is an ADA handle
  public isADAHandle(text: string): boolean {
    // Basic validation for ADA handles
    return /^[a-zA-Z0-9._-]+$/.test(text) && text.length > 0 && text.length < 100;
  }
}

export default ADAHandleService;

