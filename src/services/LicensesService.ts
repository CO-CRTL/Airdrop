/**
 * Licenses Service - Public/Open Source Software Licenses
 * Uses the official GitHub Licenses API (no scraping) and links to canonical pages.
 */

export interface OssLicense {
  key: string;            // e.g., "mit"
  name: string;           // e.g., "MIT License"
  spdx_id: string;        // e.g., "MIT"
  url: string;            // API URL for details
  html_url?: string;      // Canonical HTML (choosealicense URL in details)
  description?: string;
  permissions?: string[];
  conditions?: string[];
  limitations?: string[];
}

class LicensesService {
  private static instance: LicensesService;
  private readonly BASE_URL = 'https://api.github.com/licenses';
  private readonly CACHE_DURATION = 24 * 60 * 60 * 1000; // 24 hours
  private cache: Map<string, { data: any; timestamp: number }> = new Map();

  public static getInstance(): LicensesService {
    if (!LicensesService.instance) {
      LicensesService.instance = new LicensesService();
    }
    return LicensesService.instance;
  }

  /**
   * Get list of popular licenses with details (permissions/conditions/limitations)
   */
  public async getLicenses(limit: number = 50): Promise<OssLicense[]> {
    const cacheKey = `licenses_${limit}`;
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data as OssLicense[];
    }

    try {
      // Fetch base list
      const listRes = await fetch(`${this.BASE_URL}`);
      if (!listRes.ok) throw new Error(`GitHub Licenses API error: ${listRes.status}`);
      const listData: Array<{ key: string; name: string; spdx_id: string; url: string }> = await listRes.json();

      // Fetch details in parallel (limited)
      const slice = listData.slice(0, limit);
      const detailPromises = slice.map((lic) => this.getLicenseDetails(lic.url));
      const settled = await Promise.allSettled(detailPromises);

      const licenses: OssLicense[] = settled
        .map((res, idx) => ({ res, base: slice[idx] }))
        .filter((x) => x.res.status === 'fulfilled')
        .map((x: any) => {
          const details = x.res.value as any;
          const base = x.base;
          return {
            key: base.key,
            name: base.name,
            spdx_id: base.spdx_id,
            url: base.url,
            html_url: details?.html_url,
            description: details?.description,
            permissions: details?.permissions || [],
            conditions: details?.conditions || [],
            limitations: details?.limitations || [],
          } as OssLicense;
        });

      this.cache.set(cacheKey, { data: licenses, timestamp: Date.now() });
      return licenses;
    } catch (error) {
      console.error('Error fetching licenses:', error);
      return [];
    }
  }

  /**
   * Get license details from API URL
   */
  private async getLicenseDetails(url: string): Promise<any> {
    const cacheKey = `license_${url}`;
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < this.CACHE_DURATION) {
      return cached.data;
    }

    const res = await fetch(url);
    if (!res.ok) throw new Error(`GitHub License details error: ${res.status}`);
    const data = await res.json();
    this.cache.set(cacheKey, { data, timestamp: Date.now() });
    return data;
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
  }
}

export default LicensesService;


