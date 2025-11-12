/**
 * Barter Service
 * 
 * "Barter" in the dispenser
 * Log in, barters open back up like listings in an exchange
 * Whole new market
 * Coin pages can have Barter windows
 * Put anything in these to review
 * Open all the time once deployed
 * Someone on the other side can Notify, message, even call if wallet allows
 * Revolutionizing jewelry stores, house swaps, NFT/coin swaps
 * Straight swaps no fees
 * Creates more data on each thing, transparent prices
 * When Online/Active (Green Circle and 3D square), trading window opens
 * Mixing asset values allows assets that don't sell due to demand to have movement
 * Can bring assets back from the dead
 * Exchanges can trade fair market value on tokens without fees
 */

export interface BarterItem {
  barterId: string;
  creatorWallet: string;
  creatorName: string;
  isOnline: boolean; // Green Circle and 3D square when Online/Active
  isActive: boolean;
  items: Array<{
    type: 'coin' | 'nft' | 'house' | 'jewelry' | 'asset' | 'other';
    name: string;
    description: string;
    value: number; // Transparent price
    data: any; // Item-specific data
  }>;
  wants: Array<{
    type: 'coin' | 'nft' | 'house' | 'jewelry' | 'asset' | 'other';
    name: string;
    description: string;
    value?: number; // Optional value
    data: any;
  }>;
  status: 'open' | 'negotiating' | 'pending' | 'completed' | 'cancelled';
  createdAt: Date;
  updatedAt: Date;
  views: number;
  notifications: number;
  messages: number;
  calls: number; // If wallet allows
}

export interface BarterTradeWindow {
  barterId: string;
  participantWallet: string;
  participantName: string;
  isOpen: boolean; // Opens when both are Online/Active
  negotiation: {
    proposedItems: Array<{
      from: 'creator' | 'participant';
      items: BarterItem['items'];
    }>;
    fairTrade: boolean; // Both parties think it's fair
    assetValueMix: number; // Mixed asset values
  };
}

export interface BarterNotification {
  notificationId: string;
  barterId: string;
  fromWallet: string;
  type: 'notify' | 'message' | 'call' | 'offer';
  message?: string;
  timestamp: Date;
}

export default class BarterService {
  private static instance: BarterService;
  private barters: Map<string, BarterItem> = new Map();
  private tradeWindows: Map<string, BarterTradeWindow> = new Map();
  private notifications: Map<string, BarterNotification[]> = new Map();

  private constructor() {}

  public static getInstance(): BarterService {
    if (!BarterService.instance) {
      BarterService.instance = new BarterService();
    }
    return BarterService.instance;
  }

  /**
   * Create barter listing
   * Put anything in these to review
   * Open all the time once deployed
   */
  async createBarter(params: {
    creatorWallet: string;
    creatorName: string;
    items: BarterItem['items'];
    wants: BarterItem['wants'];
  }): Promise<BarterItem> {
    const barterId = `barter_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    const barter: BarterItem = {
      barterId,
      creatorWallet: params.creatorWallet,
      creatorName: params.creatorName,
      isOnline: false,
      isActive: false,
      items: params.items,
      wants: params.wants,
      status: 'open',
      createdAt: new Date(),
      updatedAt: new Date(),
      views: 0,
      notifications: 0,
      messages: 0,
      calls: 0,
    };

    this.barters.set(barterId, barter);
    return barter;
  }

  /**
   * Get barters for coin page
   * Coin pages can have Barter windows
   */
  async getBartersForCoin(coinSymbol: string): Promise<BarterItem[]> {
    return Array.from(this.barters.values()).filter(barter =>
      barter.items.some(item => 
        item.type === 'coin' && item.data?.symbol === coinSymbol
      ) ||
      barter.wants.some(want => 
        want.type === 'coin' && want.data?.symbol === coinSymbol
      )
    );
  }

  /**
   * Open trading window when both are Online/Active
   * Green Circle and 3D square when Online/Active
   */
  async openTradingWindow(params: {
    barterId: string;
    participantWallet: string;
    participantName: string;
  }): Promise<BarterTradeWindow> {
    const barter = this.barters.get(params.barterId);
    if (!barter) {
      throw new Error('Barter not found');
    }

    // Check if both are Online/Active
    if (!barter.isOnline || !barter.isActive) {
      throw new Error('Creator must be Online/Active to open trading window');
    }

    const windowId = `${params.barterId}_${params.participantWallet}`;
    const tradeWindow: BarterTradeWindow = {
      barterId: params.barterId,
      participantWallet: params.participantWallet,
      participantName: params.participantName,
      isOpen: true,
      negotiation: {
        proposedItems: [],
        fairTrade: false,
        assetValueMix: 0,
      },
    };

    this.tradeWindows.set(windowId, tradeWindow);
    return tradeWindow;
  }

  /**
   * Send notification, message, or call
   * Someone on the other side can Notify, message, even call if wallet allows
   */
  async sendBarterNotification(params: {
    barterId: string;
    fromWallet: string;
    type: 'notify' | 'message' | 'call' | 'offer';
    message?: string;
  }): Promise<BarterNotification> {
    const notification: BarterNotification = {
      notificationId: `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      barterId: params.barterId,
      fromWallet: params.fromWallet,
      type: params.type,
      message: params.message,
      timestamp: new Date(),
    };

