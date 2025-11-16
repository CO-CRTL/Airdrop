/**
 * NunetService - Integration with Nunet for pay-as-you-go compute
 * Uses Nunet Open API: https://gitlab.com/nunet/open-api
 * Payment from wallet tokens
 * 
 * Sits on top of:
 * - Decentralized wallet
 * - Decentralized storage layer
 * - Feeds AI models with all data
 * - On-chain execution in all meanings
 */

export interface NunetComputeRequest {
  userId: string;
  computeType: 'lottie' | 'general' | 'ai' | 'onchain-analysis';
  duration: number; // in minutes
  resources: {
    cpu?: number;
    memory?: number;
    storage?: number;
  };
  // AI model configuration
  aiModel?: 'claude' | 'gemini' | 'talos' | 'custom';
  modelKey?: string; // For custom models or Talos
  // Decentralized storage (Filecoin, Arweave, IOTA, Nunet, Iagon)
  storageLayer?: 'filecoin' | 'arweave' | 'iota' | 'nunet' | 'iagon';
  // On-chain data
  onChainData?: {
    walletAddress?: string;
    chain?: 'cardano' | 'ergo' | 'multi-chain';
    dataTypes?: ('transactions' | 'nfts' | 'tokens' | 'analytics')[];
  };
}

export interface NunetComputeResult {
  jobId: string;
  cost: number; // in tokens
  estimatedTime: number; // in seconds
  status: 'queued' | 'running' | 'completed' | 'failed';
  result?: any; // AI analysis result or compute output
  storageUrl?: string; // Decentralized storage URL for results
}

class NunetService {
  private static instance: NunetService;
  private readonly NUNET_API_BASE = 'https://api.nunet.io/v1'; // Placeholder - use actual Nunet API
  private readonly NUNET_DOCS_URL = 'https://gitlab.com/nunet/open-api';

  public static getInstance(): NunetService {
    if (!NunetService.instance) {
      NunetService.instance = new NunetService();
    }
    return NunetService.instance;
  }

  /**
   * Initialize Nunet compute request
   * Pay-as-you-go from wallet tokens
   */
  public async requestCompute(
    userId: string,
    request: NunetComputeRequest
  ): Promise<NunetComputeResult> {
    try {
      // TODO: Integrate with actual Nunet API
      // Payment will be deducted from user's wallet tokens
      
      const response = await fetch(`${this.NUNET_API_BASE}/compute/request`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          userId,
          ...request,
        }),
      });

      if (!response.ok) {
        throw new Error(`Nunet API error: ${response.status}`);
      }

      const result = await response.json();
      return result;
    } catch (error) {
      console.error('Error requesting Nunet compute:', error);
      throw error;
    }
  }

  /**
   * Get compute job status
   */
  public async getJobStatus(jobId: string): Promise<NunetComputeResult> {
    try {
      const response = await fetch(`${this.NUNET_API_BASE}/compute/jobs/${jobId}`);
      
      if (!response.ok) {
        throw new Error(`Nunet API error: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting Nunet job status:', error);
      throw error;
    }
  }

  /**
   * Estimate cost for compute request
   */
  public async estimateCost(request: NunetComputeRequest): Promise<number> {
    try {
      const response = await fetch(`${this.NUNET_API_BASE}/compute/estimate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(request),
      });

      if (!response.ok) {
        throw new Error(`Nunet API error: ${response.status}`);
      }

      const result = await response.json();
      return result.cost;
    } catch (error) {
      console.error('Error estimating Nunet cost:', error);
      throw error;
    }
  }

  /**
   * Request AI analysis on on-chain data
   * Feeds AI models with decentralized storage data
   */
  public async requestAIAnalysis(
    userId: string,
    walletAddress: string,
    chain: 'cardano' | 'ergo' | 'multi-chain',
    aiModel: 'claude' | 'gemini' | 'talos' | 'custom',
    modelKey?: string,
    analysisType?: string
  ): Promise<NunetComputeResult> {
    return this.requestCompute(userId, {
      computeType: 'ai',
      duration: 10, // minutes
      resources: { cpu: 4, memory: 8, storage: 2 },
      aiModel,
      modelKey,
      storageLayer: 'filecoin', // Store results in decentralized storage
      onChainData: {
        walletAddress,
        chain,
        dataTypes: ['transactions', 'nfts', 'tokens', 'analytics'],
      },
    });
  }

  /**
   * Get Nunet balance for user
   */
  public async getBalance(userId: string): Promise<number> {
    try {
      // Check wallet tokens that can be used for Nunet
      // This would integrate with wallet service
      return 0; // Placeholder
    } catch (error) {
      console.error('Error getting Nunet balance:', error);
      return 0;
    }
  }

  /**
   * Execute on-chain operation via Nunet
   */
  public async executeOnChain(
    userId: string,
    operation: {
      chain: 'cardano' | 'ergo';
      type: 'transaction' | 'smart-contract' | 'query';
      data: any;
    }
  ): Promise<NunetComputeResult> {
    return this.requestCompute(userId, {
      computeType: 'onchain-analysis',
      duration: 5,
      resources: { cpu: 2, memory: 4 },
      onChainData: {
        chain: operation.chain,
        dataTypes: ['transactions'],
      },
    });
  }
}

export default NunetService;

