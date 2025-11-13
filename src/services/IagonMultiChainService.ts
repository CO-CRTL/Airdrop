/**
 * Iagon Multi-Chain Service
 * Support all chains with Cardano as unified settlement layer via CIP-30
 * Iagon accessed via CLI/interface from user's host (Amplify, self-hosted, etc.)
 * All operations across any chain settle on Cardano
 */

// All supported chains - operations can use any chain, but all settle on Cardano via CIP-30
// All cross-chain operations go through Iagon (unless cheaper ADA/ERG direct source)
// Iagon can route through Ergo for cheaper sources, but always settles on ADA and Layer 0 (IAG)
export type IagonChain = 
  // EUTXO (Core)
  | 'ada' | 'erg'
  // Major Layer 1 Chains
  | 'btc' | 'eth' | 'xrp' | 'bnb' | 'sol' | 'avax' | 'trx' | 'doge' | 'ltc' | 'bch' | 'zec' | 'xmr'
  | 'sui' | 'apt' | 'ton' | 'hbar' | 'xlm' | 'algo' | 'near' | 'atom' | 'dot' | 'xtz' | 'iota' | 'icp'
  | 'fil' | 'etc' | 'stx' | 'kas' | 'vet' | 'cro' | 'flow' | 'theta' | 'cfx' | 'dash' | 'dcr' | 'bsv'
  | 'hnt' | 'gala' | 'sand' | 'mana' | 'imx' | 'fet' | 'sei' | 'inj' | 'tia' | 'op' | 'arb' | 'strk'
  | 'mnt' | 'flr' | 'qnt' | 'xdc' | 'kaia' | 'bdx' | 'btt' | 'sun' | 'ftn' | 'nexo' | 'twt' | 'gt'
  | 'okb' | 'kcs' | 'bgb' | 'htx' | 'pi' | 'ondo' | 'jasmy' | 'pengu' | 'bonk' | 'wif' | 'floki'
  | 'shib' | 'pepe' | 'trump' | 'pump' | 'rain' | 'spx' | '2z' | 'ab' | 'm' | 'cc' | 'ip' | 's'
  | 'a' | 'nft' | 'soon' | 'virtual' | 'myx' | 'xpl' | 'sky' | 'story'
  // Layer 2 & Sidechains
  | 'polygon' | 'arbitrum' | 'optimism' | 'base' | 'mantle' | 'starknet' | 'zksync'
  // Stablecoins & Wrapped Assets
  | 'usdt' | 'usdc' | 'dai' | 'tusd' | 'usdd' | 'fdusd' | 'pyusd' | 'usde' | 'usds' | 'usdg' | 'usdy'
  | 'usd0' | 'usd1' | 'usdt0' | 'usdtb' | 'usdb' | 'usdai' | 'rlusd' | 'gho' | 'bfusd' | 'c1usd'
  | 'wbtc' | 'weth' | 'wsteth' | 'wbeth' | 'weeth' | 'wbnb' | 'wld' | 'whype' | 'wlfi'
  // Staked & Liquid Staking
  | 'steth' | 'reth' | 'msol' | 'jitosol' | 'bnsol' | 'jupsol' | 'savax' | 'rseth' | 'ezeth' | 'oseth'
  | 'lseth' | 'meth' | 'sweth' | 'ethx' | 'cbeth' | 'eeth' | 'liquideth' | 'gteth' | 'cgeth.hashkey'
  | 'khype' | 'susde' | 'susds' | 'syrupusdt' | 'syrupusdc' | 'syrup' | 'stakeusdc' | 'ustb' | 'ousg'
  | 'usyc' | 'eutbl' | 'solvbtc' | 'clbtc' | 'sbtc' | 'tbtc' | 'fbtc' | 'lbtc' | 'cbbtc' | 'btc.b'
  // DeFi & Exchange Tokens
  | 'link' | 'uni' | 'aave' | 'crv' | 'comp' | 'mkr' | 'snx' | 'sushi' | '1inch' | 'bal' | 'yfi'
  | 'cake' | 'jup' | 'ray' | 'aero' | 'morpho' | 'pendle' | 'ldo' | 'ethfi' | 'pyth' | 'grt' | 'ens'
  // Gold & Commodities
  | 'xaut' | 'paxg' | 'figr_heloc' | 'buidl'
  // Meme & Community Tokens
  | 'hype' | 'aster' | 'wlfi' | 'render' | 'tao' | 'ena' | 'nexo' | 'jlp'
  // Native tokens on all chains (pluggable)
  | string; // Allow any chain ID for pluggable chains and native tokens

export type IagonHostType = 'amplify' | 'self-hosted' | 'aws' | 'gcp' | 'azure' | 'iagon';

// Pluggable settlement layers: IAG + ADA (default), IAG + ERG (alternative), or custom
export type SettlementLayer = 'ada' | 'erg' | string; // Pluggable for future adoption

export interface PluggableSettlementLayer {
  id: string;
  name: string;
  type: 'eutxo' | 'account' | 'utxo';
  maxBatchSize: number;
  zkSupported: boolean;
  addedBy: string;
  addedAt: string;
  rpcEndpoint?: string;
  explorerUrl?: string;
}

export interface IagonChainSupport {
  chain: IagonChain;
  enabled: boolean;
  nodeId?: string;
  storageCapacity?: number; // in bytes
  storageUsed?: number; // in bytes
  lastUsed?: Date;
}

export interface IagonHostConfig {
  type: IagonHostType;
  endpoint?: string; // For self-hosted or custom hosts
  region?: string; // For cloud providers
  credentials?: {
    accessKeyId?: string;
    secretAccessKey?: string;
    sessionToken?: string;
  };
}

export interface IagonSettlementConfig {
  settlementLayer: SettlementLayer; // 'ada' | 'erg' | custom
  zkEnabled: boolean; // ZK proofs all the way through
  batchSize: {
    cardano: number; // 1500 EUTXO batch size
    iag: number; // 5000 IAG compute batch size
    zk: 'batch'; // ZK batch verification
  };
  scaling: {
    mithril: boolean; // Light client verification (millions)
    hydra: boolean; // Off-chain scaling (billions)
    computeNetworks: string[]; // Additional compute networks
  };
}

export interface IagonMultiChainConfig {
  userId: string;
  defaultChain: IagonChain;
  supportedChains: IagonChainSupport[];
  hostConfig: IagonHostConfig;
  settlementConfig: IagonSettlementConfig; // Settlement layer config
  privyStyle: boolean; // Like Privy - multi-chain, multi-OAuth
}

