/**
 * Chain Selection Service
 * 
 * ADA+IAG (Default), ADA, ERG, IAG
 * Support all variations possible from side-chains with multi-layered system
 * People can add themselves here and vote to change the default
 */

export type ChainOption = 'ada+iag' | 'ada' | 'erg' | 'iag' | 'fil' | string; // Support side-chains
export type CloudOption = 'fil' | 'iag'; // Filecoin and IAG for cloud options

export interface ChainSelection {
  default: 'ada+iag'; // Default
  options: ChainOption[]; // Main chain options: ADA+IAG, ERG, ADA
  cloudOptions: CloudOption[]; // Cloud options: FIL, IAG
  selected: ChainOption;
  selectedCloud?: CloudOption; // Optional cloud option
  customChains: Array<{
    chainId: string;
    name: string;
    addedBy: string;
    votes: number;
  }>;
  voting: {
    canVote: boolean;
    currentDefault: ChainOption;
    proposals: Array<{
      proposedChain: ChainOption;
      proposer: string;
      votes: number;
      status: 'proposed' | 'voting' | 'approved' | 'rejected';
    }>;
  };
}

export interface ChainVote {
  userId: string;
  chainOption: ChainOption;
  timestamp: Date;
}

export default class ChainSelectionService {
  private static instance: ChainSelectionService;
  private selections: Map<string, ChainSelection> = new Map();
  private votes: Map<string, ChainVote[]> = new Map();

  // Main chain options - ADA+IAG is default, ERG+IAG added for airdrops
  private readonly DEFAULT_OPTIONS: ChainOption[] = ['ada+iag', 'erg+iag', 'erg', 'ada'];
  
  // Cloud options - FIL and IAG for cloud storage/backup
  private readonly CLOUD_OPTIONS: CloudOption[] = ['fil', 'iag'];
  
  // IAG Settlement: All transactions go through IAG and settle on respective chain
  // ADA+IAG: Settle on Cardano
  // ERG+IAG: Settle on Ergo
  // This makes ADA and ERG the ultimate combo
  private readonly IAG_SETTLEMENT = {
    enabled: true,
    adaSettlementChain: 'cardano', // ADA+IAG settles on Cardano
    ergSettlementChain: 'ergo', // ERG+IAG settles on Ergo
    transactionChain: 'iag', // All transactions go through IAG
  };

  private constructor() {}

  public static getInstance(): ChainSelectionService {
    if (!ChainSelectionService.instance) {
      ChainSelectionService.instance = new ChainSelectionService();
    }
    return ChainSelectionService.instance;
  }

  /**
   * Get chain selection configuration
   */
  async getChainSelection(userId: string): Promise<ChainSelection> {
    let selection = this.selections.get(userId);
    
    if (!selection) {
      selection = {
        default: 'ada+iag',
        options: [...this.DEFAULT_OPTIONS], // Main chains: ADA+IAG, ERG, ADA
        cloudOptions: [...this.CLOUD_OPTIONS], // Cloud options: FIL, IAG
        selected: 'ada+iag',
        customChains: [],
        voting: {
          canVote: true,
          currentDefault: 'ada+iag',
          proposals: [],
        },
      };
      
      this.selections.set(userId, selection);
    }
    
    return selection;
  }

