import * as Crypto from 'expo-crypto';
import SecureSeedService from './SecureSeedService';
import ADAHandleService from './ADAHandleService';
import PlutsTxBuilder from './PlutsTxBuilder';
import BlockfrostService from './BlockfrostService';
import BurnAddressService from './BurnAddressService';
import UnifiedPolicyService from './UnifiedPolicyService';
import AssetDiscoveryService from './AssetDiscoveryService';
import ChainSelectionService from './ChainSelectionService';

/**
 * Cross-Chain Migration Service
 * 
 * Locks legacy wallets on source chains and mints equivalent tokens on Cardano
 * All assets unified under $adahandle / Addresses
 * Clean seeds only - no wallet support except Brave (browser) and Hardware wallets
 */

export interface LockedWallet {
  sourceChain: 'ethereum' | 'bitcoin' | 'solana' | 'polygon' | 'bsc' | 'avalanche' | 'arbitrum' | 'optimism';
  sourceAddress: string;
  lockedAddress: string; // Burn/dead address where keys are thrown away
  lockTxHash: string; // Proof of lock on source chain
  lockedAt: string;
  assetsLocked: Array<{
    contractAddress?: string; // ERC-20, SPL, etc.
    tokenId?: string;
    amount: string;
    metadata: {
      name: string;
      symbol: string;
      decimals: number;
      image?: string;
      description?: string;
      [key: string]: any; // All original metadata
    };
  }>;
}

export interface CardanoMigration {
  policyId: string; // Unified policy ID for all migrated tokens
  migratedTokens: Array<{
    assetName: string; // Same name as original (e.g., "USDC", "WBTC")
    originalChain: string;
    originalContract?: string;
    amount: string;
    metadata: {
      name: string;
      symbol: string;
      decimals: number;
      image?: string;
      description: string;
      migratedFrom: string; // Original chain
      migrationProof: string; // Lock tx hash
      lockedAt: string;
    };
  }>;
  mintTxHash: string;
  adaHandle: string; // $adahandle for unified address
  cardanoAddress: string; // Resolved from $adahandle
  migrationProof: {
    lockTransactions: string[]; // Source chain lock txs
    mintTransaction: string; // Cardano mint tx
    archiveOutput: string; // EUTXO archive output
  };
}

export interface FeeCalculation {
  sourceChainFees: Array<{
    chain: string;
    feeAsset: string;
    feeAmount: string;
    swapRequired: boolean;
  }>;
  cardanoMintFee: string; // ADA
  totalFeesADA: string;
  assetsToSwap: Array<{
    asset: string;
    chain: string;
    amount: string;
    swapFor: 'ADA' | 'ERG';
  }>;
}

export interface MigrationResult {
  success: boolean;
  migration?: CardanoMigration;
  lockedWallets?: LockedWallet[];
  error?: string;
}

export default class CrossChainMigrationService {
  private static instance: CrossChainMigrationService;
  private secureSeed: SecureSeedService;
  private adaHandle: ADAHandleService;
  private txBuilder: PlutsTxBuilder;
  private blockfrost: BlockfrostService;
  private burnAddress: BurnAddressService;
  private unifiedPolicy: UnifiedPolicyService;
  private assetDiscovery: AssetDiscoveryService;
  private chainSelection: ChainSelectionService;

  private constructor() {
    this.secureSeed = SecureSeedService.getInstance();
    this.adaHandle = ADAHandleService.getInstance();
    this.txBuilder = PlutsTxBuilder.getInstance();
    this.blockfrost = BlockfrostService.getInstance();
    this.burnAddress = BurnAddressService.getInstance();
    this.unifiedPolicy = UnifiedPolicyService.getInstance();
    this.assetDiscovery = AssetDiscoveryService.getInstance();
    this.chainSelection = ChainSelectionService.getInstance();
  }

  public static getInstance(): CrossChainMigrationService {
    if (!CrossChainMigrationService.instance) {
      CrossChainMigrationService.instance = new CrossChainMigrationService();
    }
    return CrossChainMigrationService.instance;
  }