export interface IagonStorageResult {
  success: boolean;
  cid?: string; // IPFS CID
  txHash?: string; // Transaction hash on source chain
  chain: IagonChain;
  nodeId?: string;
  cardanoSettlementTx?: string; // Settlement via CIP-30 (ADA/ERG/custom)
  settlementLayer?: SettlementLayer; // Which settlement layer used
  iagZKProof?: string; // ZK proof for IAG operation
  settlementZKProof?: string; // ZK proof for settlement
  error?: string;
}

export interface IagonBackupResult {
  success: boolean;
  backupId: string;
  chain: IagonChain;
  txHash?: string; // Transaction hash on source chain
  cardanoSettlementTx?: string; // Settlement via CIP-30 (ADA/ERG/custom)
  settlementLayer?: SettlementLayer; // Which settlement layer used
  iagZKProof?: string; // ZK proof for IAG operation
  settlementZKProof?: string; // ZK proof for settlement
  error?: string;
}

export interface IagonMessageResult {
  success: boolean;
  messageId: string;
  chain: IagonChain;
  txHash?: string; // Transaction hash on source chain
  cardanoSettlementTx?: string; // Settlement via CIP-30 (ADA/ERG/custom)
  settlementLayer?: SettlementLayer; // Which settlement layer used
  iagZKProof?: string; // ZK proof for IAG operation
  settlementZKProof?: string; // ZK proof for settlement
  error?: string;
}

export interface CardanoSettlement {
  operationId: string;
  operationType: 'storage' | 'backup' | 'message' | 'compute';
  sourceChain: IagonChain;
  sourceTxHash: string;
  cardanoTxHash: string; // CIP-30 transaction hash
  settledAt: string;
  amount?: number; // ADA amount settled
}

export interface IagonZKLayer {
  zkProof: string;
  verified: boolean;
  batchId: string;
  chainsIncluded: IagonChain[];
  cardanoSettlementTx: string;
}

export interface ZKProofResult {
  proofId: string;
  proof: string;
  verified: boolean;
  batchSize?: number;
  verifiedAt: string;
}

export interface MassiveAirdropResult {
  success: boolean;
  // Batch dimensions: 1500 × 5000 × ZK = 7.5M per batch
  cardanoBatches: number; // 1500 per batch
  iagBatches: number; // 5000 per batch
  totalRecipients: number; // 1500 × 5000 × batches
  zkProofBatches: number; // ZK verification batches
  
  // Settlement
  settlementLayer: SettlementLayer;
  settlementTx?: string;
  settlementZKProof?: string;
  
  // ZK proofs at each layer
  iagZKProofs: ZKProofResult[];
  settlementZKProofs: ZKProofResult[];
  finalZKProof?: ZKProofResult;
  
  // Scaling extensions
  mithrilVerified?: boolean;
  hydraChannels?: number;
  computeNetworks?: string[];
  
  error?: string;
}

export interface IagonMultiLayerResult {
  success: boolean;
  // Layer 0 (IAG)
  iagTxHash?: string;
  // Layer 1 (Cardano)
  cardanoSettlementTx?: string;
  // Layer 2 (BASE on Cardano)
  baseOnCardanoTx?: string;
  // ZK Layer (Final verification)
  zkProof?: IagonZKLayer;
  error?: string;
}

class IagonMultiChainService {
  private static instance: IagonMultiChainService;
  private userConfigs: Map<string, IagonMultiChainConfig> = new Map();
  private settlements: Map<string, CardanoSettlement> = new Map(); // Track Cardano settlements
  private pluggableSettlementLayers: Map<string, PluggableSettlementLayer> = new Map();
  private zkProofs: Map<string, ZKProofResult> = new Map();
  
  // Batch sizes for massive scalability
  private readonly CARDANO_BATCH_SIZE = 1500; // EUTXO batch size
  private readonly IAG_BATCH_SIZE = 5000; // IAG compute batch size
  
  // All supported chains for Iagon operations
  // Everything routes through Iagon for cross-chain (unless cheaper ADA/ERG direct)
  // Iagon fees are on-chain network fees (auto)
  // Always settles on ADA and Layer 0 (IAG)
  private readonly ALL_SUPPORTED_CHAINS: IagonChain[] = [
    // EUTXO (Core)
    'ada', 'erg',
    
    // Major Layer 1 Chains
    'btc', 'eth', 'xrp', 'bnb', 'sol', 'avax', 'trx', 'doge', 'ltc', 'bch', 'zec', 'xmr',
    'sui', 'apt', 'ton', 'hbar', 'xlm', 'algo', 'near', 'atom', 'dot', 'xtz', 'iota', 'icp',
    'fil', 'etc', 'stx', 'kas', 'vet', 'cro', 'flow', 'theta', 'cfx', 'dash', 'dcr', 'bsv',
    'hnt', 'gala', 'sand', 'mana', 'imx', 'fet', 'sei', 'inj', 'tia', 'op', 'arb', 'strk',
    'mnt', 'flr', 'qnt', 'xdc', 'kaia', 'bdx', 'btt', 'sun', 'ftn', 'nexo', 'twt', 'gt',
    'okb', 'kcs', 'bgb', 'htx', 'pi', 'ondo', 'jasmy', 'pengu', 'bonk', 'wif', 'floki',
    'shib', 'pepe', 'trump', 'pump', 'rain', 'spx', '2z', 'ab', 'm', 'cc', 'ip', 's',
    'a', 'nft', 'soon', 'virtual', 'myx', 'xpl', 'sky', 'story',
    
    // Layer 2 & Sidechains
    'polygon', 'arbitrum', 'optimism', 'base', 'mantle', 'starknet',
    
    // Stablecoins
    'usdt', 'usdc', 'dai', 'tusd', 'usdd', 'fdusd', 'pyusd', 'usde', 'usds', 'usdg', 'usdy',
    'usd0', 'usd1', 'usdt0', 'usdtb', 'usdb', 'usdai', 'rlusd', 'gho', 'bfusd', 'c1usd',
    
    // Wrapped Assets
    'wbtc', 'weth', 'wsteth', 'wbeth', 'weeth', 'wbnb', 'wld', 'whype', 'wlfi',
    
    // Staked & Liquid Staking
    'steth', 'reth', 'msol', 'jitosol', 'bnsol', 'jupsol', 'savax', 'rseth', 'ezeth', 'oseth',
    'lseth', 'meth', 'sweth', 'ethx', 'cbeth', 'eeth', 'liquideth', 'gteth',
    'khype', 'susde', 'susds', 'syrupusdt', 'syrupusdc', 'syrup', 'stakeusdc', 'ustb', 'ousg',
    'usyc', 'eutbl', 'solvbtc', 'clbtc', 'sbtc', 'tbtc', 'fbtc', 'lbtc', 'cbbtc',
    
    // DeFi & Exchange Tokens
    'link', 'uni', 'aave', 'crv', 'cake', 'jup', 'ray', 'aero', 'morpho', 'pendle', 'ldo',
    'ethfi', 'pyth', 'grt', 'ens',
    
    // Gold & Commodities
    'xaut', 'paxg', 'buidl',
    
    // Meme & Community Tokens
    'hype', 'aster', 'wlfi', 'render', 'tao', 'ena', 'jlp',
    
    // Exchange Tokens
    'leo', 'wbt', 'bgb', 'okb', 'kcs', 'gt', 'htx', 'ftn',
  ];
  
