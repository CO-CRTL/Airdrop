/**
 * Unified Policy Service
 * 
 * Manages unified policy IDs for migrated tokens
 * All tokens from different chains consolidated under same policy ID structure
 * Metadata preserved, policy IDs differ (as they should)
 */

import * as Crypto from 'expo-crypto';

export interface UnifiedPolicy {
  policyId: string;
  masterKey: string;
  version: string;
  createdAt: string;
  tokens: Array<{
    assetName: string;
    originalChain: string;
    originalPolicyId?: string;
    originalContract?: string;
    metadata: Record<string, any>;
  }>;
}

export interface PolicyMapping {
  originalChain: string;
  originalAsset: string;
  cardanoPolicyId: string;
  cardanoAssetName: string;
}

export default class UnifiedPolicyService {
  private static instance: UnifiedPolicyService;
  private readonly MASTER_KEY = 'MIGRATION_UNIFIED_POLICY_MASTER';
  private readonly VERSION = '1.0';

  private unifiedPolicyId: string | null = null;
  private policyMappings: Map<string, PolicyMapping> = new Map();

  private constructor() {}

  public static getInstance(): UnifiedPolicyService {
    if (!UnifiedPolicyService.instance) {
      UnifiedPolicyService.instance = new UnifiedPolicyService();
    }
    return UnifiedPolicyService.instance;
  }

  /**
   * Get unified migration policy ID
   * All migrated tokens use this as base, asset names distinguish them
   */
  async getUnifiedPolicyId(): Promise<string> {
    if (this.unifiedPolicyId) {
      return this.unifiedPolicyId;
    }

    // Generate deterministic policy ID
    const seed = `${this.MASTER_KEY}_${this.VERSION}`;
    const hash = await Crypto.digestStringAsync(
      Crypto.CryptoDigestAlgorithm.SHA256,
      seed
    );

    // Cardano policy ID is 56 hex characters
    this.unifiedPolicyId = hash.substring(0, 56);
    return this.unifiedPolicyId;
  }

  /**
   * Create policy mapping for migrated token
   */
  createPolicyMapping(
    originalChain: string,
    originalAsset: string,
    originalPolicyId?: string,
    originalContract?: string
  ): PolicyMapping {
    const key = `${originalChain}_${originalAsset}`;
    
    if (this.policyMappings.has(key)) {
      return this.policyMappings.get(key)!;
    }

    const mapping: PolicyMapping = {
      originalChain,
      originalAsset,
      cardanoPolicyId: this.unifiedPolicyId || '', // Will be set when policy ID is generated
      cardanoAssetName: originalAsset, // Same name on Cardano
    };

    this.policyMappings.set(key, mapping);
    return mapping;
  }

  /**
   * Get policy mapping for original asset
   */
  getPolicyMapping(originalChain: string, originalAsset: string): PolicyMapping | null {
    const key = `${originalChain}_${originalAsset}`;
    return this.policyMappings.get(key) || null;
  }

  /**
   * Generate asset name for Cardano (preserves original name)
   */
  generateCardanoAssetName(originalAsset: string): string {
    // Keep same name - policy ID distinguishes it
    return originalAsset;
  }

  /**
   * Build unified policy structure
   */
  async buildUnifiedPolicy(): Promise<UnifiedPolicy> {
    const policyId = await this.getUnifiedPolicyId();

    return {
      policyId,
      masterKey: this.MASTER_KEY,
      version: this.VERSION,
      createdAt: new Date().toISOString(),
      tokens: Array.from(this.policyMappings.values()).map(mapping => ({
        assetName: mapping.cardanoAssetName,
        originalChain: mapping.originalChain,
        originalContract: undefined, // Will be set per token
        metadata: {}
      }))
    };
  }

  /**
   * Get all policy mappings
   */
  getAllPolicyMappings(): PolicyMapping[] {
    return Array.from(this.policyMappings.values());
  }
}

