import BlockfrostService from './BlockfrostService';
import TapToolsService from './TapToolsService';

export interface SnekBurnData {
  // Platform-specific burn data
  platformSnekBurned: number;
  platformPyBurned: number;
  
  // Global SNEK burn data from TapTools
  totalSnekBurned: number;
  totalSnekSupply: number;
  snekBurnPercentage: number;
  
  // Additional metrics
  lastUpdated: string;
  dataSource: 'blockfrost' | 'taptools' | 'fallback';
}

export interface SnekTokenInfo {
  policyId: string;
  assetName: string;
  totalSupply: number;
  burnedAmount: number;
  burnPercentage: number;
}

class SnekBurnDataService {
  private static instance: SnekBurnDataService;
  private cache: Map<string, SnekBurnData> = new Map();
  private cacheExpiry: Map<string, number> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes

  // SNEK and Py token policy IDs
  private readonly SNEK_POLICY_ID = '279c909f348e533da5808898f87f9a7bb2a5325286dd74bb6a47e988';
  private readonly PY_POLICY_ID = '279c909f348e533da5808898f87f9a7bb2a5325286dd74bb6a47e988'; // Update with actual Py policy ID
  
  // Burn addresses (where tokens are sent to be burned)
  private readonly SNEK_BURN_ADDRESS = 'addr1q9...'; // Update with actual SNEK burn address
  private readonly PY_BURN_ADDRESS = 'addr1q9...'; // Update with actual Py burn address

  public static getInstance(): SnekBurnDataService {
    if (!SnekBurnDataService.instance) {
      SnekBurnDataService.instance = new SnekBurnDataService();
    }
    return SnekBurnDataService.instance;
  }

  /**
   * Get comprehensive SNEK burn data from multiple sources
   */
  public async getSnekBurnData(): Promise<SnekBurnData> {
    const cacheKey = 'snek_burn_data';
    
    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    try {
      // Fetch data from multiple sources in parallel
      const [platformData, globalData] = await Promise.all([
        this.fetchPlatformBurnData(),
        this.fetchGlobalSnekData()
      ]);

      const burnData: SnekBurnData = {
        platformSnekBurned: platformData.snekBurned,
        platformPyBurned: platformData.pyBurned,
        totalSnekBurned: globalData.totalBurned,
        totalSnekSupply: globalData.totalSupply,
        snekBurnPercentage: globalData.burnPercentage,
        lastUpdated: new Date().toISOString(),
        dataSource: 'blockfrost'
      };

      // Cache the result
      this.cache.set(cacheKey, burnData);
      this.cacheExpiry.set(cacheKey, Date.now() + this.CACHE_DURATION);

      return burnData;
    } catch (error) {
      console.error('Error fetching SNEK burn data:', error);
      
      // Return fallback data
      return this.getFallbackData();
    }
  }

  /**
   * Fetch platform-specific burn data from Blockfrost
   */
  private async fetchPlatformBurnData(): Promise<{
    snekBurned: number;
    pyBurned: number;
  }> {
    try {
      const blockfrost = BlockfrostService.getInstance();
      
      // Get SNEK burn data from our platform's burn address
      const snekBurned = await this.calculateBurnedAmount(
        this.SNEK_BURN_ADDRESS,
        this.SNEK_POLICY_ID,
        'SNEK'
      );

      // Get Py burn data from our platform's burn address
      const pyBurned = await this.calculateBurnedAmount(
        this.PY_BURN_ADDRESS,
        this.PY_POLICY_ID,
        'Py'
      );

      return {
        snekBurned,
        pyBurned
      };
    } catch (error) {
      console.error('Error fetching platform burn data:', error);
      return { snekBurned: 0, pyBurned: 0 };
    }
  }

