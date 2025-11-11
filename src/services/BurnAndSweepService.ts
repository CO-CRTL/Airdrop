/**
 * Burn and Sweep Service
 * 
 * Links to old chains metadata (conditional on ERG/ADA)
 * Proof is carried across chains as new use cases and models arise
 * Handles NFT images from other chains
 * Always supports Cardano and Ergo with flexibility for more chains
 */

export interface BurnAndSweepMetadata {
  oldChainMetadata: string;
  linkToOldChain: string;
  // When time might or might not come depending on ERG and ADA
  conditionalLink: boolean;
  ergCondition?: number; // ERG threshold
  adaCondition?: number; // ADA threshold
  // NFT images from other chains
  nftImages: {
    sourceChain: string;
    imageUrl: string;
    imageHash: string;
    metadata: {
      name?: string;
      description?: string;
      attributes?: any[];
      [key: string]: any;
    };
  }[];
  // Proof carried across chains
  crossChainProof: {
    sourceChain: string;
    targetChain: string;
    proofHash: string;
    transactionHash: string;
    timestamp: string;
  };
}

export interface BurnAndSweepResult {
  success: boolean;
  metadata?: BurnAndSweepMetadata;
  transactionHash?: string;
  error?: string;
}

// Always support Cardano and Ergo
type SupportedChain = 'cardano' | 'ergo' | 'bitcoin' | 'ethereum' | 'polygon' | 'solana' | string; // Flexible for more chains

export default class BurnAndSweepService {
  private static instance: BurnAndSweepService;
  private metadata: Map<string, BurnAndSweepMetadata> = new Map();

  // Always support Cardano and Ergo
  private readonly ALWAYS_SUPPORTED_CHAINS: SupportedChain[] = ['cardano', 'ergo'];
  
  // Flexible chains (can be added dynamically)
  private supportedChains: Set<SupportedChain> = new Set(['cardano', 'ergo', 'bitcoin']);

  private constructor() {}

  public static getInstance(): BurnAndSweepService {
    if (!BurnAndSweepService.instance) {
      BurnAndSweepService.instance = new BurnAndSweepService();
    }
    return BurnAndSweepService.instance;
  }

  /**
   * Add new chain (flexibility for more chains)
   * Cardano and Ergo are always supported
   */
  addChain(chain: SupportedChain): void {
    // Cardano and Ergo are always supported, no need to add
    if (this.ALWAYS_SUPPORTED_CHAINS.includes(chain)) {
      return;
    }
    
    this.supportedChains.add(chain);
  }

  /**
   * Check if chain is supported
   */
  isChainSupported(chain: SupportedChain): boolean {
    // Cardano and Ergo are always supported
    if (this.ALWAYS_SUPPORTED_CHAINS.includes(chain)) {
      return true;
    }
    
    return this.supportedChains.has(chain);
  }

  /**
   * Get all supported chains
   */
  getSupportedChains(): SupportedChain[] {
    return Array.from(this.supportedChains);
  }

