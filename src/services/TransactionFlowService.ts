/**
 * Transaction Flow Service
 * 
 * Follow flow of all transaction types
 * Take their model for own use
 * Optional royalties
 * No royalty encourages attaching to your branch of on-chain string
 * Can award/send directly to wallet (friend, message, donate)
 * Donate to specific dataset that triggered trade/interest
 * /ty command to send random loving symbol array in chat
 */

export interface TransactionFlow {
  flowId: string;
  transactionType: 'collateral' | 'bartering' | 'swap' | 'staking' | 'custom';
  modelId?: string; // Model used for this flow
  onChainString: string; // On-chain string tied to minted flow
  branchId?: string; // Branch of on-chain string
  royalties: {
    enabled: boolean;
    percentage: number;
    recipient: string;
  };
  canBypassRoyalties: boolean; // No royalty encourages attachment
  datasetTrigger?: string; // Dataset that triggered interest
  createdAt: Date;
  createdBy: string;
}

export interface FlowAward {
  flowId: string;
  fromWallet: string;
  toWallet: string;
  type: 'friend' | 'message' | 'donate'; // Removed 'thanks'
  amount?: number;
  message?: string;
  datasetDonation?: string; // Donate to specific dataset
  lovingSymbols?: string[]; // Random loving symbols for /ty command
  txHash?: string;
  createdAt: Date;
}

// Loving symbols array for /ty command
const LOVING_SYMBOLS = [
  '❤️', '💕', '💖', '💗', '💓', '💞', '💝', '💘', '💟', '💜',
  '💙', '💚', '💛', '🧡', '🤍', '🖤', '🤎', '💋', '😘', '😍',
  '🥰', '😻', '💑', '👫', '👭', '👬', '💏', '🌹', '🌺', '🌸',
  '🌻', '🌷', '🌼', '💐', '✨', '🌟', '⭐', '💫', '🌈', '🦄',
  '🎀', '🎁', '🎂', '🍰', '🍫', '🍬', '🍭', '🍯', '🥨', '🍪',
];

class TransactionFlowService {
  private static instance: TransactionFlowService;
  private flows: Map<string, TransactionFlow> = new Map(); // flowId -> TransactionFlow
  private awards: Map<string, FlowAward[]> = new Map(); // flowId -> FlowAward[]
  private flowBranches: Map<string, string[]> = new Map(); // onChainString -> branchIds[]

  private constructor() {}

  public static getInstance(): TransactionFlowService {
    if (!TransactionFlowService.instance) {
      TransactionFlowService.instance = new TransactionFlowService();
    }
    return TransactionFlowService.instance;
  }