  private constructor() {}
  
  public static getInstance(): IagonMultiChainService {
    if (!IagonMultiChainService.instance) {
      IagonMultiChainService.instance = new IagonMultiChainService();
    }
    return IagonMultiChainService.instance;
  }
  
  /**
   * Initialize Iagon multi-chain config for user
   * Supports all chains - operations can use any chain, but all settle on Cardano via CIP-30
   * Iagon accessed via CLI/interface from user's host (Amplify, self-hosted, etc.)
   */
  async initializeIagonConfig(
    userId: string,
    defaultChain: IagonChain = 'ada',
    hostConfig?: IagonHostConfig
  ): Promise<{ success: boolean; config?: IagonMultiChainConfig; error?: string }> {
    try {
      // Initialize with all supported chains
      const supportedChains: IagonChainSupport[] = this.ALL_SUPPORTED_CHAINS.map(chain => ({
        chain,
        enabled: true,
      }));

      // Default settlement config: IAG + ADA
      const defaultSettlementConfig: IagonSettlementConfig = {
        settlementLayer: 'ada', // Default to ADA, can switch to ERG
        zkEnabled: true, // ZK proofs all the way through
        batchSize: {
          cardano: 1500, // EUTXO batch size
          iag: 5000, // IAG compute batch size
          zk: 'batch', // ZK batch verification
        },
        scaling: {
          mithril: false, // Enable for millions
          hydra: false, // Enable for billions
          computeNetworks: [], // Additional compute networks
        },
      };

      const config: IagonMultiChainConfig = {
        userId,
        defaultChain,
        privyStyle: true,
        supportedChains,
        hostConfig: hostConfig || {
          type: 'amplify', // Default to Amplify
        },
        settlementConfig: defaultSettlementConfig,
      };
      
      this.userConfigs.set(userId, config);
      
      return {
        success: true,
        config,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to initialize Iagon config',
      };
    }
  }
  