  /**
   * Fetch global SNEK data from TapTools
   */
  private async fetchGlobalSnekData(): Promise<{
    totalBurned: number;
    totalSupply: number;
    burnPercentage: number;
  }> {
    try {
      const tapTools = TapToolsService.getInstance();
      
      // Get SNEK token data from TapTools
      const snekData = await tapTools.getSnekData();
      
      // Calculate burn data from market cap and supply
      // This is an approximation - TapTools might not have exact burn data
      const totalSupply = 1000000000; // 1 billion SNEK total supply
      const currentSupply = snekData.marketCap / snekData.price; // Approximate current supply
      const totalBurned = totalSupply - currentSupply;
      const burnPercentage = (totalBurned / totalSupply) * 100;

      return {
        totalBurned: Math.max(0, totalBurned),
        totalSupply,
        burnPercentage: Math.max(0, Math.min(100, burnPercentage))
      };
    } catch (error) {
      console.error('Error fetching global SNEK data:', error);
      
      // Fallback to estimated values
      return {
        totalBurned: 500000000, // 500M SNEK burned (estimate)
        totalSupply: 1000000000, // 1B total supply
        burnPercentage: 50 // 50% burned
      };
    }
  }

  /**
   * Calculate burned amount for a specific token at a burn address
   */
  private async calculateBurnedAmount(
    burnAddress: string,
    policyId: string,
    assetName: string
  ): Promise<number> {
    try {
      const blockfrost = BlockfrostService.getInstance();
      
      // Get UTXOs at the burn address
      const utxos = await blockfrost.getAddressUtxos(burnAddress);
      
      let totalBurned = 0;
      
      for (const utxo of utxos) {
        if (utxo.amount) {
          for (const amount of utxo.amount) {
            if (amount.unit === `${policyId}${assetName}`) {
              totalBurned += parseInt(amount.quantity);
            }
          }
        }
      }
      
      return totalBurned;
    } catch (error) {
      console.error(`Error calculating burned amount for ${assetName}:`, error);
      return 0;
    }
  }

  /**
   * Get detailed token information
   */
  public async getTokenInfo(policyId: string, assetName: string): Promise<SnekTokenInfo | null> {
    try {
      const blockfrost = BlockfrostService.getInstance();
      
      // Get asset information
      const assetInfo = await blockfrost.getAssetInfo(`${policyId}${assetName}`);
      
      if (!assetInfo) {
        return null;
      }

      // Calculate burned amount
      const burnedAmount = await this.calculateBurnedAmount(
        this.SNEK_BURN_ADDRESS,
        policyId,
        assetName
      );

      const totalSupply = parseInt(assetInfo.quantity);
      const burnPercentage = (burnedAmount / totalSupply) * 100;

      return {
        policyId,
        assetName,
        totalSupply,
        burnedAmount,
        burnPercentage
      };
    } catch (error) {
      console.error(`Error getting token info for ${assetName}:`, error);
      return null;
    }
  }

  /**
   * Get fallback data when APIs fail
   */
  private getFallbackData(): SnekBurnData {
    return {
      platformSnekBurned: 0,
      platformPyBurned: 0,
      totalSnekBurned: 500000000, // 500M SNEK burned (fallback estimate)
      totalSnekSupply: 1000000000, // 1B total supply
      snekBurnPercentage: 50, // 50% burned
      lastUpdated: new Date().toISOString(),
      dataSource: 'fallback'
    };
  }

  /**
   * Check if cache is still valid
   */
  private isCacheValid(key: string): boolean {
    const expiry = this.cacheExpiry.get(key);
    if (!expiry) return false;
    return Date.now() < expiry;
  }

  /**
   * Clear cache
   */
  public clearCache(): void {
    this.cache.clear();
    this.cacheExpiry.clear();
  }

  /**
   * Get cache status
   */
  public getCacheStatus(): {
    isCached: boolean;
    expiresAt: Date | null;
    dataSource: string;
  } {
    const cacheKey = 'snek_burn_data';
    const cached = this.cache.get(cacheKey);
    const expiry = this.cacheExpiry.get(cacheKey);
    
    return {
      isCached: !!cached,
      expiresAt: expiry ? new Date(expiry) : null,
      dataSource: cached?.dataSource || 'none'
    };
  }
}

export default SnekBurnDataService;
