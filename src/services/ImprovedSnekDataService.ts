import BlockfrostService from './BlockfrostService';
import TapToolsService from './TapToolsService';

export interface SnekDataResult {
  success: boolean;
  data?: SnekBurnData;
  error?: string;
  source: 'blockfrost' | 'taptools' | 'fallback' | 'hybrid';
}

export interface SnekBurnData {
  // Platform-specific burn data
  platformSnekBurned: number;
  platformPyBurned: number;
  
  // Global SNEK burn data
  totalSnekBurned: number;
  totalSnekSupply: number;
  snekBurnPercentage: number;
  
  // Additional metrics
  lastUpdated: string;
  dataSource: 'blockfrost' | 'taptools' | 'fallback' | 'hybrid';
  confidence: 'high' | 'medium' | 'low';
}

export interface DataValidationResult {
  isValid: boolean;
  confidence: number;
  discrepancies: string[];
  recommendedSource: 'blockfrost' | 'taptools' | 'hybrid';
}

class ImprovedSnekDataService {
  private static instance: ImprovedSnekDataService;
  private cache: Map<string, SnekDataResult> = new Map();
  private cacheExpiry: Map<string, number> = new Map();
  private readonly CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
  private readonly VALIDATION_THRESHOLD = 0.1; // 10% variance threshold

  // SNEK and Py token policy IDs
  private readonly SNEK_POLICY_ID = '279c909f348e533da5808898f87f9a7bb2a5325286dd74bb6a47e988';
  private readonly PY_POLICY_ID = '279c909f348e533da5808898f87f9a7bb2a5325286dd74bb6a47e988';
  
  // Burn addresses
  private readonly SNEK_BURN_ADDRESS = 'addr1q9...'; // Update with actual addresses
  private readonly PY_BURN_ADDRESS = 'addr1q9...';

  public static getInstance(): ImprovedSnekDataService {
    if (!ImprovedSnekDataService.instance) {
      ImprovedSnekDataService.instance = new ImprovedSnekDataService();
    }
    return ImprovedSnekDataService.instance;
  }

  /**
   * Get SNEK burn data with improved layering and validation
   */
  public async getSnekBurnData(): Promise<SnekDataResult> {
    const cacheKey = 'improved_snek_burn_data';
    
    // Check cache first
    if (this.isCacheValid(cacheKey)) {
      const cached = this.cache.get(cacheKey);
      if (cached) {
        return cached;
      }
    }

    try {
      // Fetch data from both sources
      const [blockfrostResult, tapToolsResult] = await Promise.allSettled([
        this.fetchFromBlockfrost(),
        this.fetchFromTapTools()
      ]);

      // Validate and merge data
      const validationResult = this.validateData(
        blockfrostResult.status === 'fulfilled' ? blockfrostResult.value : null,
        tapToolsResult.status === 'fulfilled' ? tapToolsResult.value : null
      );

      let finalData: SnekBurnData;
      let source: 'blockfrost' | 'taptools' | 'fallback' | 'hybrid';

      if (validationResult.isValid && validationResult.confidence > 0.8) {
        // High confidence - use hybrid approach
        finalData = this.mergeData(
          blockfrostResult.status === 'fulfilled' ? blockfrostResult.value : null,
          tapToolsResult.status === 'fulfilled' ? tapToolsResult.value : null,
          validationResult
        );
        source = 'hybrid';
      } else if (blockfrostResult.status === 'fulfilled') {
        // Use Blockfrost as primary
        finalData = blockfrostResult.value;
        source = 'blockfrost';
      } else if (tapToolsResult.status === 'fulfilled') {
        // Use TapTools as fallback
        finalData = tapToolsResult.value;
        source = 'taptools';
      } else {
        // Use fallback data
        finalData = this.getFallbackData();
        source = 'fallback';
      }

      const result: SnekDataResult = {
        success: true,
        data: finalData,
        source
      };

      // Cache the result
      this.cache.set(cacheKey, result);
      this.cacheExpiry.set(cacheKey, Date.now() + this.CACHE_DURATION);

      return result;
    } catch (error) {
      console.error('Error fetching SNEK burn data:', error);
      
      const result: SnekDataResult = {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
        source: 'fallback'
      };

      return result;
    }
  }

  /**
   * Fetch data from Blockfrost (primary source)
   */
  private async fetchFromBlockfrost(): Promise<SnekBurnData> {
    try {
      const blockfrost = BlockfrostService.getInstance();
      
      // Get platform-specific burn data
      const platformSnekBurned = await this.calculateBurnedAmount(
        this.SNEK_BURN_ADDRESS,
        this.SNEK_POLICY_ID,
        'SNEK'
      );

      const platformPyBurned = await this.calculateBurnedAmount(
        this.PY_BURN_ADDRESS,
        this.PY_POLICY_ID,
        'Py'
      );

      // Get global SNEK data from Blockfrost
      const snekAssetInfo = await blockfrost.getAssetInfo(this.SNEK_POLICY_ID, 'SNEK');
      const totalSnekSupply = snekAssetInfo.totalSupply || 1000000000; // 1 billion default
      
      // Calculate burned amount (simplified)
      const totalSnekBurned = Math.max(0, totalSnekSupply - (snekAssetInfo.currentSupply || totalSnekSupply));
      const snekBurnPercentage = (totalSnekBurned / totalSnekSupply) * 100;

      return {
        platformSnekBurned,
        platformPyBurned,
        totalSnekBurned,
        totalSnekSupply,
        snekBurnPercentage,
        lastUpdated: new Date().toISOString(),
        dataSource: 'blockfrost',
        confidence: 'high'
      };
    } catch (error) {
      console.error('Error fetching from Blockfrost:', error);
      throw error;
    }
  }

