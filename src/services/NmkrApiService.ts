/**
 * NMKR API Service - Direct Cardano badge minting via NMKR APIs
 * Supports on-chain minting with platform-specific policy IDs
 * Generates fees for Cardano treasury and locks ADA
 */

export interface NmkrMintParams {
  projectId?: string;
  title: string;
  description?: string;
  imageUrl?: string;
  policyId?: string; // Platform-specific policy ID
  recipientAddress: string;
  quantity?: number;
  metadata?: Record<string, any>;
}

export interface NmkrMintResult {
  success: boolean;
  transactionHash?: string;
  assetId?: string;
  policyId?: string;
  assetName?: string;
  error?: string;
}

export default class NmkrApiService {
  private static instance: NmkrApiService;
  
  // NMKR API endpoints
  private readonly API_BASE = 'https://api.nmkr.io/v2';
  private readonly API_KEY?: string; // Set via environment variable
  
  private constructor() {
    // API key would come from environment/config
    // this.API_KEY = process.env.NMKR_API_KEY || Constants.expoConfig?.extra?.NMKR_API_KEY;
  }
  
  public static getInstance(): NmkrApiService {
    if (!NmkrApiService.instance) {
      NmkrApiService.instance = new NmkrApiService();
    }
    return NmkrApiService.instance;
  }
  
  /**
   * Mint badge NFT via NMKR API
   */
  public async mintBadge(params: NmkrMintParams): Promise<NmkrMintResult> {
    try {
      // Build CIP-68 compatible metadata
      const metadata = {
        [params.policyId || '']: {
          [params.title]: {
            name: params.title,
            description: params.description || '',
            image: params.imageUrl || '',
            ...params.metadata
          }
        }
      };
      
      // NMKR API call for minting
      const response = await fetch(`${this.API_BASE}/mint`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.API_KEY && { 'Authorization': `Bearer ${this.API_KEY}` })
        },
        body: JSON.stringify({
          projectId: params.projectId,
          policyId: params.policyId,
          recipientAddress: params.recipientAddress,
          quantity: params.quantity || 1,
          metadata,
          imageUrl: params.imageUrl
        })
      });
      
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.message || `NMKR API error: ${response.statusText}`);
      }
      
      const result = await response.json();
      
      return {
        success: true,
        transactionHash: result.txHash || result.transactionHash,
        assetId: result.assetId,
        policyId: result.policyId || params.policyId,
        assetName: result.assetName
      };
    } catch (error) {
      console.error('NMKR minting error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }
  
  /**
   * Get project info (for policy ID lookup)
   */
  public async getProjectInfo(projectId: string): Promise<{ policyId?: string; [key: string]: any } | null> {
    try {
      const response = await fetch(`${this.API_BASE}/projects/${projectId}`, {
        headers: {
          ...(this.API_KEY && { 'Authorization': `Bearer ${this.API_KEY}` })
        }
      });
      
      if (!response.ok) return null;
      return await response.json();
    } catch (error) {
      console.error('Error fetching NMKR project:', error);
      return null;
    }
  }
}

