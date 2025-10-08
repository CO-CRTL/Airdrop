import { client } from '../aws-config';

export interface BTCAirdrop {
  id: string;
  userId: string;
  btcAmount: number;
  adaEquivalent: number;
  status: 'pending' | 'completed' | 'failed';
  createdAt: string;
  completedAt?: string;
  transactionHash?: string;
  cardanoAddress: string;
  btcAddress?: string;
}

export interface BTCHolding {
  address: string;
  balance: number;
  unspentOutputs: Array<{
    txid: string;
    vout: number;
    value: number;
    scriptPubKey: string;
  }>;
}

export default class BTCAirdropService {
  private static instance: BTCAirdropService;
  private readonly BTC_NETWORK = 'testnet'; // Use testnet for development
  private readonly BTC_API_BASE = 'https://api.blockcypher.com/v1/btc/test3';

  private constructor() {}

  public static getInstance(): BTCAirdropService {
    if (!BTCAirdropService.instance) {
      BTCAirdropService.instance = new BTCAirdropService();
    }
    return BTCAirdropService.instance;
  }

  /**
   * Create a new BTC airdrop for a user
   */
  public async createBTCAirdrop(
    userId: string,
    btcAmount: number,
    cardanoAddress: string,
    btcAddress?: string
  ): Promise<BTCAirdrop> {
    try {
      // Get current BTC price to calculate ADA equivalent
      const btcPrice = await this.getBTCPrice();
      const adaPrice = await this.getADAPrice();
      const adaEquivalent = (btcAmount * btcPrice) / adaPrice;

      const airdrop: BTCAirdrop = {
        id: `btc_airdrop_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        btcAmount,
        adaEquivalent,
        status: 'pending',
        createdAt: new Date().toISOString(),
        cardanoAddress,
        btcAddress
      };

      // Store in database
      await client.models.BTCAirdrop.create(airdrop);

      return airdrop;
    } catch (error) {
      console.error('Error creating BTC airdrop:', error);
      throw new Error('Failed to create BTC airdrop');
    }
  }

  /**
   * Get user's BTC airdrops
   */
  public async getUserBTCAirdrops(userId: string): Promise<BTCAirdrop[]> {
    try {
      const { data: airdrops } = await client.models.BTCAirdrop.list({
        filter: { userId }
      });

      return airdrops || [];
    } catch (error) {
      console.error('Error fetching user BTC airdrops:', error);
      return [];
    }
  }

  /**
   * Get total BTC airdrops to be dispensed
   */
  public async getTotalAirdropsToDispense(): Promise<{
    totalBTC: number;
    totalADA: number;
    pendingCount: number;
  }> {
    try {
      const { data: pendingAirdrops } = await client.models.BTCAirdrop.list({
        filter: { status: 'pending' }
      });

      const totalBTC = pendingAirdrops?.reduce((sum, airdrop) => sum + airdrop.btcAmount, 0) || 0;
      const totalADA = pendingAirdrops?.reduce((sum, airdrop) => sum + airdrop.adaEquivalent, 0) || 0;
      const pendingCount = pendingAirdrops?.length || 0;

      return {
        totalBTC,
        totalADA,
        pendingCount
      };
    } catch (error) {
      console.error('Error calculating total airdrops to dispense:', error);
      return {
        totalBTC: 0,
        totalADA: 0,
        pendingCount: 0
      };
    }
  }

  /**
   * Get recent BTC airdrop orders
   */
  public async getRecentBTCOrders(limit: number = 10): Promise<BTCAirdrop[]> {
    try {
      const { data: orders } = await client.models.BTCAirdrop.list({
        limit,
        sortDirection: 'DESC'
      });

      return orders || [];
    } catch (error) {
      console.error('Error fetching recent BTC orders:', error);
      return [];
    }
  }

  /**
   * Check BTC address balance
   */
  public async checkBTCBalance(address: string): Promise<BTCHolding> {
    try {
      const response = await fetch(`${this.BTC_API_BASE}/addrs/${address}/balance`);
      const data = await response.json();

      return {
        address,
        balance: data.balance / 100000000, // Convert satoshis to BTC
        unspentOutputs: data.txrefs || []
      };
    } catch (error) {
      console.error('Error checking BTC balance:', error);
      return {
        address,
        balance: 0,
        unspentOutputs: []
      };
    }
  }

  /**
   * Process BTC airdrop completion
   */
  public async completeBTCAirdrop(
    airdropId: string,
    transactionHash: string
  ): Promise<boolean> {
    try {
      await client.models.BTCAirdrop.update({
        id: airdropId,
        status: 'completed',
        completedAt: new Date().toISOString(),
        transactionHash
      });

      return true;
    } catch (error) {
      console.error('Error completing BTC airdrop:', error);
      return false;
    }
  }

  /**
   * Get BTC price in USD
   */
  private async getBTCPrice(): Promise<number> {
    try {
      const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin&vs_currencies=usd');
      const data = await response.json();
      return data.bitcoin.usd;
    } catch (error) {
      console.error('Error fetching BTC price:', error);
      return 50000; // Fallback price
    }
  }

  /**
   * Get ADA price in USD
   */
  private async getADAPrice(): Promise<number> {
    try {
      const response = await fetch('https://api.coingecko.com/api/v3/simple/price?ids=cardano&vs_currencies=usd');
      const data = await response.json();
      return data.cardano.usd;
    } catch (error) {
      console.error('Error fetching ADA price:', error);
      return 0.5; // Fallback price
    }
  }

  /**
   * Validate BTC address
   */
  public validateBTCAddress(address: string): boolean {
    // Basic BTC address validation
    const btcRegex = /^[13][a-km-zA-HJ-NP-Z1-9]{25,34}$|^bc1[a-z0-9]{39,59}$/;
    return btcRegex.test(address);
  }

  /**
   * Get BTC network info
   */
  public async getBTCNetworkInfo(): Promise<{
    network: string;
    blockHeight: number;
    difficulty: number;
  }> {
    try {
      const response = await fetch(`${this.BTC_API_BASE}/`);
      const data = await response.json();

      return {
        network: data.name,
        blockHeight: data.height,
        difficulty: data.difficulty
      };
    } catch (error) {
      console.error('Error fetching BTC network info:', error);
      return {
        network: 'testnet',
        blockHeight: 0,
        difficulty: 0
      };
    }
  }
}

export default BTCAirdropService.getInstance();