  /**
   * Fetch data from TapTools (secondary source)
   */
  private async fetchFromTapTools(): Promise<SnekBurnData> {
    try {
      const tapTools = TapToolsService.getInstance();
      
      // Get SNEK market data from TapTools
      const snekData = await tapTools.getSnekData();
      
      // Calculate burn data from market metrics
      const totalSnekSupply = 1000000000; // 1 billion SNEK total supply
      const currentSupply = snekData.marketCap / snekData.price;
      const totalSnekBurned = Math.max(0, totalSnekSupply - currentSupply);
      const snekBurnPercentage = (totalSnekBurned / totalSnekSupply) * 100;

      return {
        platformSnekBurned: 0, // TapTools doesn't have platform-specific data
        platformPyBurned: 0,
        totalSnekBurned,
        totalSnekSupply,
        snekBurnPercentage,
        lastUpdated: new Date().toISOString(),
        dataSource: 'taptools',
        confidence: 'medium'
      };
    } catch (error) {
      console.error('Error fetching from TapTools:', error);
      throw error;
    }
  }

  /**
   * Validate data from both sources
   */
  private validateData(
    blockfrostData: SnekBurnData | null,
    tapToolsData: SnekBurnData | null
  ): DataValidationResult {
    const discrepancies: string[] = [];
    let confidence = 0;

    if (!blockfrostData && !tapToolsData) {
      return {
        isValid: false,
        confidence: 0,
        discrepancies: ['No data available from either source'],
        recommendedSource: 'fallback'
      };
    }

    if (!blockfrostData || !tapToolsData) {
      return {
        isValid: true,
        confidence: 0.5,
        discrepancies: ['Only one data source available'],
        recommendedSource: blockfrostData ? 'blockfrost' : 'taptools'
      };
    }

    // Compare total burned amounts
    const burnedVariance = Math.abs(blockfrostData.totalSnekBurned - tapToolsData.totalSnekBurned) / 
                          Math.max(blockfrostData.totalSnekBurned, tapToolsData.totalSnekBurned, 1);
    
    if (burnedVariance > this.VALIDATION_THRESHOLD) {
      discrepancies.push(`Total burned variance: ${(burnedVariance * 100).toFixed(2)}%`);
    }

    // Compare burn percentages
    const percentageVariance = Math.abs(blockfrostData.snekBurnPercentage - tapToolsData.snekBurnPercentage);
    
    if (percentageVariance > 1) { // 1% threshold
      discrepancies.push(`Burn percentage variance: ${percentageVariance.toFixed(2)}%`);
    }

    // Calculate confidence based on discrepancies
    confidence = Math.max(0, 1 - (discrepancies.length * 0.2));

    return {
      isValid: discrepancies.length <= 2, // Allow up to 2 minor discrepancies
      confidence,
      discrepancies,
      recommendedSource: confidence > 0.7 ? 'hybrid' : 'blockfrost'
    };
  }

  /**
   * Merge data from both sources based on validation
   */
  private mergeData(
    blockfrostData: SnekBurnData | null,
    tapToolsData: SnekBurnData | null,
    validation: DataValidationResult
  ): SnekBurnData {
    if (!blockfrostData && !tapToolsData) {
      return this.getFallbackData();
    }

    if (!blockfrostData) return tapToolsData!;
    if (!tapToolsData) return blockfrostData;

    // Use Blockfrost for platform-specific data (more accurate)
    // Use TapTools for global market data (more up-to-date)
    return {
      platformSnekBurned: blockfrostData.platformSnekBurned,
      platformPyBurned: blockfrostData.platformPyBurned,
      totalSnekBurned: tapToolsData.totalSnekBurned, // TapTools has better market data
      totalSnekSupply: tapToolsData.totalSnekSupply,
      snekBurnPercentage: tapToolsData.snekBurnPercentage,
      lastUpdated: new Date().toISOString(),
      dataSource: 'hybrid',
      confidence: validation.confidence > 0.8 ? 'high' : 'medium'
    };
  }

  /**
   * Calculate burned amount for a specific asset
   */
  private async calculateBurnedAmount(
    address: string,
    policyId: string,
    assetName: string
  ): Promise<number> {
    try {
      const blockfrost = BlockfrostService.getInstance();
      
      // This would implement the actual burn calculation
      // For now, returning 0 as placeholder
      return 0;
    } catch (error) {
      console.error(`Error calculating burned amount for ${assetName}:`, error);
      return 0;
    }
  }

  /**
   * Get fallback data when all sources fail
   */
  private getFallbackData(): SnekBurnData {
    return {
      platformSnekBurned: 0,
      platformPyBurned: 0,
      totalSnekBurned: 0,
      totalSnekSupply: 1000000000,
      snekBurnPercentage: 0,
      lastUpdated: new Date().toISOString(),
      dataSource: 'fallback',
      confidence: 'low'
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
    cachedKeys: string[];
    cacheSize: number;
    oldestEntry?: number;
  } {
    const cachedKeys = Array.from(this.cache.keys());
    const oldestEntry = Math.min(...Array.from(this.cacheExpiry.values()));
    
    return {
      cachedKeys,
      cacheSize: this.cache.size,
      oldestEntry: oldestEntry === Infinity ? undefined : oldestEntry
    };
  }
}

export default ImprovedSnekDataService;