  /**
   * Migrate assets from all chains to Cardano or Ergo
   * Locks source wallets and mints on optimal chain (ADA/ERG) based on on-chain metrics
   * ADA = Mainframe, ERG = Backup generator (more efficient, scales over time)
   */
  async migrateToCardano(
    mnemonic: string,
    adaHandle: string,
    oauthToken: string,
    pin: string,
    authOptions: {
      twoFactor?: string;
      passkey?: PublicKeyCredential;
    }
  ): Promise<MigrationResult> {
    try {
      // 1. Select optimal chain (ADA or ERG) based on on-chain metrics
      const chainSelection = await this.chainSelection.selectChain();
      const targetChain = chainSelection.primaryChain;
      
      console.log(`Selected ${targetChain.toUpperCase()} as primary chain: ${chainSelection.reason}`);

      // 2. Discover assets across all chains
      const discoveryResult = await this.assetDiscovery.discoverAllAssets(mnemonic);
      const assets = discoveryResult.chains.reduce((acc, chain) => {
        acc[chain.chain] = chain.assets;
        return acc;
      }, {} as Record<string, any[]>);
      
      // 3. Resolve $adahandle to Cardano address (or derive Ergo address if ERG selected)
      let targetAddress: string;
      if (targetChain === 'ada') {
        const cardanoAddress = await this.resolveADAHandle(adaHandle);
        if (!cardanoAddress) {
          return {
            success: false,
            error: `Invalid $adahandle: ${adaHandle}`
          };
        }
        targetAddress = cardanoAddress;
      } else {
        // For ERG, derive address from mnemonic
        targetAddress = await this.deriveErgoAddress(mnemonic);
      }

      // 4. Calculate fees
      const feeCalculation = await this.calculateMigrationFees(assets, targetChain);

      // 5. Lock wallets on source chains
      const lockedWallets = await this.lockSourceChains(assets, mnemonic);

      // 6. Swap assets for fees (if needed)
      if (feeCalculation.assetsToSwap.length > 0) {
        await this.swapForFees(feeCalculation.assetsToSwap, mnemonic);
      }

      // 7. Get unified policy ID
      const policyId = await this.unifiedPolicy.getUnifiedPolicyId();

      // 8. Mint on target chain (ADA or ERG) with unified policy ID
      const migration = await this.mintOnChain(
        lockedWallets,
        targetAddress,
        targetChain,
        adaHandle,
        policyId,
        oauthToken,
        pin,
        authOptions
      );

      // 9. Create on-chain archive output
      const archiveOutput = await this.createArchiveOutput(migration, lockedWallets, targetChain);

      return {
        success: true,
        migration: {
          ...migration,
          migrationProof: {
            ...migration.migrationProof,
            archiveOutput
          }
        },
        lockedWallets
      };
    } catch (error) {
      console.error('Migration error:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Migration failed'
      };
    }
  }


  /**
   * Resolve $adahandle to Cardano address
   */
  private async resolveADAHandle(handle: string): Promise<string | null> {
    try {
      // Remove $ prefix if present
      const cleanHandle = handle.startsWith('$') ? handle.slice(1) : handle;
      return await this.adaHandle.getAddressFromHandle(cleanHandle);
    } catch (error) {
      console.error('Error resolving ADA handle:', error);
      return null;
    }
  }

  /**
   * Derive Ergo address from mnemonic
   */
  private async deriveErgoAddress(mnemonic: string): Promise<string> {
    // Derive Ergo address from mnemonic
    // Placeholder - implement with actual Ergo derivation
    return `derived_ergo_address`;
  }

  /**
   * Calculate migration fees
   */
  private async calculateMigrationFees(assets: Record<string, any[]>, targetChain: 'ada' | 'erg' = 'ada'): Promise<FeeCalculation> {
    // Calculate fees for each chain
    const sourceChainFees = [];
    const assetsToSwap = [];
    let totalFeesADA = 0;

    // Estimate fees per chain
    for (const [chain, chainAssets] of Object.entries(assets)) {
      if (chain === 'cardano' || chainAssets.length === 0) continue;

      const feeEstimate = this.estimateChainFee(chain, chainAssets.length);
      sourceChainFees.push({
        chain,
        feeAsset: this.getNativeCurrency(chain),
        feeAmount: feeEstimate.toString(),
        swapRequired: false
      });

      // Add to total (convert to ADA equivalent)
      totalFeesADA += await this.convertToADA(feeEstimate, chain);
    }

    // Target chain minting fee
    const mintFee = targetChain === 'ada' ? '2.0' : '0.01'; // ~2 ADA or ~0.01 ERG
    const mintFeeUSD = targetChain === 'ada' 
      ? await this.convertToADA(parseFloat(mintFee), 'cardano') 
      : await this.convertToADA(parseFloat(mintFee), 'ergo');
    totalFeesADA += mintFeeUSD;

    // Determine assets to swap if user doesn't have enough native currency
    for (const [chain, chainAssets] of Object.entries(assets)) {
      const nativeCurrency = this.getNativeCurrency(chain);
      const hasNative = chainAssets.find(a => a.symbol === nativeCurrency);
      
      if (!hasNative || parseFloat(hasNative.amount) < parseFloat(sourceChainFees.find(f => f.chain === chain)?.feeAmount || '0')) {
        // Need to swap some assets for fees
        const swapAmount = sourceChainFees.find(f => f.chain === chain)?.feeAmount || '0';
        assetsToSwap.push({
          asset: nativeCurrency,
          chain,
          amount: swapAmount,
          swapFor: 'ADA' as const
        });
      }
    }

    return {
      sourceChainFees,
      cardanoMintFee: mintFee,
      totalFeesADA: totalFeesADA.toFixed(6),
      assetsToSwap
    };
  }