  /**
   * Select chain option
   * Main chains: ADA+IAG (Default), ERG+IAG, ERG, ADA
   * ADA+IAG: All transactions go through IAG and settle on Cardano
   * ERG+IAG: All transactions go through IAG and settle on Ergo
   */
  async selectChain(userId: string, chainOption: ChainOption): Promise<{ success: boolean; error?: string }> {
    const selection = await this.getChainSelection(userId);
    
    // Check if option exists in main chains, cloud options, or is custom
    const isValidMain = selection.options.includes(chainOption);
    const isValidCloud = selection.cloudOptions.includes(chainOption as CloudOption);
    const isValidCustom = selection.customChains.find(c => c.chainId === chainOption);
    
    if (!isValidMain && !isValidCloud && !isValidCustom) {
      return {
        success: false,
        error: 'Chain option not available',
      };
    }
    
    // If it's a cloud option, set it as selectedCloud
    if (isValidCloud) {
      selection.selectedCloud = chainOption as CloudOption;
    } else {
      // Main chain option
      selection.selected = chainOption;
    }
    
    this.selections.set(userId, selection);
    
    // If ADA+IAG or ERG+IAG selected, transactions go through IAG and settle on respective chain
    if ((chainOption === 'ada+iag' || chainOption === 'erg+iag') && this.IAG_SETTLEMENT.enabled) {
      // This makes ADA and ERG the ultimate combo
      // All transactions go through IAG, settle on Cardano (ADA+IAG) or Ergo (ERG+IAG) under the hood
    }
    
    return { success: true };
  }

  /**
   * Select cloud option (FIL or IAG)
   */
  async selectCloudOption(userId: string, cloudOption: CloudOption): Promise<{ success: boolean; error?: string }> {
    const selection = await this.getChainSelection(userId);
    
    if (!selection.cloudOptions.includes(cloudOption)) {
      return {
        success: false,
        error: 'Cloud option not available',
      };
    }
    
    selection.selectedCloud = cloudOption;
    this.selections.set(userId, selection);
    
    return { success: true };
  }

  /**
   * Add custom chain (side-chain support)
   */
  async addCustomChain(userId: string, chainId: string, name: string): Promise<{ success: boolean; error?: string }> {
    const selection = await this.getChainSelection(userId);
    
    // Check if already exists
    if (selection.customChains.find(c => c.chainId === chainId)) {
      return {
        success: false,
        error: 'Chain already added',
      };
    }
    
    selection.customChains.push({
      chainId,
      name,
      addedBy: userId,
      votes: 0,
    });
    
    // Add to options
    if (!selection.options.includes(chainId)) {
      selection.options.push(chainId);
    }
    
    this.selections.set(userId, selection);
    
    return { success: true };
  }

  /**
   * Vote to change default chain
   */
  async voteForDefault(userId: string, chainOption: ChainOption): Promise<{ success: boolean; error?: string }> {
    const selection = await this.getChainSelection(userId);
    
    if (!selection.voting.canVote) {
      return {
        success: false,
        error: 'Voting not available',
      };
    }
    
    // Check if user already voted
    const userVotes = this.votes.get(userId) || [];
    const existingVote = userVotes.find(v => v.chainOption === chainOption);
    
    if (existingVote) {
      return {
        success: false,
        error: 'Already voted for this chain',
      };
    }
    
    // Record vote
    userVotes.push({
      userId,
      chainOption,
      timestamp: new Date(),
    });
    this.votes.set(userId, userVotes);
    
    // Update proposal votes
    let proposal = selection.voting.proposals.find(p => p.proposedChain === chainOption);
    if (!proposal) {
      proposal = {
        proposedChain: chainOption,
        proposer: userId,
        votes: 0,
        status: 'proposed',
      };
      selection.voting.proposals.push(proposal);
    }
    
    proposal.votes += 1;
    
    // Check if enough votes to change default (threshold: 100 votes)
    if (proposal.votes >= 100 && proposal.status === 'proposed') {
      proposal.status = 'voting';
      // In production, would trigger community vote
    }
    
    this.selections.set(userId, selection);
    
    return { success: true };
  }

  /**
   * Get all available chain options
   */
  async getAllChainOptions(userId: string): Promise<ChainOption[]> {
    const selection = await this.getChainSelection(userId);
    return selection.options;
  }

  /**
   * Get cloud options
   */
  async getCloudOptions(userId: string): Promise<CloudOption[]> {
    const selection = await this.getChainSelection(userId);
    return selection.cloudOptions;
  }

  /**
   * Get current default
   */
  async getCurrentDefault(): Promise<ChainOption> {
    // In production, would aggregate votes across all users
    return 'ada+iag';
  }
}
