import { getCurrentUser } from 'aws-amplify/auth';

export interface CardanoNativeAsset {
  unit: string;
  quantity: string;
  name?: string;
  image?: string;
  description?: string;
  policy_id: string;
  asset_name: string;
  fingerprint: string;
  metadata?: {
    name?: string;
    description?: string;
    image?: string;
    decimals?: number;
    ticker?: string;
  };
}

export interface BlockfrostResponse {
  data: CardanoNativeAsset[];
  error?: string;
}

class BlockfrostService {
  private static instance: BlockfrostService;
  private apiKey: string;
  private baseUrl: string;

  private constructor() {
    // Read from multiple env injection points (Amplify web runtime, window globals)
    const env: any = (typeof process !== 'undefined' ? (process as any).env : undefined) || (globalThis as any)?.ENV || {};
    const globalApiKey = (globalThis as any)?.BLOCKFROST_API_KEY;
    const globalUrl = (globalThis as any)?.BLOCKFROST_URL;
    const isProd = (env.NODE_ENV || 'development') === 'production';
    const defaultUrl = isProd ? 'https://cardano-mainnet.blockfrost.io/api/v0' : 'https://cardano-testnet.blockfrost.io/api/v0';
    this.baseUrl = env.BLOCKFROST_URL || globalUrl || defaultUrl;
    this.apiKey = env.BLOCKFROST_API_KEY || globalApiKey || '';
  }

  // Epoch helpers
  async getLatestEpoch(): Promise<{ epoch: number; start_time: number; end_time: number } | null> {
    try {
      const data = await this.makeRequest(`/epochs/latest`);
      // Blockfrost returns seconds since epoch
      return {
        epoch: data.epoch,
        start_time: data.start_time,
        end_time: data.end_time,
      };
    } catch (error) {
      console.error('Failed to fetch latest epoch:', error);
      return null;
    }
  }

  async getEpochByNumber(epochNumber: number): Promise<{ epoch: number; start_time: number; end_time: number } | null> {
    try {
      const data = await this.makeRequest(`/epochs/${epochNumber}`);
      return {
        epoch: data.epoch,
        start_time: data.start_time,
        end_time: data.end_time,
      };
    } catch (error) {
      console.error(`Failed to fetch epoch ${epochNumber}:`, error);
      return null;
    }
  }

  public static getInstance(): BlockfrostService {
    if (!BlockfrostService.instance) {
      BlockfrostService.instance = new BlockfrostService();
    }
    return BlockfrostService.instance;
  }

  private async makeRequest(endpoint: string): Promise<any> {
    try {
      if (!this.apiKey) {
        throw new Error('Blockfrost API key missing');
      }
      const response = await fetch(`${this.baseUrl}${endpoint}`, {
        headers: {
          'project_id': this.apiKey,
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`Blockfrost API error: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Blockfrost API request failed:', error);
      throw error;
    }
  }

  async getAddressAssets(address: string): Promise<CardanoNativeAsset[]> {
    try {
      const assets = await this.makeRequest(`/addresses/${address}/utxos/assets`);
      return assets;
    } catch (error) {
      console.error('Failed to fetch address assets:', error);
      return [];
    }
  }

  async getAssetDetails(unit: string): Promise<CardanoNativeAsset | null> {
    try {
      const asset = await this.makeRequest(`/assets/${unit}`);
      return asset;
    } catch (error) {
      console.error('Failed to fetch asset details:', error);
      return null;
    }
  }

  async getAssetMetadata(unit: string): Promise<any> {
    try {
      const metadata = await this.makeRequest(`/assets/${unit}/metadata`);
      return metadata;
    } catch (error) {
      console.error('Failed to fetch asset metadata:', error);
      return null;
    }
  }

  async getTopDispensedTokens(limit: number = 10): Promise<CardanoNativeAsset[]> {
    try {
      // For now, return popular Cardano native assets
      // In a real implementation, this would query your database for most dispensed tokens
      const popularTokens: CardanoNativeAsset[] = [
        {
          unit: 'lovelace',
          quantity: '1000000000',
          name: 'ADA',
          policy_id: '',
          asset_name: '',
          fingerprint: 'asset1c6t4e5tk3pmgdv8h6tnt0vlt9spwhefs7e8qhq',
          metadata: {
            name: 'Cardano',
            description: 'Cardano ADA',
            ticker: 'ADA',
            decimals: 6
          }
        }
      ];
      
      // Try to fetch some real popular Cardano tokens by policy ID
      // These are well-known Cardano native assets
      const popularPolicyIds = [
        'b8d2b43c4c087a0946dcf69155f462bddaa8b0b2a2e62b7e4d60aab7c8dfd404', // MinSwap
        'a0028f350aaabe0545fdcb56b039bfb08e4bb4d8b4f8a8d7c5a5c5e5e5e5e5e5e', // Example policy
      ];
      
      for (const policyId of popularPolicyIds.slice(0, limit - 1)) {
        try {
          const assets = await this.makeRequest(`/assets/policy/${policyId}`);
          if (assets && assets.length > 0) {
            const asset = assets[0];
            const metadata = await this.getAssetMetadata(asset.unit);
            popularTokens.push({
              ...asset,
              metadata: metadata || asset.metadata
            });
          }
        } catch (error) {
          console.warn(`Failed to fetch assets for policy ${policyId}:`, error);
        }
      }
      
      return popularTokens.slice(0, limit);
    } catch (error) {
      console.error('Failed to fetch top dispensed tokens:', error);
      return [];
    }
  }

  async getUserNativeAssets(userAddress: string): Promise<CardanoNativeAsset[]> {
    try {
      const assets = await this.getAddressAssets(userAddress);
      
      // Filter out ADA (lovelace) and get only native assets
      const nativeAssets = assets.filter(asset => asset.unit !== 'lovelace');
      
      // Fetch metadata for each asset
      const assetsWithMetadata = await Promise.all(
        nativeAssets.map(async (asset) => {
          const metadata = await this.getAssetMetadata(asset.unit);
          return {
            ...asset,
            metadata: metadata || asset.metadata
          };
        })
      );
      
      return assetsWithMetadata;
    } catch (error) {
      console.error('Failed to fetch user native assets:', error);
      return [];
    }
  }

  formatAssetAmount(quantity: string, decimals: number = 0): string {
    const amount = parseFloat(quantity);
    const divisor = Math.pow(10, decimals);
    const formattedAmount = (amount / divisor).toFixed(decimals);
    
    // Remove trailing zeros
    return parseFloat(formattedAmount).toString();
  }

  getAssetDisplayName(asset: CardanoNativeAsset): string {
    return asset.metadata?.name || asset.name || asset.asset_name || 'Unknown Token';
  }

  getAssetTicker(asset: CardanoNativeAsset): string {
    return asset.metadata?.ticker || asset.asset_name || 'UNKNOWN';
  }

  getAssetImage(asset: CardanoNativeAsset): string | null {
    return asset.metadata?.image || null;
  }
}

export default BlockfrostService;