  /**
   * Lock wallets on source chains (send to burn addresses)
   * 
   * NOTE: Privy wallets are INCLUDED in migration (not excluded)
   * Privy wallets on EVM chains (Ethereum, Polygon, Base, etc.) are migrated like seed-based wallets
   */
  private async lockSourceChains(
    assets: Record<string, any[]>,
    mnemonic: string
  ): Promise<LockedWallet[]> {
    const lockedWallets: LockedWallet[] = [];

    for (const [chain, chainAssets] of Object.entries(assets)) {
      if (chain === 'cardano' || chainAssets.length === 0) continue;

      const burnAddr = this.burnAddress.getBurnAddress(chain);
      if (!burnAddr) continue;
      const burnAddress = burnAddr.address;

      // Derive source address from mnemonic OR Privy address
      // Privy wallets are included in migration
      const sourceAddress = await this.deriveChainAddress(mnemonic, chain);

      // Build and submit lock transaction
      const lockTxHash = await this.submitLockTransaction(chain, sourceAddress, burnAddress, chainAssets);

      lockedWallets.push({
        sourceChain: chain as any,
        sourceAddress,
        lockedAddress: burnAddress,
        lockTxHash,
        lockedAt: new Date().toISOString(),
        assetsLocked: chainAssets.map(asset => ({
          contractAddress: asset.contractAddress,
          tokenId: asset.tokenId,
          amount: asset.amount,
          metadata: asset.metadata
        }))
      });
    }

    return lockedWallets;
  }

  /**
   * Swap assets for fees
   */
  private async swapForFees(
    assetsToSwap: FeeCalculation['assetsToSwap'],
    mnemonic: string
  ): Promise<string[]> {
    // This would use DEX aggregators to swap assets
    // For now, return placeholder
    const swapTxHashes: string[] = [];
    
    for (const swap of assetsToSwap) {
      // Swap logic would go here
      // Use DEX aggregator (DexHunter, etc.)
      const txHash = await this.executeSwap(swap.chain, swap.asset, swap.amount, swap.swapFor);
      swapTxHashes.push(txHash);
    }

    return swapTxHashes;
  }

  /**
   * Mint tokens on target chain (ADA or ERG) with unified policy ID
   */
  private async mintOnChain(
    lockedWallets: LockedWallet[],
    targetAddress: string,
    targetChain: 'ada' | 'erg',
    adaHandle: string,
    policyId: string,
    oauthToken: string,
    pin: string,
    authOptions: {
      twoFactor?: string;
      passkey?: PublicKeyCredential;
    }
  ): Promise<CardanoMigration> {
    // Collect all assets to mint
    const migratedTokens = [];
    
    for (const locked of lockedWallets) {
      for (const asset of locked.assetsLocked) {
        migratedTokens.push({
          assetName: asset.metadata.symbol,
          originalChain: locked.sourceChain,
          originalContract: asset.contractAddress,
          amount: asset.amount,
          metadata: {
            name: asset.metadata.name,
            symbol: asset.metadata.symbol,
            decimals: asset.metadata.decimals,
            image: asset.metadata.image,
            description: `${asset.metadata.name} migrated from ${locked.sourceChain}. Locked on source chain: ${locked.lockTxHash}`,
            migratedFrom: locked.sourceChain,
            migrationProof: locked.lockTxHash,
            lockedAt: locked.lockedAt
          }
        });
      }
    }

    // Build minting transaction for target chain
    const mintTx = await this.buildMintingTransaction(
      policyId,
      migratedTokens,
      targetAddress,
      targetChain
    );

    // Sign transaction using SecureSeedService
    const signedTx = await this.secureSeed.signTransactionWithEncryptedSeed(
      mintTx,
      oauthToken,
      {
        pin,
        twoFactor: authOptions.twoFactor,
        passkeyCredential: authOptions.passkey
      }
    );

    // Submit to target chain
    const mintTxHash = targetChain === 'ada'
      ? await this.submitCardanoTransaction(signedTx)
      : await this.submitErgoTransaction(signedTx);

    return {
      policyId,
      migratedTokens,
      mintTxHash,
      adaHandle,
      cardanoAddress: targetAddress,
      migrationProof: {
        lockTransactions: lockedWallets.map(w => w.lockTxHash),
        mintTransaction: mintTxHash,
        archiveOutput: '' // Will be set after archive creation
      }
    };
  }