  /**
   * Create burn and sweep metadata
   * Links to old chains metadata (conditional on ERG/ADA)
   * Proof is carried across chains
   */
  async createBurnAndSweep(params: {
    sourceChain: SupportedChain;
    targetChain: SupportedChain;
    oldChainMetadata: string;
    linkToOldChain: string;
    conditionalLink: boolean;
    ergCondition?: number;
    adaCondition?: number;
    nftImages?: Array<{
      sourceChain: string;
      imageUrl: string;
      metadata?: any;
    }>;
  }): Promise<BurnAndSweepResult> {
    try {
      // Verify chains are supported
      if (!this.isChainSupported(params.sourceChain)) {
        return {
          success: false,
          error: `Source chain ${params.sourceChain} is not supported`,
        };
      }

      if (!this.isChainSupported(params.targetChain)) {
        return {
          success: false,
          error: `Target chain ${params.targetChain} is not supported`,
        };
      }

      // Process NFT images from other chains
      const processedImages = await this.processNFTImages(params.nftImages || []);

      // Create cross-chain proof
      const proofHash = await this.createCrossChainProof({
        sourceChain: params.sourceChain,
        targetChain: params.targetChain,
        metadata: params.oldChainMetadata,
        images: processedImages,
      });

      // Execute burn and sweep transaction
      const txHash = await this.executeBurnAndSweepTransaction({
        sourceChain: params.sourceChain,
        targetChain: params.targetChain,
        proofHash,
      });

      // Create metadata
      const metadata: BurnAndSweepMetadata = {
        oldChainMetadata: params.oldChainMetadata,
        linkToOldChain: params.linkToOldChain,
        conditionalLink: params.conditionalLink,
        ergCondition: params.ergCondition,
        adaCondition: params.adaCondition,
        nftImages: processedImages,
        crossChainProof: {
          sourceChain: params.sourceChain,
          targetChain: params.targetChain,
          proofHash,
          transactionHash: txHash,
          timestamp: new Date().toISOString(),
        },
      };

      this.metadata.set(txHash, metadata);

      return {
        success: true,
        metadata,
        transactionHash: txHash,
      };
    } catch (error) {
      console.error('Error creating burn and sweep:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }

  /**
   * Process NFT images from other chains
   * Ensures images are carried across chains
   */
  private async processNFTImages(images: Array<{
    sourceChain: string;
    imageUrl: string;
    metadata?: any;
  }>): Promise<BurnAndSweepMetadata['nftImages']> {
    const processed: BurnAndSweepMetadata['nftImages'] = [];

    for (const image of images) {
      // Hash image for verification
      const imageHash = await this.hashImage(image.imageUrl);

      // Verify image is accessible
      const isAccessible = await this.verifyImageAccessibility(image.imageUrl);

      if (isAccessible) {
        processed.push({
          sourceChain: image.sourceChain,
          imageUrl: image.imageUrl,
          imageHash,
          metadata: image.metadata || {},
        });
      }
    }

    return processed;
  }

  /**
   * Hash image for verification
   */
  private async hashImage(imageUrl: string): Promise<string> {
    // Implementation: Hash image for verification
    // In production, this would fetch and hash the image
    
    return `hash_${imageUrl.length}_${Date.now()}`;
  }

  /**
   * Verify image is accessible
   */
  private async verifyImageAccessibility(imageUrl: string): Promise<boolean> {
    try {
      // Implementation: Verify image is accessible
      // In production, this would check if image URL is valid and accessible
      
      return true; // Simplified
    } catch (error) {
      console.error('Error verifying image accessibility:', error);
      return false;
    }
  }

  /**
   * Create cross-chain proof
   * Proof is carried across chains as new use cases and models arise
   */
  private async createCrossChainProof(params: {
    sourceChain: string;
    targetChain: string;
    metadata: string;
    images: BurnAndSweepMetadata['nftImages'];
  }): Promise<string> {
    // Implementation: Create cross-chain proof
    // In production, this would:
    // 1. Create proof hash from metadata and images
    // 2. Store proof on both chains
    // 3. Return proof hash
    
    const proofData = JSON.stringify({
      sourceChain: params.sourceChain,
      targetChain: params.targetChain,
      metadata: params.metadata,
      images: params.images.map(img => ({ chain: img.sourceChain, hash: img.imageHash })),
    });

    return `proof_${proofData.length}_${Date.now()}`;
  }

  /**
   * Execute burn and sweep transaction
   */
  private async executeBurnAndSweepTransaction(params: {
    sourceChain: string;
    targetChain: string;
    proofHash: string;
  }): Promise<string> {
    // Implementation: Execute burn and sweep transaction
    // In production, this would:
    // 1. Burn on source chain
    // 2. Sweep to target chain
    // 3. Link metadata
    // 4. Return transaction hash
    
    return `burnsweep_${params.sourceChain}_${params.targetChain}_${Date.now()}`;
  }

  /**
   * Check burn and sweep conditions
   * When time might or might not come depending on ERG and ADA
   */
  async checkConditions(metadataId: string, currentErg: number, currentAda: number): Promise<{
    shouldLink: boolean;
    reason: string;
  } {
    const metadata = this.metadata.get(metadataId);
    if (!metadata || !metadata.conditionalLink) {
      return {
        shouldLink: false,
        reason: 'No conditional link configured',
      };
    }

    const { ergCondition, adaCondition } = metadata;

    // When time might or might not come depending on ERG and ADA
    if (ergCondition && currentErg < ergCondition) {
      return {
        shouldLink: false,
        reason: `ERG condition not met: ${currentErg} < ${ergCondition}`,
      };
    }

    if (adaCondition && currentAda < adaCondition) {
      return {
        shouldLink: false,
        reason: `ADA condition not met: ${currentAda} < ${adaCondition}`,
      };
    }

    return {
      shouldLink: true,
      reason: 'All conditions met',
    };
  }

  /**
   * Get metadata by transaction hash
   */
  getMetadata(txHash: string): BurnAndSweepMetadata | undefined {
    return this.metadata.get(txHash);
  }

  /**
   * Get all metadata
   */
  getAllMetadata(): BurnAndSweepMetadata[] {
    return Array.from(this.metadata.values());
  }
}