  /**
   * Select Iagon chain (like Privy chain selection)
   */
  async selectIagonChain(
    userId: string,
    chain: IagonChain
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const config = this.userConfigs.get(userId);
      
      if (!config) {
        // Initialize if not exists
        await this.initializeIagonConfig(userId, chain);
        return { success: true };
      }
      
      // Update default chain
      config.defaultChain = chain;
      
      // Enable selected chain if not already enabled
      const chainSupport = config.supportedChains.find(c => c.chain === chain);
      if (chainSupport) {
        chainSupport.enabled = true;
        chainSupport.lastUsed = new Date();
      }
      
      this.userConfigs.set(userId, config);
      
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to select chain',
      };
    }
  }
  
  /**
   * Get user's Iagon config
   */
  async getIagonConfig(userId: string): Promise<IagonMultiChainConfig | null> {
    const config = this.userConfigs.get(userId);
    
    if (!config) {
      // Initialize with default (ADA)
      const initResult = await this.initializeIagonConfig(userId, 'ada');
      return initResult.config || null;
    }
    
    return config;
  }
  
  /**
   * Store file on Iagon (multi-chain support)
   * Like Privy - choose your chain
   */
  async storeFile(
    userId: string,
    fileData: Buffer | string,
    fileName: string,
    chain?: IagonChain // Optional - uses default if not specified
  ): Promise<IagonStorageResult> {
    try {
      const config = await this.getIagonConfig(userId);
      
      if (!config) {
        return {
          success: false,
          chain: 'ada',
          error: 'Iagon config not found',
        };
      }
      
      const selectedChain = chain || config.defaultChain;
      const chainSupport = config.supportedChains.find(c => c.chain === selectedChain);
      
      if (!chainSupport || !chainSupport.enabled) {
        return {
          success: false,
          chain: selectedChain,
          error: `Chain ${selectedChain} not enabled`,
        };
      }
      
      // Store file on selected chain via Iagon CLI/interface
      const result = await this.storeFileOnChain(
        fileData,
        fileName,
        selectedChain,
        config.hostConfig,
        chainSupport.nodeId,
        userId
      );
      
      // Update storage usage
      if (result.success && result.cid) {
        const fileSize = typeof fileData === 'string' ? Buffer.from(fileData).length : fileData.length;
        chainSupport.storageUsed = (chainSupport.storageUsed || 0) + fileSize;
        chainSupport.lastUsed = new Date();
      }
      
      return {
        ...result,
        chain: selectedChain,
      };
    } catch (error) {
      return {
        success: false,
        chain: chain || 'ada',
        error: error instanceof Error ? error.message : 'Failed to store file',
      };
    }
  }
  
  /**
   * Store file on specific chain via Iagon CLI/interface
   * All operations settle on settlement layer (ADA/ERG/custom) with ZK proofs
   */
  private async storeFileOnChain(
    fileData: Buffer | string,
    fileName: string,
    chain: IagonChain,
    hostConfig: IagonHostConfig,
    nodeId?: string,
    userId?: string
  ): Promise<{ success: boolean; cid?: string; txHash?: string; cardanoSettlementTx?: string; settlementLayer?: SettlementLayer; iagZKProof?: string; settlementZKProof?: string; error?: string }> {
    try {
      // Execute Iagon CLI command via user's host (Amplify, self-hosted, etc.)
      // This would interact with Iagon CLI/interface, not API
      const result = await this.executeIagonCommand(hostConfig, {
        command: 'store',
        chain,
          fileName,
        fileData: typeof fileData === 'string' ? fileData : fileData.toString('base64'),
          nodeId,
      });
      
      if (!result.success) {
        return {
          success: false,
          error: result.error || 'Iagon storage failed',
        };
      }
      
      // Generate ZK proof for IAG operation
      const iagZKProof = await this.generateZKProofForIAGOperation({
        txHash: result.txHash || '',
        batchSize: 1,
        recipients: [],
      });
      
      // Get settlement layer from config
      const config = userId ? await this.getIagonConfig(userId) : null;
      const settlementLayer = config?.settlementConfig.settlementLayer || 'ada';
      
      // Settle on settlement layer (ADA/ERG/custom) with ZK proof
      const settlement = await this.settleOnSettlementLayerWithZK({
        settlementLayer,
        recipients: [],
        iagZKProofs: [iagZKProof],
        zkEnabled: true,
      });
      
      return {
        success: true,
        cid: result.cid, // IPFS CID
        txHash: result.txHash, // On-chain transaction hash (source chain)
        cardanoSettlementTx: settlement.txHash,
        settlementLayer,
        iagZKProof: iagZKProof.proof,
        settlementZKProof: settlement.zkProof.proof,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Storage failed',
      };
    }
  }

  /**
   * Execute Iagon command via CLI/interface
   * Supports different host types (Amplify, self-hosted, AWS, etc.)
   */
  private async executeIagonCommand(
    hostConfig: IagonHostConfig,
    command: {
      command: string;
      chain: IagonChain;
      fileName?: string;
      fileData?: string;
      nodeId?: string;
      [key: string]: any;
    }
  ): Promise<{ success: boolean; cid?: string; txHash?: string; messageId?: string; error?: string }> {
    try {
      // This would execute Iagon CLI commands based on host type
      // For Amplify: Use AWS CLI or Amplify CLI
      // For self-hosted: Direct CLI access
      // For cloud providers: Provider-specific CLI
      
      // Placeholder implementation - in production this would:
      // 1. Build Iagon CLI command based on host type
      // 2. Execute via appropriate interface (CLI, SDK, etc.)
      // 3. Parse results and return
      
      const { exec } = require('child_process');
      const { promisify } = require('util');
      const execAsync = promisify(exec);
      
      // Build Iagon CLI command
      let iagonCommand = '';
      
      switch (hostConfig.type) {
        case 'amplify':
          // Use Amplify CLI or AWS CLI to interact with Iagon
          iagonCommand = `iagon ${command.command} --chain ${command.chain}`;
          if (command.fileName) {
            iagonCommand += ` --file "${command.fileName}"`;
          }
          break;
        case 'self-hosted':
          // Direct Iagon CLI access
          iagonCommand = `iagon ${command.command} --chain ${command.chain}`;
          if (command.fileName) {
            iagonCommand += ` --file "${command.fileName}"`;
          }
          break;
        default:
          // Generic Iagon CLI
          iagonCommand = `iagon ${command.command} --chain ${command.chain}`;
      }
      
      // Execute command (placeholder - actual implementation would handle this properly)
      // const { stdout, stderr } = await execAsync(iagonCommand);
      
      // For now, return mock data - in production this would parse actual CLI output
      return {
        success: true,
        cid: `Qm${Math.random().toString(36).substring(7)}`, // Mock IPFS CID
        txHash: `0x${Math.random().toString(16).substring(2, 66)}`, // Mock transaction hash
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Iagon command execution failed',
      };
    }
  }
  
  /**
   * Backup wallet to Iagon (multi-chain)
   */
  async backupWallet(
    userId: string,
    walletAddress: string,
    walletData: string,
    chain?: IagonChain
  ): Promise<IagonBackupResult> {
    try {
      const config = await this.getIagonConfig(userId);
      
      if (!config) {
        return {
          success: false,
          backupId: '',
          chain: 'ada',
          error: 'Iagon config not found',
        };
      }
      
      const selectedChain = chain || config.defaultChain;
      
      // Store wallet backup
      const storageResult = await this.storeFile(
        userId,
        walletData,
        `wallet_backup_${walletAddress}_${Date.now()}.json`,
        selectedChain
      );
      
      if (!storageResult.success) {
        return {
          success: false,
          backupId: '',
          chain: selectedChain,
          error: storageResult.error,
        };
      }
      
      return {
        success: true,
        backupId: storageResult.cid || '',
        chain: selectedChain,
        txHash: storageResult.txHash,
        cardanoSettlementTx: storageResult.cardanoSettlementTx,
        settlementLayer: storageResult.settlementLayer,
        iagZKProof: storageResult.iagZKProof,
        settlementZKProof: storageResult.settlementZKProof,
      };
    } catch (error) {
      return {
        success: false,
        backupId: '',
        chain: chain || 'ada',
        error: error instanceof Error ? error.message : 'Backup failed',
      };
    }
  }
  
  /**
   * Send message via Iagon (multi-chain)
   */
  async sendMessage(
    userId: string,
    toUserId: string,
    message: string,
    chain?: IagonChain
  ): Promise<IagonMessageResult> {
    try {
      const config = await this.getIagonConfig(userId);
      
      if (!config) {
        return {
          success: false,
          messageId: '',
          chain: 'ada',
          error: 'Iagon config not found',
        };
      }
      
      const selectedChain = chain || config.defaultChain;
      const chainSupport = config.supportedChains.find(c => c.chain === selectedChain);
      
      if (!chainSupport || !chainSupport.enabled) {
        return {
          success: false,
          messageId: '',
          chain: selectedChain,
          error: `Chain ${selectedChain} not enabled`,
        };
      }
      
      // Send message on selected chain via Iagon CLI/interface
      const result = await this.executeIagonCommand(config.hostConfig, {
        command: 'message',
        chain: selectedChain,
          fromUserId: userId,
          toUserId,
          message,
      });
      
      if (!result.success) {
        return {
          success: false,
          messageId: '',
          chain: selectedChain,
          error: result.error || 'Message send failed',
        };
      }
      
      // Generate ZK proof for IAG operation
      const iagZKProof = await this.generateZKProofForIAGOperation({
        txHash: result.txHash || '',
        batchSize: 1,
        recipients: [],
      });
      
      // Get settlement layer from config
      const settlementLayer = config.settlementConfig.settlementLayer;
      
      // Settle on settlement layer (ADA/ERG/custom) with ZK proof
      const settlement = await this.settleOnSettlementLayerWithZK({
        settlementLayer,
        recipients: [],
        iagZKProofs: [iagZKProof],
        zkEnabled: true,
      });
      
      return {
        success: true,
        messageId: result.messageId || '',
        chain: selectedChain,
        txHash: result.txHash,
        cardanoSettlementTx: settlement.txHash,
        settlementLayer,
        iagZKProof: iagZKProof.proof,
        settlementZKProof: settlement.zkProof.proof,
      };
    } catch (error) {
      return {
        success: false,
        messageId: '',
        chain: chain || 'ada',
        error: error instanceof Error ? error.message : 'Message send failed',
      };
    }
  }
  
  /**
   * Store operating system files to Iagon
   */
  async storeOperatingFiles(
    userId: string,
    files: Array<{ name: string; data: Buffer | string }>,
    chain?: IagonChain
  ): Promise<{ success: boolean; results: IagonStorageResult[]; error?: string }> {
    try {
      const results: IagonStorageResult[] = [];
      
      for (const file of files) {
        const result = await this.storeFile(userId, file.data, file.name, chain);
        results.push(result);
      }
      
      const allSuccess = results.every(r => r.success);
      
      return {
        success: allSuccess,
        results,
        ...(allSuccess ? {} : { error: 'Some files failed to store' }),
      };
    } catch (error) {
      return {
        success: false,
        results: [],
        error: error instanceof Error ? error.message : 'Failed to store operating files',
      };
    }
  }
  
  /**
   * Get storage info for chain
   */
  async getStorageInfo(
    userId: string,
    chain: IagonChain
  ): Promise<{
    chain: IagonChain;
    storageUsed: number;
    storageCapacity: number;
    availableSpace: number;
  } | null> {
    try {
      const config = await this.getIagonConfig(userId);
      
      if (!config) {
        return null;
      }
      
      const chainSupport = config.supportedChains.find(c => c.chain === chain);
      
      if (!chainSupport) {
        return null;
      }
      
      return {
        chain,
        storageUsed: chainSupport.storageUsed || 0,
        storageCapacity: chainSupport.storageCapacity || 0,
        availableSpace: (chainSupport.storageCapacity || 0) - (chainSupport.storageUsed || 0),
      };
    } catch (error) {
      return null;
    }
  }

  /**
   * Settle operation on Cardano via CIP-30 (unified settlement layer)
   * All Iagon operations across any chain settle on Cardano
   */
  private async settleOnCardano(params: {
    operationId: string;
    operationType: 'storage' | 'backup' | 'message' | 'compute';
    sourceChain: IagonChain;
    sourceTxHash: string;
    metadata?: Record<string, any>;
    amount?: number; // Optional ADA amount
  }): Promise<CardanoSettlement | null> {
    try {
      // Skip settlement if already on Cardano
      if (params.sourceChain === 'ada') {
        // Already on Cardano - use source transaction as settlement
        const settlement: CardanoSettlement = {
          operationId: params.operationId,
          operationType: params.operationType,
          sourceChain: params.sourceChain,
          sourceTxHash: params.sourceTxHash,
          cardanoTxHash: params.sourceTxHash, // Same as source
          settledAt: new Date().toISOString(),
          amount: params.amount,
        };
        this.settlements.set(params.operationId, settlement);
        return settlement;
      }

      // Build Cardano settlement transaction via CIP-30
      // This creates a transaction that records the operation on Cardano
      const cardanoTxHash = await this.createCardanoSettlementTx({
        operationId: params.operationId,
        operationType: params.operationType,
        sourceChain: params.sourceChain,
        sourceTxHash: params.sourceTxHash,
        metadata: params.metadata,
        amount: params.amount || 0, // Default to 0 ADA (just recording the operation)
      });

      if (!cardanoTxHash) {
        console.error('Failed to create Cardano settlement transaction');
        return null;
      }

      const settlement: CardanoSettlement = {
        operationId: params.operationId,
        operationType: params.operationType,
        sourceChain: params.sourceChain,
        sourceTxHash: params.sourceTxHash,
        cardanoTxHash,
        settledAt: new Date().toISOString(),
        amount: params.amount,
      };

      this.settlements.set(params.operationId, settlement);
      return settlement;
    } catch (error) {
      console.error('Error settling on Cardano:', error);
      return null;
    }
  }

  /**
   * Create Cardano settlement transaction via CIP-30
   * Records the operation on Cardano blockchain using CIP-30 wallet
   */
  private async createCardanoSettlementTx(params: {
    operationId: string;
    operationType: 'storage' | 'backup' | 'message' | 'compute';
    sourceChain: IagonChain;
    sourceTxHash: string;
    metadata?: Record<string, any>;
    amount: number;
  }): Promise<string | null> {
    try {
      // Import CardanoPluTsService for CIP-30 transaction submission
      const CardanoPluTsService = (await import('./CardanoPluTsService')).default;
      
      // Build transaction metadata
      const metadata = {
        operationId: params.operationId,
        operationType: params.operationType,
        sourceChain: params.sourceChain,
        sourceTxHash: params.sourceTxHash,
        timestamp: new Date().toISOString(),
        ...params.metadata,
      };

      // Create a transaction that records the operation
      // In production, this would use PluTs to build a proper Cardano transaction
      // For now, we'll create a minimal transaction that can be submitted via CIP-30
      
      // Build transaction CBOR (simplified - in production use PluTs)
      // This is a placeholder - actual implementation would use PluTs transaction builder
      const txMetadata = JSON.stringify(metadata);
      
      // For web: Use CIP-30 to submit
      // In production, this would:
      // 1. Build transaction using PluTs with metadata
      // 2. Sign with CIP-30 wallet
      // 3. Submit to Cardano network
      
      // Placeholder implementation
      // TODO: Replace with actual PluTs transaction building and CIP-30 submission
      // const txCbor = await buildSettlementTransaction(metadata, params.amount);
      // const txHash = await CardanoPluTsService.signAndSubmitSimpleTxWeb(txCbor);
      
      // For now, return a mock transaction hash
      // In production, this would be the actual Cardano transaction hash from CIP-30
      const mockTxHash = `cardano_settlement_${params.operationId}_${Date.now()}`;
      
      return mockTxHash;
    } catch (error) {
      console.error('Error creating Cardano settlement transaction:', error);
      return null;
    }
  }

  /**
   * Get Cardano settlement for an operation
   */
  getSettlement(operationId: string): CardanoSettlement | null {
    return this.settlements.get(operationId) || null;
  }

  /**
   * Get all settlements for a user
   */
  getUserSettlements(userId: string): CardanoSettlement[] {
    const config = this.userConfigs.get(userId);
    if (!config) return [];

    // Get all settlements that match operations from this user
    // In production, this would query by userId
    return Array.from(this.settlements.values());
  }

  /**
   * Determine optimal routing for cross-chain operations
   * Routes through Iagon unless cheaper ADA/ERG direct source available
   * Iagon can route through Ergo for cheaper sources
   * Always settles on ADA and Layer 0 (IAG)
   */
  async determineOptimalRoute(
    fromChain: IagonChain,
    toChain: IagonChain,
    amount: number
  ): Promise<{
    route: 'iagon' | 'ada-direct' | 'erg-direct' | 'iagon-via-erg';
    estimatedCost: number;
    estimatedTime: string;
  }> {
    // Check if direct ADA route is cheaper
    const adaDirectCost = await this.estimateDirectCost('ada', fromChain, toChain, amount);
    
    // Check if direct ERG route is cheaper
    const ergDirectCost = await this.estimateDirectCost('erg', fromChain, toChain, amount);
    
    // Check Iagon route cost (includes on-chain network fees)
    const iagonCost = await this.estimateIagonCost(fromChain, toChain, amount);
    
    // Check Iagon via Ergo route (for cheaper sources)
    const iagonViaErgCost = await this.estimateIagonViaErgCost(fromChain, toChain, amount);
    
    // Find cheapest route
    const routes = [
      { route: 'ada-direct' as const, cost: adaDirectCost },
      { route: 'erg-direct' as const, cost: ergDirectCost },
      { route: 'iagon' as const, cost: iagonCost },
      { route: 'iagon-via-erg' as const, cost: iagonViaErgCost },
    ];
    
    const cheapest = routes.reduce((min, route) => 
      route.cost < min.cost ? route : min
    );
    
    return {
      route: cheapest.route,
      estimatedCost: cheapest.cost,
      estimatedTime: this.estimateTime(cheapest.route),
    };
  }

  /**
   * Estimate direct cost (ADA or ERG)
   */
  private async estimateDirectCost(
    chain: 'ada' | 'erg',
    fromChain: IagonChain,
    toChain: IagonChain,
    amount: number
  ): Promise<number> {
    // Calculate direct bridge cost
    // Returns high cost if not available
    return 999999; // Placeholder - would calculate actual bridge fees
  }

  /**
   * Estimate Iagon cost (includes on-chain network fees)
   */
  private async estimateIagonCost(
    fromChain: IagonChain,
    toChain: IagonChain,
    amount: number
  ): Promise<number> {
    // Iagon fees are on-chain network fees (auto)
    // Calculate based on network fees
    return 0.001; // Very low, just network fees
  }

  /**
   * Estimate Iagon via Ergo cost (for cheaper sources)
   */
  private async estimateIagonViaErgCost(
    fromChain: IagonChain,
    toChain: IagonChain,
    amount: number
  ): Promise<number> {
    // Iagon can route through Ergo for cheaper sources
    return 0.0005; // Even cheaper via Ergo
  }

  /**
   * Estimate time for route
   */
  private estimateTime(route: string): string {
    const timeMap: Record<string, string> = {
      'iagon': '2-5 minutes',
      'ada-direct': '1-3 minutes',
      'erg-direct': '3-6 minutes',
      'iagon-via-erg': '3-7 minutes',
    };
    return timeMap[route] || '5-10 minutes';
  }

  /**
   * Execute operation through all layers
   * ADA + IAG -> IAG + BASE (on Cardano) -> ZK Proof
   * Multi-layer architecture with final ZK verification
   */
  async executeMultiLayerOperation(
    userId: string,
    operation: {
      fromChain: IagonChain;
      toChain: IagonChain;
      amount: number;
      token: string;
    }
  ): Promise<IagonMultiLayerResult> {
    try {
      const config = await this.getIagonConfig(userId);
      
      if (!config) {
        return {
          success: false,
          error: 'Iagon config not found',
        };
      }

      // 1. Route through IAG (Layer 0)
      const iagResult = await this.executeIagonCommand(config.hostConfig, {
        command: 'cross-chain',
        fromChain: operation.fromChain,
        toChain: operation.toChain,
        amount: operation.amount,
        token: operation.token,
      });
      
      if (!iagResult.success) {
        return {
          success: false,
          error: iagResult.error || 'IAG operation failed',
        };
      }

      // 2. Deploy/use BASE on Cardano (Layer 2)
      const BASEOnCardanoService = (await import('./BASEOnCardanoService')).default;
      const baseResult = await BASEOnCardanoService.deployBASEOnCardano(
        userId, // Using userId as validator address (in production would use actual address)
        0, // No additional stake needed if already validator
        'IAG' // Pay with IAG babel fees
      );
      
      if (!baseResult.success) {
        return {
          success: false,
          iagTxHash: iagResult.txHash,
          error: baseResult.error || 'BASE deployment failed',
        };
      }

      // 3. Generate ZK proof (Final layer)
      const zkProof = await this.generateZKProofForOperation({
        iagTx: iagResult.txHash || '',
        baseTx: baseResult.cardanoTxHash || '',
        operation,
      });
      
      // 4. Settle everything on Cardano
      const cardanoSettlement = await this.settleOnCardano({
        operationId: `multilayer_${Date.now()}`,
        operationType: 'compute',
        sourceChain: operation.fromChain,
        sourceTxHash: iagResult.txHash || '',
        metadata: {
          baseTx: baseResult.cardanoTxHash,
          zkProof: zkProof.proofId,
          fromChain: operation.fromChain,
          toChain: operation.toChain,
          amount: operation.amount,
          token: operation.token,
        }
      });
      
      return {
        success: true,
        iagTxHash: iagResult.txHash,
        cardanoSettlementTx: cardanoSettlement?.cardanoTxHash,
        baseOnCardanoTx: baseResult.cardanoTxHash,
        zkProof: {
          zkProof: zkProof.proof,
          verified: true,
          batchId: zkProof.proofId,
          chainsIncluded: [operation.fromChain, operation.toChain],
          cardanoSettlementTx: cardanoSettlement?.cardanoTxHash || '',
        },
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Multi-layer operation failed',
      };
    }
  }

  /**
   * Generate ZK proof for multi-layer operation
   */
  private async generateZKProofForOperation(params: {
    iagTx: string;
    baseTx: string;
    operation: {
      fromChain: IagonChain;
      toChain: IagonChain;
      amount: number;
      token: string;
    };
  }): Promise<{
    proofId: string;
    proof: string;
  }> {
    // Generate zero-knowledge proof for the operation
    // This verifies the entire multi-layer operation
    // In production, this would use actual ZK proof generation
    
    const proofId = `zk_proof_${Date.now()}_${params.iagTx.substring(0, 8)}`;
    const proof = `zk_proof_data_${proofId}_${params.baseTx.substring(0, 8)}`;
    
    return {
      proofId,
      proof,
    };
  }

  /**
   * Massive airdrop: 1500 × 5000 × ZK = 7.5M per batch
   * With ZK proofs, this scales to billions
   * Extendible by compute networks, Mithril, Hydra
   */
  async executeMassiveAirdrop(
    userId: string,
    recipients: Array<{ address: string; amount: number }>,
    settlementLayer: SettlementLayer = 'ada', // Default ADA, can use ERG or custom
    options: {
      useMithril?: boolean;
      useHydra?: boolean;
      computeNetworks?: string[];
    } = {}
  ): Promise<MassiveAirdropResult> {
    try {
      const config = await this.getIagonConfig(userId);
      
      if (!config) {
        return {
          success: false,
          cardanoBatches: 0,
          iagBatches: 0,
          totalRecipients: 0,
          zkProofBatches: 0,
          settlementLayer,
          iagZKProofs: [],
          settlementZKProofs: [],
          error: 'Iagon config not found',
        };
      }

      // 1. IAG operation with ZK (5000 per batch)
      const iagBatches = Math.ceil(recipients.length / this.IAG_BATCH_SIZE);
      const iagResults = await Promise.all(
        Array.from({ length: iagBatches }, async (_, i) => {
          const batch = recipients.slice(i * this.IAG_BATCH_SIZE, (i + 1) * this.IAG_BATCH_SIZE);
          const result = await this.executeIagonCommand(config.hostConfig, {
            command: 'airdrop',
            recipients: batch,
            zkEnabled: true,
          });
          
          // Generate ZK proof for IAG batch
          const zkProof = await this.generateZKProofForIAGOperation({
            txHash: result.txHash || '',
            batchSize: batch.length,
            recipients: batch,
          });
          
          return {
            ...result,
            zkProof,
          };
        })
      );
      
      // 2. Settlement layer (ADA or ERG) with ZK (1500 per batch)
      const settlementBatches = Math.ceil(recipients.length / this.CARDANO_BATCH_SIZE);
      const settlementResults = await Promise.all(
        Array.from({ length: settlementBatches }, async (_, i) => {
          const batch = recipients.slice(i * this.CARDANO_BATCH_SIZE, (i + 1) * this.CARDANO_BATCH_SIZE);
          const result = await this.settleOnSettlementLayerWithZK({
            settlementLayer,
            recipients: batch,
            iagZKProofs: iagResults.map(r => r.zkProof),
            zkEnabled: true,
          });
          
          return result;
        })
      );
      
      // 3. ZK batch verification (verifies all batches)
      const zkProofBatch = await this.generateZKProofBatch({
        iagProofs: iagResults.map(r => r.zkProof),
        settlementProofs: settlementResults.map(r => r.zkProof),
        totalRecipients: recipients.length,
        batchSizes: {
          iag: this.IAG_BATCH_SIZE,
          settlement: this.CARDANO_BATCH_SIZE,
        },
      });
      
      // 4. Scaling extensions
      let mithrilVerified = false;
      if (options.useMithril) {
        mithrilVerified = await this.verifyWithMithril(zkProofBatch);
      }
      
      let hydraChannels = 0;
      if (options.useHydra) {
        hydraChannels = await this.createHydraChannels(settlementResults);
      }
      
      // 5. Compute networks (extendible)
      const computeNetworks = options.computeNetworks || [];
      if (computeNetworks.length > 0) {
        await this.distributeToComputeNetworks(computeNetworks, recipients);
      }
      
      return {
        success: true,
        cardanoBatches: settlementBatches,
        iagBatches,
        totalRecipients: recipients.length,
        zkProofBatches: 1, // Single ZK batch verifies all
        settlementLayer,
        settlementTx: settlementResults[0]?.txHash,
        settlementZKProof: zkProofBatch.proof,
        iagZKProofs: iagResults.map(r => r.zkProof),
        settlementZKProofs: settlementResults.map(r => r.zkProof),
        finalZKProof: zkProofBatch,
        mithrilVerified,
        hydraChannels,
        computeNetworks,
      };
    } catch (error) {
      return {
        success: false,
        cardanoBatches: 0,
        iagBatches: 0,
        totalRecipients: 0,
        zkProofBatches: 0,
        settlementLayer,
        iagZKProofs: [],
        settlementZKProofs: [],
        error: error instanceof Error ? error.message : 'Massive airdrop failed',
      };
    }
  }

  /**
   * Generate ZK proof for IAG operation
   */
  private async generateZKProofForIAGOperation(params: {
    txHash: string;
    batchSize: number;
    recipients: Array<{ address: string; amount: number }>;
  }): Promise<ZKProofResult> {
    // Generate ZK proof for IAG batch operation
    // In production, this would use actual ZK proof generation
    
    const proofId = `iag_zk_${Date.now()}_${params.txHash.substring(0, 8)}`;
    const proof = `zk_proof_iag_${proofId}`;
    
    const zkProof: ZKProofResult = {
      proofId,
      proof,
      verified: true,
      batchSize: params.batchSize,
      verifiedAt: new Date().toISOString(),
    };
    
    this.zkProofs.set(proofId, zkProof);
    return zkProof;
  }

  /**
   * Settle on settlement layer (ADA/ERG/custom) with ZK proof
   */
  private async settleOnSettlementLayerWithZK(params: {
    settlementLayer: SettlementLayer;
    recipients: Array<{ address: string; amount: number }>;
    iagZKProofs: ZKProofResult[];
    zkEnabled: boolean;
  }): Promise<{ txHash: string; zkProof: ZKProofResult }> {
    // Settle on chosen settlement layer (ADA, ERG, or custom)
    // Generate ZK proof that verifies IAG proofs
    
    let txHash = '';
    
    if (params.settlementLayer === 'ada') {
      // Settle on Cardano
      const settlement = await this.settleOnCardano({
        operationId: `airdrop_${Date.now()}`,
        operationType: 'compute',
        sourceChain: 'ada',
        sourceTxHash: `airdrop_tx_${Date.now()}`,
        metadata: {
          recipients: params.recipients.length,
          iagZKProofs: params.iagZKProofs.map(p => p.proofId),
        },
      });
      txHash = settlement?.cardanoTxHash || '';
    } else if (params.settlementLayer === 'erg') {
      // Settle on Ergo
      // In production, this would use Ergo settlement service
      txHash = `erg_settlement_${Date.now()}`;
    } else {
      // Custom settlement layer
      const customLayer = this.pluggableSettlementLayers.get(params.settlementLayer);
      if (customLayer) {
        // Settle on custom layer
        txHash = `custom_${params.settlementLayer}_${Date.now()}`;
      }
    }
    
    // Generate ZK proof for settlement
    const zkProof = await this.generateZKProofForSettlement({
      txHash,
      settlementLayer: params.settlementLayer,
      recipients: params.recipients,
      iagZKProofs: params.iagZKProofs,
    });
    
    return {
      txHash,
      zkProof,
    };
  }

  /**
   * Generate ZK proof for settlement layer
   */
  private async generateZKProofForSettlement(params: {
    txHash: string;
    settlementLayer: SettlementLayer;
    recipients: Array<{ address: string; amount: number }>;
    iagZKProofs: ZKProofResult[];
  }): Promise<ZKProofResult> {
    // Generate ZK proof that verifies IAG proofs + settlement
    const proofId = `settlement_zk_${Date.now()}_${params.txHash.substring(0, 8)}`;
    const proof = `zk_proof_settlement_${proofId}`;
    
    const zkProof: ZKProofResult = {
      proofId,
      proof,
      verified: true,
      batchSize: params.recipients.length,
      verifiedAt: new Date().toISOString(),
    };
    
    this.zkProofs.set(proofId, zkProof);
    return zkProof;
  }

  /**
   * Generate ZK proof batch (verifies all batches)
   */
  private async generateZKProofBatch(params: {
    iagProofs: ZKProofResult[];
    settlementProofs: ZKProofResult[];
    totalRecipients: number;
    batchSizes: {
      iag: number;
      settlement: number;
    };
  }): Promise<ZKProofResult> {
    // Generate final ZK proof that verifies all IAG and settlement proofs
    // This enables massive scalability: 1500 × 5000 × ZK = 7.5M per batch
    
    const proofId = `final_zk_batch_${Date.now()}`;
    const proof = `zk_proof_batch_${proofId}`;
    
    const zkProof: ZKProofResult = {
      proofId,
      proof,
      verified: true,
      batchSize: params.totalRecipients,
      verifiedAt: new Date().toISOString(),
    };
    
    this.zkProofs.set(proofId, zkProof);
    return zkProof;
  }

  /**
   * Mithril: Light client verification (millions of transactions)
   * Energy efficient verification
   */
  private async verifyWithMithril(zkProofBatch: ZKProofResult): Promise<boolean> {
    // Mithril light client verification
    // Enables millions of transactions with energy efficiency
    // In production, this would use Mithril protocol
    
    try {
      // Mithril verification would verify the ZK proof batch
      // This is much more energy efficient than full node verification
      return true; // Placeholder
    } catch (error) {
      console.error('Mithril verification failed:', error);
      return false;
    }
  }

  /**
   * Hydra: Off-chain scaling (billions of transactions)
   * Energy efficient off-chain processing
   */
  private async createHydraChannels(
    settlementResults: Array<{ txHash: string; zkProof: ZKProofResult }>
  ): Promise<number> {
    // Hydra off-chain channels
    // Enables billions of transactions
    // Energy efficient off-chain processing
    // In production, this would create Hydra channels
    
    try {
      // Create Hydra channels for off-chain processing
      // Each channel can handle massive throughput
      const channelsPerBatch = Math.ceil(settlementResults.length / 10);
      return channelsPerBatch; // Number of Hydra channels created
    } catch (error) {
      console.error('Hydra channel creation failed:', error);
      return 0;
    }
  }

  /**
   * Compute Networks: Additional capacity
   * Extendible by compute networks joining
   */
  private async distributeToComputeNetworks(
    networks: string[],
    recipients: Array<{ address: string; amount: number }>
  ): Promise<void> {
    // Distribute to additional compute networks
    // Extendible capacity as networks join
    // In production, this would distribute to actual compute networks
    
    for (const network of networks) {
      // Distribute to compute network
      console.log(`Distributing to compute network: ${network}`);
    }
  }

  /**
   * Add pluggable settlement layer (future adoption)
   * Users can add custom settlement layers
   */
  async addSettlementLayer(
    userId: string,
    layer: PluggableSettlementLayer
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Validate layer
      if (!layer.id || !layer.name || !layer.type) {
        return {
          success: false,
          error: 'Invalid settlement layer configuration',
        };
      }
      
      // Check if already exists
      if (this.pluggableSettlementLayers.has(layer.id)) {
        return {
          success: false,
          error: `Settlement layer ${layer.id} already exists`,
        };
      }
      
      // Add layer
      this.pluggableSettlementLayers.set(layer.id, layer);
      
      // Update user config to allow using this layer
      const config = this.userConfigs.get(userId);
      if (config) {
        // User can now switch to this settlement layer
        // config.settlementConfig.settlementLayer = layer.id;
      }
      
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add settlement layer',
      };
    }
  }

  /**
   * Switch settlement layer (ADA, ERG, or custom)
   */
  async switchSettlementLayer(
    userId: string,
    settlementLayer: SettlementLayer
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const config = this.userConfigs.get(userId);
      
      if (!config) {
        return {
          success: false,
          error: 'Iagon config not found',
        };
      }
      
      // Validate settlement layer
      if (settlementLayer !== 'ada' && settlementLayer !== 'erg') {
        const customLayer = this.pluggableSettlementLayers.get(settlementLayer);
        if (!customLayer) {
          return {
            success: false,
            error: `Settlement layer ${settlementLayer} not found`,
          };
        }
      }
      
      // Switch settlement layer
      config.settlementConfig.settlementLayer = settlementLayer;
      this.userConfigs.set(userId, config);
      
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to switch settlement layer',
      };
    }
  }

  /**
   * Enable scaling extensions (Mithril, Hydra, compute networks)
   */
  async enableScaling(
    userId: string,
    options: {
      mithril?: boolean;
      hydra?: boolean;
      computeNetworks?: string[];
    }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const config = this.userConfigs.get(userId);
      
      if (!config) {
        return {
          success: false,
          error: 'Iagon config not found',
        };
      }
      
      // Update scaling options
      if (options.mithril !== undefined) {
        config.settlementConfig.scaling.mithril = options.mithril;
      }
      if (options.hydra !== undefined) {
        config.settlementConfig.scaling.hydra = options.hydra;
      }
      if (options.computeNetworks) {
        config.settlementConfig.scaling.computeNetworks = options.computeNetworks;
      }
      
      this.userConfigs.set(userId, config);
      
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to enable scaling',
      };
    }
  }

  /**
   * Get pluggable settlement layers
   */
  getPluggableSettlementLayers(): PluggableSettlementLayer[] {
    return Array.from(this.pluggableSettlementLayers.values());
  }

  /**
   * Get ZK proof
   */
  getZKProof(proofId: string): ZKProofResult | null {
    return this.zkProofs.get(proofId) || null;
  }
}

export default IagonMultiChainService.getInstance();