  /**
   * Create on-chain archive output (EUTXO proof)
   */
  private async createArchiveOutput(
    migration: CardanoMigration,
    lockedWallets: LockedWallet[],
    targetChain: 'ada' | 'erg' = 'ada'
  ): Promise<string> {
    // Archive output that proves migration
    const archiveDatum = {
      migrationType: 'cross_chain_consolidation',
      lockedWallets: lockedWallets.map(w => ({
        chain: w.sourceChain,
        address: w.sourceAddress,
        lockTxHash: w.lockTxHash,
        lockedAt: w.lockedAt
      })),
      mintedTokens: migration.migratedTokens.map(t => ({
        assetName: t.assetName,
        originalChain: t.originalChain,
        amount: t.amount
      })),
      adaHandle: migration.adaHandle,
      cardanoAddress: migration.cardanoAddress,
      targetChain,
      timestamp: new Date().toISOString(),
      message: `Locked on centralized chains - migrated to ${targetChain.toUpperCase()} (EUTXO) for true asset ownership. Proof of migration stored on-chain forever.`
    };

    // Build archive output transaction
    const archiveTx = await this.buildArchiveTransaction(archiveDatum, migration.cardanoAddress, targetChain);
    
    // Sign and submit to target chain
    const archiveTxHash = targetChain === 'ada'
      ? await this.submitCardanoTransaction(archiveTx)
      : await this.submitErgoTransaction(archiveTx);

    return archiveTxHash;
  }

  // ==================== Helper Methods ====================


  private async deriveChainAddress(mnemonic: string, chain: string): Promise<string> {
    // Derive address for specific chain from mnemonic
    // This would use BIP-44 derivation paths
    // Placeholder - implement with actual derivation
    return `derived_${chain}_address`;
  }

  private estimateChainFee(chain: string, assetCount: number): number {
    // Estimate fees per chain
    const baseFees: Record<string, number> = {
      ethereum: 0.01,
      bitcoin: 0.0001,
      solana: 0.00001,
      polygon: 0.001,
      bsc: 0.0005,
      avalanche: 0.001,
      arbitrum: 0.0005,
      optimism: 0.0005
    };
    
    return (baseFees[chain] || 0.01) * (1 + assetCount * 0.1);
  }

  private getNativeCurrency(chain: string): string {
    const currencies: Record<string, string> = {
      ethereum: 'ETH',
      bitcoin: 'BTC',
      solana: 'SOL',
      polygon: 'MATIC',
      bsc: 'BNB',
      avalanche: 'AVAX',
      arbitrum: 'ETH',
      optimism: 'ETH'
    };
    
    return currencies[chain] || 'ETH';
  }

  private async convertToADA(amount: number, chain: string): Promise<number> {
    // Convert chain native currency to ADA equivalent
    // This would use price oracles
    // Placeholder
    return amount * 0.5; // Example conversion
  }

  private async submitLockTransaction(
    chain: string,
    fromAddress: string,
    toAddress: string,
    assets: any[]
  ): Promise<string> {
    // Submit lock transaction to source chain
    // This would build and submit chain-specific transactions
    // Placeholder
    return `lock_tx_${chain}_${Date.now()}`;
  }

  private async executeSwap(
    chain: string,
    fromAsset: string,
    amount: string,
    toAsset: 'ADA' | 'ERG'
  ): Promise<string> {
    // Execute swap via DEX aggregator
    // Placeholder
    return `swap_tx_${chain}_${Date.now()}`;
  }

  private async buildMintingTransaction(
    policyId: string,
    tokens: CardanoMigration['migratedTokens'],
    recipientAddress: string,
    chain: 'ada' | 'erg'
  ): Promise<string> {
    // Build minting transaction for target chain
    if (chain === 'ada') {
      // Build Cardano minting transaction
      // This would use PlutsTxBuilder
      return 'mint_tx_cbor';
    } else {
      // Build Ergo minting transaction
      // This would use Ergo transaction builder
      return 'mint_tx_ergo';
    }
  }

  private async buildArchiveTransaction(
    datum: any,
    recipientAddress: string,
    chain: 'ada' | 'erg'
  ): Promise<string> {
    // Build archive output transaction with datum for target chain
    if (chain === 'ada') {
      return 'archive_tx_cbor';
    } else {
      return 'archive_tx_ergo';
    }
  }

  private async submitCardanoTransaction(txCbor: string): Promise<string> {
    // Submit transaction to Cardano
    // This would use Blockfrost or direct node connection
    return `cardano_tx_${Date.now()}`;
  }

  private async submitErgoTransaction(txJson: string): Promise<string> {
    // Submit transaction to Ergo
    // This would use Ergo API
    return `ergo_tx_${Date.now()}`;
  }
}