  /**
   * Create transaction flow
   */
  async createFlow(params: {
    transactionType: TransactionFlow['transactionType'];
    modelId?: string;
    onChainString: string;
    branchId?: string;
    royalties?: {
      enabled: boolean;
      percentage: number;
      recipient: string;
    };
    canBypassRoyalties?: boolean;
    datasetTrigger?: string;
    createdBy: string;
  }): Promise<TransactionFlow> {
    const flowId = `flow_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const flow: TransactionFlow = {
      flowId,
      transactionType: params.transactionType,
      modelId: params.modelId,
      onChainString: params.onChainString,
      branchId: params.branchId,
      royalties: params.royalties || {
        enabled: false,
        percentage: 0,
        recipient: '',
      },
      canBypassRoyalties: params.canBypassRoyalties ?? true,
      datasetTrigger: params.datasetTrigger,
      createdAt: new Date(),
      createdBy: params.createdBy,
    };

    this.flows.set(flowId, flow);

    // Track branch
    if (params.branchId) {
      const branches = this.flowBranches.get(params.onChainString) || [];
      if (!branches.includes(params.branchId)) {
        branches.push(params.branchId);
        this.flowBranches.set(params.onChainString, branches);
      }
    }

    return flow;
  }

  /**
   * Send flow award (friend, message, donate)
   */
  async sendFlowAward(params: {
    flowId: string;
    fromWallet: string;
    toWallet: string;
    type: 'friend' | 'message' | 'donate';
    amount?: number;
    message?: string;
    datasetDonation?: string;
  }): Promise<FlowAward> {
    const flow = this.flows.get(params.flowId);
    if (!flow) {
      throw new Error('Flow not found');
    }

    const award: FlowAward = {
      flowId: params.flowId,
      fromWallet: params.fromWallet,
      toWallet: params.toWallet,
      type: params.type,
      amount: params.amount,
      message: params.message,
      datasetDonation: params.datasetDonation,
      createdAt: new Date(),
    };

    const awards = this.awards.get(params.flowId) || [];
    awards.push(award);
    this.awards.set(params.flowId, awards);

    return award;
  }

  /**
   * Generate /ty command response with random loving symbols
   */
  generateTyResponse(count: number = 5): string {
    const selectedSymbols: string[] = [];
    const availableSymbols = [...LOVING_SYMBOLS];

    for (let i = 0; i < Math.min(count, availableSymbols.length); i++) {
      const randomIndex = Math.floor(Math.random() * availableSymbols.length);
      selectedSymbols.push(availableSymbols[randomIndex]);
      availableSymbols.splice(randomIndex, 1);
    }

    return selectedSymbols.join(' ');
  }

  /**
   * Send /ty command (thanks with loving symbols)
   */
  async sendTyCommand(
    flowId: string,
    fromWallet: string,
    toWallet: string,
    symbolCount: number = 5
  ): Promise<FlowAward> {
    const lovingSymbols = this.generateTyResponse(symbolCount).split(' ');

    const award: FlowAward = {
      flowId,
      fromWallet,
      toWallet,
      type: 'message', // /ty is a message type
      message: `/ty ${lovingSymbols.join(' ')}`,
      lovingSymbols,
      createdAt: new Date(),
    };

    const awards = this.awards.get(flowId) || [];
    awards.push(award);
    this.awards.set(flowId, awards);

    return award;
  }

  /**
   * Use flow model (with optional royalties)
   */
  async useFlowModel(
    flowId: string,
    userWallet: string,
    bypassRoyalties: boolean = false
  ): Promise<{ success: boolean; royaltyAmount?: number; error?: string }> {
    const flow = this.flows.get(flowId);
    if (!flow) {
      return { success: false, error: 'Flow not found' };
    }

    if (!flow.modelId) {
      return { success: false, error: 'Flow has no model' };
    }

    // Check royalties
    if (flow.royalties.enabled && !bypassRoyalties && !flow.canBypassRoyalties) {
      // Calculate and pay royalty
      const royaltyAmount = 0; // Would calculate based on usage
      return { success: true, royaltyAmount };
    }

    // Can use without royalties if canBypassRoyalties is true
    return { success: true };
  }

  /**
   * Attach to flow branch (encouraged when no royalties)
   */
  async attachToBranch(
    onChainString: string,
    newBranchId: string,
    createdBy: string
  ): Promise<TransactionFlow> {
    const branches = this.flowBranches.get(onChainString) || [];
    if (!branches.includes(newBranchId)) {
      branches.push(newBranchId);
      this.flowBranches.set(onChainString, branches);
    }

    // Create new flow attached to branch
    return this.createFlow({
      transactionType: 'custom',
      onChainString,
      branchId: newBranchId,
      canBypassRoyalties: true, // No royalties encourages attachment
      createdBy,
    });
  }

  /**
   * Get flow
   */
  getFlow(flowId: string): TransactionFlow | null {
    return this.flows.get(flowId) || null;
  }

  /**
   * Get flows by on-chain string
   */
  getFlowsByOnChainString(onChainString: string): TransactionFlow[] {
    return Array.from(this.flows.values()).filter(
      f => f.onChainString === onChainString
    );
  }

  /**
   * Get flow branches
   */
  getFlowBranches(onChainString: string): string[] {
    return this.flowBranches.get(onChainString) || [];
  }

  /**
   * Get awards for flow
   */
  getFlowAwards(flowId: string): FlowAward[] {
    return this.awards.get(flowId) || [];
  }

  /**
   * Get awards received by wallet
   */
  getAwardsReceived(walletAddress: string): FlowAward[] {
    const allAwards: FlowAward[] = [];
    for (const awards of this.awards.values()) {
      allAwards.push(...awards.filter(a => a.toWallet === walletAddress));
    }
    return allAwards;
  }
}

export default TransactionFlowService.getInstance();

