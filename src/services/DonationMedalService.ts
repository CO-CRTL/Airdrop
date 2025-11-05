/**
 * Donation Medal Service
 * Tracks recipients (unique wallets sent to) and volume (USD value)
 * Medals have shapes (3-8 sides) based on recipient count
 * Colors based on volume using rainbow spectrum + special tiers
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import TaptoolsService from './TapToolsService';
import MultiChainWalletService from './MultiChainWalletService';
import WalletProviderService from './WalletProviderService';
import CurrencyService from './CurrencyService';

export type TransactionType = 
  | 'play' 
  | 'zap' 
  | 'checkin' 
  | 'donation' 
  | 'send' 
  | 'raid_task_create';

export type MedalColor = 
  | 'outline'      // $0-100 (no fill)
  | 'purple'       // $100-1,000
  | 'indigo'       // $1,000-10,000
  | 'blue'         // $10,000-100,000 (Cardano blue)
  | 'green'        // $100,000-1,000,000
  | 'yellow'       // $1,000,000-10,000,000
  | 'orange'       // $10,000,000-100,000,000
  | 'red'          // $100,000,000-1,000,000,000
  | 'gold'         // $1B-10B
  | 'diamond'      // $10B-100B (Baby blue)
  | 'royal';       // $100B-1T (Purple)

export type MedalShape = 
  | 'none' 
  | 'triangle'      // 3 sides
  | 'square'       // 4 sides
  | 'pentagon'     // 5 sides
  | 'hexagon'      // 6 sides
  | 'heptagon'     // 7 sides
  | 'octagon';     // 8 sides

export interface ChainBreakdown {
  chain: 'cardano' | 'ergo' | 'bitcoin' | 'ethereum' | 'solana' | 'other';
  transactionCount: number;
  totalVolumeUSD: number;
  currencyBreakdown: Record<string, number>; // Currency type -> amount
}

export interface TransactionMedal {
  userId: string;
  walletAddresses: string[]; // All connected wallets
  recipientCount: number; // Unique wallets sent to (across all chains)
  totalVolumeUSD: number; // Total USD value sent (aggregated from all sources)
  shape: MedalShape;
  sides: number;
  color: MedalColor;
  isMaxDecentralization: boolean; // 10M+ recipients
  lastTransactionDate: Date;
  transactionCount: number;
  chainBreakdown: ChainBreakdown[]; // Per-chain stats
  currencyBreakdown: Record<string, number>; // Currency type -> USD value
}

export interface TransactionRecord {
  id: string;
  userId: string;
  walletAddress: string;
  recipientAddress: string;
  type: TransactionType;
  amountUSD: number;
  // Multi-currency support
  amountADA?: number;
  amountERG?: number;
  amountBTC?: number;
  amountETH?: number;
  amountSOL?: number;
  amountUSDC?: number;
  amountUSDT?: number;
  amountPY?: number;
  amountCO?: number;
  currency: string; // Original currency type
  txHash: string;
  timestamp: Date;
  chain: 'cardano' | 'ergo' | 'bitcoin' | 'ethereum' | 'solana' | 'other';
}

const STORAGE_KEY = 'donation_medal_transactions';
const MEDAL_CACHE_KEY = 'donation_medal_cache';

class DonationMedalService {
  private static instance: DonationMedalService;
  private readonly MAX_DECENTRALIZATION = 10_000_000; // 10M recipients = MAX
  // Note: Transactions don't expire - on-chain is forever

  // Color thresholds (USD) - Updated per requirements
  private readonly COLOR_THRESHOLDS: Array<{ color: MedalColor; min: number; max: number }> = [
    { color: 'outline', min: 0, max: 100 },
    { color: 'purple', min: 100, max: 1_000 },
    { color: 'indigo', min: 1_000, max: 10_000 },
    { color: 'blue', min: 10_000, max: 100_000 },
    { color: 'green', min: 100_000, max: 1_000_000 },
    { color: 'yellow', min: 1_000_000, max: 10_000_000 },
    { color: 'orange', min: 10_000_000, max: 100_000_000 },
    { color: 'red', min: 100_000_000, max: 1_000_000_000 },
    { color: 'gold', min: 1_000_000_000, max: 10_000_000_000 }, // $1B-10B
    { color: 'diamond', min: 10_000_000_000, max: 100_000_000_000 }, // $10B-100B
    { color: 'royal', min: 100_000_000_000, max: 1_000_000_000_000 }, // $100B-1T
  ];

  private constructor() {}

  public static getInstance(): DonationMedalService {
    if (!DonationMedalService.instance) {
      DonationMedalService.instance = new DonationMedalService();
    }
    return DonationMedalService.instance;
  }

  /**
   * Calculate medal shape based on recipient count
   */
  private calculateMedalShape(recipientCount: number): {
    shape: MedalShape;
    sides: number;
    isMax: boolean;
  } {
    if (recipientCount === 0) {
      return { shape: 'none', sides: 0, isMax: false };
    }
    
    if (recipientCount < 1) {
      return { shape: 'triangle', sides: 3, isMax: false };
    }
    
    if (recipientCount < 10) {
      return { shape: 'square', sides: 4, isMax: false };
    }
    
    if (recipientCount < 100) {
      return { shape: 'pentagon', sides: 5, isMax: false };
    }
    
    if (recipientCount < 1_000) {
      return { shape: 'hexagon', sides: 6, isMax: false };
    }
    
    if (recipientCount < 10_000) {
      return { shape: 'heptagon', sides: 7, isMax: false };
    }
    
    if (recipientCount < this.MAX_DECENTRALIZATION) {
      return { shape: 'octagon', sides: 8, isMax: false };
    }
    
    // 10M+ = MAX Decentralization (Octagon with special styling)
    return { shape: 'octagon', sides: 8, isMax: true };
  }

  /**
   * Calculate medal color based on volume (USD)
   */
  private calculateMedalColor(volumeUSD: number): MedalColor {
    for (const threshold of this.COLOR_THRESHOLDS) {
      if (volumeUSD >= threshold.min && volumeUSD < threshold.max) {
        return threshold.color;
      }
    }
    // Default to royal for anything above 1T
    return 'royal';
  }

  /**
   * Get all transactions from ALL connected wallets (Proof of History)
   * On-chain is forever - no expiration
   */
  async getAllTransactions(userId: string): Promise<{
    recipients: Set<string>;
    totalVolumeUSD: number;
    transactionCount: number;
    transactions: TransactionRecord[];
    chainBreakdown: ChainBreakdown[];
    currencyBreakdown: Record<string, number>;
  }> {
    try {
      // Get all connected wallets for this user
      const walletAddresses = await this.getUserConnectedWallets(userId);
      
      if (walletAddresses.length === 0) {
        return {
          recipients: new Set(),
          totalVolumeUSD: 0,
          transactionCount: 0,
          transactions: [],
          chainBreakdown: [],
          currencyBreakdown: {},
        };
      }

      // Fetch transactions from all wallets and chains
      const allTransactions: TransactionRecord[] = [];
      
      for (const walletInfo of walletAddresses) {
        // Get stored transactions
        const stored = await this.getStoredTransactions(walletInfo.address);
        allTransactions.push(...stored);

        // Fetch on-chain transactions for each chain
        if (walletInfo.chains.includes('cardano')) {
          const cardanoTxs = await this.fetchOnChainTransactions(
            walletInfo.address,
            'cardano'
          );
          allTransactions.push(...cardanoTxs);
        }

        if (walletInfo.chains.includes('ergo')) {
          const ergoTxs = await this.fetchOnChainTransactions(
            walletInfo.address,
            'ergo'
          );
          allTransactions.push(...ergoTxs);
        }

        // Add other chains as needed (Bitcoin, Ethereum, Solana, etc.)
        // This would integrate with their respective blockchain services
      }

      // Deduplicate by txHash
      const uniqueTransactions = this.deduplicateTransactions(allTransactions);

      // Aggregate by chain and currency
      const chainBreakdown = this.aggregateByChain(uniqueTransactions);
      const currencyBreakdown = this.aggregateByCurrency(uniqueTransactions);

      // Calculate recipients (unique addresses sent to)
      const recipients = new Set<string>();
      let totalVolumeUSD = 0;
      
      for (const tx of uniqueTransactions) {
        if (tx.recipientAddress && !walletAddresses.some(w => w.address === tx.recipientAddress)) {
          recipients.add(tx.recipientAddress);
        }
        totalVolumeUSD += tx.amountUSD || 0;
      }

      return {
        recipients,
        totalVolumeUSD,
        transactionCount: uniqueTransactions.length,
        transactions: uniqueTransactions,
        chainBreakdown,
        currencyBreakdown,
      };
    } catch (error) {
      console.error('Error getting all transactions:', error);
      return {
        recipients: new Set(),
        totalVolumeUSD: 0,
        transactionCount: 0,
        transactions: [],
        chainBreakdown: [],
        currencyBreakdown: {},
      };
    }
  }

  /**
   * Get all connected wallets for user (Proof of History)
   */
  private async getUserConnectedWallets(userId: string): Promise<Array<{
    address: string;
    chains: Array<'cardano' | 'ergo' | 'bitcoin' | 'ethereum' | 'solana'>;
  }>> {
    try {
      const walletProvider = WalletProviderService.getInstance();
      const connectedWallets = await walletProvider.getConnectedWallets();
      
      // Also check MultiChainWalletService
      const multiChainWallet = await MultiChainWalletService.getInstance().getMultiChainWallet();
      
      const walletAddresses: Array<{
        address: string;
        chains: Array<'cardano' | 'ergo' | 'bitcoin' | 'ethereum' | 'solana'>;
      }> = [];

      // Add multi-chain wallet addresses
      if (multiChainWallet?.isConnected) {
        const chains: Array<'cardano' | 'ergo' | 'bitcoin' | 'ethereum' | 'solana'> = [];
        if (multiChainWallet.cardanoAddress) {
          walletAddresses.push({
            address: multiChainWallet.cardanoAddress,
            chains: ['cardano'],
          });
          chains.push('cardano');
        }
        if (multiChainWallet.ergoAddress) {
          walletAddresses.push({
            address: multiChainWallet.ergoAddress,
            chains: ['ergo'],
          });
          chains.push('ergo');
        }
        if (multiChainWallet.btcAddress) {
          walletAddresses.push({
            address: multiChainWallet.btcAddress,
            chains: ['bitcoin'],
          });
          chains.push('bitcoin');
        }
      }

      // Add other connected wallets
      for (const wallet of connectedWallets) {
        if (wallet.addresses.cardano) {
          walletAddresses.push({
            address: wallet.addresses.cardano,
            chains: ['cardano'],
          });
        }
        if (wallet.addresses.ethereum) {
          walletAddresses.push({
            address: wallet.addresses.ethereum,
            chains: ['ethereum'],
          });
        }
        if (wallet.addresses.solana) {
          walletAddresses.push({
            address: wallet.addresses.solana,
            chains: ['solana'],
          });
        }
      }

      return walletAddresses;
    } catch (error) {
      console.error('Error getting user connected wallets:', error);
      return [];
    }
  }

  /**
   * Aggregate transactions by chain
   */
  private aggregateByChain(transactions: TransactionRecord[]): ChainBreakdown[] {
    const chainMap = new Map<string, ChainBreakdown>();

    for (const tx of transactions) {
      const chain = tx.chain || 'other';
      let breakdown = chainMap.get(chain);
      
      if (!breakdown) {
        breakdown = {
          chain: chain as ChainBreakdown['chain'],
          transactionCount: 0,
          totalVolumeUSD: 0,
          currencyBreakdown: {},
        };
        chainMap.set(chain, breakdown);
      }

      breakdown.transactionCount++;
      breakdown.totalVolumeUSD += tx.amountUSD || 0;

      // Add to currency breakdown for this chain
      const currency = tx.currency || 'USD';
      breakdown.currencyBreakdown[currency] = 
        (breakdown.currencyBreakdown[currency] || 0) + (tx.amountUSD || 0);
    }

    return Array.from(chainMap.values());
  }

  /**
   * Aggregate transactions by currency (across all chains)
   */
  private aggregateByCurrency(transactions: TransactionRecord[]): Record<string, number> {
    const currencyMap: Record<string, number> = {};

    for (const tx of transactions) {
      const currency = tx.currency || 'USD';
      currencyMap[currency] = (currencyMap[currency] || 0) + (tx.amountUSD || 0);
    }

    return currencyMap;
  }

  /**
   * Fetch on-chain transactions (all time - no expiration)
   */
  private async fetchOnChainTransactions(
    walletAddress: string,
    chain: 'cardano' | 'ergo' | 'bitcoin' | 'ethereum' | 'solana' | 'other'
  ): Promise<TransactionRecord[]> {
    try {
      const currencyService = CurrencyService.getInstance();

      if (chain === 'cardano') {
        // Use TapTools to get ALL transactions (on-chain is forever)
        const taptools = TaptoolsService;
        const transactions = await taptools.getAddressTransactions(walletAddress, 10000); // Large limit
        
        // Get ADA price for USD conversion (aggregate from multiple sources)
        const adaPriceUSD = await this.getAggregatedPrice('ADA');

        return transactions.map(tx => ({
          id: `onchain_cardano_${tx.id}`,
          userId: '', // Will be set when recording
          walletAddress,
          recipientAddress: '', // Extract from transaction outputs
          type: 'send' as TransactionType,
          amountUSD: tx.adaAmount * adaPriceUSD,
          amountADA: tx.adaAmount,
          currency: 'ADA',
          txHash: tx.id,
          timestamp: new Date(tx.timestamp),
          chain: 'cardano',
        }));
      } else if (chain === 'ergo') {
        // ERGO transactions would go here
        // Similar pattern: fetch all transactions, convert to USD
        return [];
      } else if (chain === 'bitcoin') {
        // Bitcoin transactions
        return [];
      } else if (chain === 'ethereum') {
        // Ethereum transactions
        return [];
      } else if (chain === 'solana') {
        // Solana transactions
        return [];
      }

      return [];
    } catch (error) {
      console.error('Error fetching on-chain transactions:', error);
      return [];
    }
  }

  /**
   * Get aggregated price from multiple sources for accuracy
   */
  private async getAggregatedPrice(currency: string): Promise<number> {
    try {
      const currencyService = CurrencyService.getInstance();
      
      // Try multiple sources
      const prices: number[] = [];

      // Source 1: CurrencyService
      const rate = await currencyService.getCurrencyRate(currency);
      if (rate) prices.push(rate.rate);

      // Source 2: TapTools (for ADA)
      if (currency === 'ADA') {
        try {
          const taptools = TaptoolsService;
          const adaPrice = await taptools.getAdaPrice();
          if (adaPrice > 0) prices.push(adaPrice);
        } catch (e) {
          // Ignore
        }
      }

      // Source 3: CoinGecko, CoinMarketCap, etc. (would be added here)

      // Average the prices for accuracy
      if (prices.length > 0) {
        return prices.reduce((sum, p) => sum + p, 0) / prices.length;
      }

      // Fallback
      return 1.0;
    } catch (error) {
      console.error('Error getting aggregated price:', error);
      return 1.0;
    }
  }

  /**
   * Record a transaction (all currencies supported)
   */
  async recordTransaction(
    userId: string,
    walletAddress: string,
    recipientAddress: string,
    type: TransactionType,
    amountUSD: number,
    txHash: string,
    options?: {
      amountADA?: number;
      amountERG?: number;
      amountBTC?: number;
      amountETH?: number;
      amountSOL?: number;
      amountUSDC?: number;
      amountUSDT?: number;
      amountPY?: number;
      amountCO?: number;
      currency?: string;
      chain?: 'cardano' | 'ergo' | 'bitcoin' | 'ethereum' | 'solana' | 'other';
    }
  ): Promise<TransactionMedal> {
    try {
      const currency = options?.currency || 'USD';
      const chain = options?.chain || 'cardano';

      const transaction: TransactionRecord = {
        id: `tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        walletAddress,
        recipientAddress,
        type,
        amountUSD,
        amountADA: options?.amountADA,
        amountERG: options?.amountERG,
        amountBTC: options?.amountBTC,
        amountETH: options?.amountETH,
        amountSOL: options?.amountSOL,
        amountUSDC: options?.amountUSDC,
        amountUSDT: options?.amountUSDT,
        amountPY: options?.amountPY,
        amountCO: options?.amountCO,
        currency,
        txHash,
        timestamp: new Date(),
        chain,
      };

      // Store transaction (on-chain is forever)
      await this.storeTransaction(transaction);

      // Recalculate medal with all connected wallets
      return await this.calculateAndUpdateMedal(userId);
    } catch (error) {
      console.error('Error recording transaction:', error);
      throw error;
    }
  }

  /**
   * Calculate and update medal for user (all connected wallets)
   */
  async calculateAndUpdateMedal(userId: string): Promise<TransactionMedal> {
    const stats = await this.getAllTransactions(userId);
    const recipientCount = stats.recipients.size;
    const totalVolumeUSD = stats.totalVolumeUSD;

    const shapeData = this.calculateMedalShape(recipientCount);
    const color = this.calculateMedalColor(totalVolumeUSD);

    // Get all connected wallet addresses
    const walletAddresses = await this.getUserConnectedWallets(userId);
    const addresses = walletAddresses.map(w => w.address);

    // Find most recent transaction
    const lastTransaction = stats.transactions.length > 0
      ? stats.transactions.reduce((latest, tx) => 
          tx.timestamp > latest.timestamp ? tx : latest
        )
      : null;

    const medal: TransactionMedal = {
      userId,
      walletAddresses: addresses,
      recipientCount,
      totalVolumeUSD,
      shape: shapeData.shape,
      sides: shapeData.sides,
      color,
      isMaxDecentralization: shapeData.isMax,
      lastTransactionDate: lastTransaction?.timestamp || new Date(),
      transactionCount: stats.transactionCount,
      chainBreakdown: stats.chainBreakdown,
      currencyBreakdown: stats.currencyBreakdown,
    };

    // Cache medal
    await this.cacheMedal(userId, medal);

    return medal;
  }

  /**
   * Get current medal for user (all connected wallets)
   */
  async getCurrentMedal(userId: string): Promise<TransactionMedal | null> {
    try {
      // Try cache first
      const cached = await this.getCachedMedal(userId);
      if (cached) {
        // Always recalculate to ensure latest data (but cache is for performance)
        // Could add timestamp-based refresh logic here if needed
      }

      // Recalculate with all connected wallets
      return await this.calculateAndUpdateMedal(userId);
    } catch (error) {
      console.error('Error getting current medal:', error);
      return null;
    }
  }

  /**
   * Store transaction locally
   */
  private async storeTransaction(transaction: TransactionRecord): Promise<void> {
    try {
      const stored = await this.getStoredTransactions(transaction.walletAddress);
      stored.push(transaction);
      
      // Keep only last 1000 transactions per wallet
      const recent = stored.slice(-1000);
      
      await AsyncStorage.setItem(
        `${STORAGE_KEY}_${transaction.walletAddress}`,
        JSON.stringify(recent)
      );
    } catch (error) {
      console.error('Error storing transaction:', error);
    }
  }

  /**
   * Get stored transactions
   */
  private async getStoredTransactions(walletAddress: string): Promise<TransactionRecord[]> {
    try {
      const stored = await AsyncStorage.getItem(`${STORAGE_KEY}_${walletAddress}`);
      if (!stored) return [];
      
      const transactions = JSON.parse(stored);
      return transactions.map((tx: any) => ({
        ...tx,
        timestamp: new Date(tx.timestamp),
      }));
    } catch (error) {
      console.error('Error getting stored transactions:', error);
      return [];
    }
  }

  /**
   * Deduplicate transactions by txHash
   */
  private deduplicateTransactions(transactions: TransactionRecord[]): TransactionRecord[] {
    const seen = new Set<string>();
    return transactions.filter(tx => {
      if (seen.has(tx.txHash)) return false;
      seen.add(tx.txHash);
      return true;
    });
  }

  /**
   * Cache medal
   */
  private async cacheMedal(userId: string, medal: TransactionMedal): Promise<void> {
    try {
      await AsyncStorage.setItem(
        `${MEDAL_CACHE_KEY}_${userId}`,
        JSON.stringify(medal)
      );
    } catch (error) {
      console.error('Error caching medal:', error);
    }
  }

  /**
   * Get cached medal (no expiration - on-chain is forever)
   */
  private async getCachedMedal(userId: string): Promise<TransactionMedal | null> {
    try {
      const cached = await AsyncStorage.getItem(`${MEDAL_CACHE_KEY}_${userId}`);
      if (!cached) return null;
      
      const medal = JSON.parse(cached);
      return {
        ...medal,
        lastTransactionDate: new Date(medal.lastTransactionDate),
      };
    } catch (error) {
      console.error('Error getting cached medal:', error);
      return null;
    }
  }

  /**
   * Get color hex value for display
   */
  getColorHex(color: MedalColor, isDarkMode: boolean = false): string {
    const colors: Record<MedalColor, { light: string; dark: string }> = {
      outline: { light: 'transparent', dark: 'transparent' },
      purple: { light: '#9333EA', dark: '#A855F7' }, // Purple with hint for dark mode
      indigo: { light: '#4F46E5', dark: '#6366F1' },
      blue: { light: '#0033AD', dark: '#0047E5' }, // Cardano blue
      green: { light: '#10B981', dark: '#34D399' },
      yellow: { light: '#F59E0B', dark: '#FBBF24' },
      orange: { light: '#F97316', dark: '#FB923C' },
      red: { light: '#EF4444', dark: '#F87171' },
      gold: { light: '#FFD700', dark: '#FFED4E' },
      diamond: { light: '#87CEEB', dark: '#ADD8E6' }, // Baby blue
      royal: { light: '#7C3AED', dark: '#8B5CF6' }, // Purple
    };

    return isDarkMode ? colors[color].dark : colors[color].light;
  }

  /**
   * Get shape icon name for Ionicons
   */
  getShapeIconName(shape: MedalShape): string {
    const icons: Record<MedalShape, string> = {
      none: 'remove-circle-outline',
      triangle: 'triangle-outline',
      square: 'square-outline',
      pentagon: 'pentagon-outline',
      hexagon: 'hexagon-outline',
      heptagon: 'albums-outline', // Heptagon not in Ionicons, using albums as placeholder
      octagon: 'stop-outline', // Stop sign is octagon
    };
    return icons[shape];
  }
}

export default DonationMedalService.getInstance();