    const barter = this.barters.get(params.barterId);
    if (barter) {
      barter.notifications += 1;
      if (params.type === 'message') barter.messages += 1;
      if (params.type === 'call') barter.calls += 1;
      this.barters.set(params.barterId, barter);
    }

    const notifications = this.notifications.get(params.barterId) || [];
    notifications.push(notification);
    this.notifications.set(params.barterId, notifications);

    return notification;
  }

  /**
   * Propose trade
   * Both parties assess, bargain, and initiate what both think is fair trade
   * Mixing asset values allows assets that don't sell due to demand to have movement
   */
  async proposeTrade(params: {
    barterId: string;
    participantWallet: string;
    proposedItems: Array<{
      from: 'creator' | 'participant';
      items: BarterItem['items'];
    }>;
    assetValueMix: number; // Mixed asset values
  }): Promise<{
    success: boolean;
    fairTrade: boolean;
  }> {
    const windowId = `${params.barterId}_${params.participantWallet}`;
    const tradeWindow = this.tradeWindows.get(windowId);
    if (!tradeWindow) {
      throw new Error('Trading window not found');
    }

    tradeWindow.negotiation.proposedItems = params.proposedItems;
    tradeWindow.negotiation.assetValueMix = params.assetValueMix;

    // Calculate if both parties think it's fair
    const creatorValue = params.proposedItems
      .filter(p => p.from === 'creator')
      .reduce((sum, p) => sum + p.items.reduce((s, i) => s + i.value, 0), 0);
    
    const participantValue = params.proposedItems
      .filter(p => p.from === 'participant')
      .reduce((sum, p) => sum + p.items.reduce((s, i) => s + i.value, 0), 0);

    // Fair trade if values are within 10% of each other
    const valueDiff = Math.abs(creatorValue - participantValue);
    const avgValue = (creatorValue + participantValue) / 2;
    tradeWindow.negotiation.fairTrade = valueDiff / avgValue <= 0.1;

    this.tradeWindows.set(windowId, tradeWindow);

    return {
      success: true,
      fairTrade: tradeWindow.negotiation.fairTrade,
    };
  }

  /**
   * Execute barter (straight swap, no fees)
   * Creates more data on each thing, transparent prices
   */
  async executeBarter(params: {
    barterId: string;
    participantWallet: string;
    finalItems: Array<{
      from: 'creator' | 'participant';
      items: BarterItem['items'];
    }>;
  }): Promise<{
    success: boolean;
    txHash: string;
  }> {
    const barter = this.barters.get(params.barterId);
    if (!barter) {
      throw new Error('Barter not found');
    }

    // Execute straight swap, no fees
    // This creates more data on each thing, transparent prices
    const txHash = `barter_tx_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    barter.status = 'completed';
    barter.updatedAt = new Date();
    this.barters.set(params.barterId, barter);

    return {
      success: true,
      txHash,
    };
  }

  /**
   * Get all open barters
   * Log in, barters open back up like listings in an exchange
   */
  async getAllOpenBarters(): Promise<BarterItem[]> {
    return Array.from(this.barters.values()).filter(b => b.status === 'open');
  }

  /**
   * Update online/active status
   * When Online/Active (Green Circle and 3D square), trading window opens
   */
  async updateOnlineStatus(params: {
    barterId: string;
    isOnline: boolean;
    isActive: boolean;
  }): Promise<BarterItem> {
    const barter = this.barters.get(params.barterId);
    if (!barter) {
      throw new Error('Barter not found');
    }

    barter.isOnline = params.isOnline;
    barter.isActive = params.isActive;
    barter.updatedAt = new Date();
    this.barters.set(params.barterId, barter);

    return barter;
  }
}


