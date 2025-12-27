/**
 * Showcase Service
 * 
 * Manages showcases:
 * - Trophies: Calendar slots (to be displayed in content slots) based on epoch (universal)
 * - Queues: Queue showcases (position in queue)
 * - Calendar: Meeting slots (people can charge for meetings on-chain)
 * - Loans: Loan showcases
 * 
 * People can bid on time showcases
 * Creative flows can automatically send mint button in chat on chain for someone that books to sign before meet
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import RealTimeEpochService from './RealTimeEpochService';

export interface TrophyShowcase {
  id: string;
  type: 'trophy';
  walletAddress: string;
  epoch: number;
  title: string;
  description?: string;
  slotTime: Date; // Calendar slot time
  contentSlotId?: string; // Content slot to display in
  mintedAt: Date;
  transactionHash?: string;
}

export interface QueueShowcase {
  id: string;
  type: 'queue';
  walletAddress: string;
  queueId: string;
  position: number;
  totalInQueue: number;
  estimatedWaitTime?: number; // Seconds
  createdAt: Date;
  transactionHash?: string;
}

export interface CalendarShowcase {
  id: string;
  type: 'calendar';
  walletAddress: string;
  title: string;
  description?: string;
  timeSlot: {
    start: Date;
    end: Date;
  };
  price: number; // Price in coins
  currency: string; // Coin symbol
  maxParticipants?: number;
  currentParticipants: number;
  requiresMint: boolean; // Whether mint button is sent in chat before meet
  mintButtonSent?: boolean;
  status: 'available' | 'booked' | 'completed' | 'cancelled';
  bookedBy?: string; // Wallet address of booker
  createdAt: Date;
  bookedAt?: Date;
  transactionHash?: string;
}

export interface LoanShowcase {
  id: string;
  type: 'loan';
  walletAddress: string;
  loanId: string;
  principal: number;
  currency: string;
  interestRate: number;
  term: number; // Days
  collateral?: {
    type: 'coin' | 'nft' | 'property';
    assetId: string;
    value: number;
  };
  status: 'available' | 'funded' | 'active' | 'repaid' | 'defaulted';
  createdAt: Date;
  transactionHash?: string;
}

export type Showcase = TrophyShowcase | QueueShowcase | CalendarShowcase | LoanShowcase;

export interface ShowcaseBid {
  id: string;
  showcaseId: string;
  bidderWallet: string;
  amount: number;
  currency: string;
  createdAt: Date;
  status: 'pending' | 'accepted' | 'rejected' | 'expired';
}

class ShowcaseService {
  private static instance: ShowcaseService;
  private readonly STORAGE_KEY_PREFIX = 'showcase_';
  private readonly BID_KEY_PREFIX = 'showcase_bid_';

  private constructor() {}

  public static getInstance(): ShowcaseService {
    if (!ShowcaseService.instance) {
      ShowcaseService.instance = new ShowcaseService();
    }
    return ShowcaseService.instance;
  }

  /**
   * Create trophy showcase
   */
  public async createTrophyShowcase(params: {
    walletAddress: string;
    title: string;
    description?: string;
    slotTime: Date;
    contentSlotId?: string;
  }): Promise<{
    success: boolean;
    showcaseId?: string;
    transactionHash?: string;
    error?: string;
  }> {
    try {
      const epochService = RealTimeEpochService.getInstance();
      const currentEpoch = epochService.getCurrentEpoch();

      const showcase: TrophyShowcase = {
        id: `trophy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'trophy',
        walletAddress: params.walletAddress,
        epoch: currentEpoch,
        title: params.title,
        description: params.description,
        slotTime: params.slotTime,
        contentSlotId: params.contentSlotId,
        mintedAt: new Date(),
      };

      // TODO: Mint on-chain
      // const mintResult = await this.mintShowcase(showcase);
      // showcase.transactionHash = mintResult.transactionHash;

      await this.saveShowcase(showcase);

      return {
        success: true,
        showcaseId: showcase.id,
        transactionHash: showcase.transactionHash,
      };
    } catch (error) {
      console.error('Error creating trophy showcase:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create trophy showcase',
      };
    }
  }

  /**
   * Create queue showcase
   */
  public async createQueueShowcase(params: {
    walletAddress: string;
    queueId: string;
    position: number;
    totalInQueue: number;
    estimatedWaitTime?: number;
  }): Promise<{
    success: boolean;
    showcaseId?: string;
    transactionHash?: string;
    error?: string;
  }> {
    try {
      const showcase: QueueShowcase = {
        id: `queue_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'queue',
        walletAddress: params.walletAddress,
        queueId: params.queueId,
        position: params.position,
        totalInQueue: params.totalInQueue,
        estimatedWaitTime: params.estimatedWaitTime,
        createdAt: new Date(),
      };

      // TODO: Mint on-chain
      await this.saveShowcase(showcase);

      return {
        success: true,
        showcaseId: showcase.id,
        transactionHash: showcase.transactionHash,
      };
    } catch (error) {
      console.error('Error creating queue showcase:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create queue showcase',
      };
    }
  }

  /**
   * Create calendar showcase (meeting slot)
   */
  public async createCalendarShowcase(params: {
    walletAddress: string;
    title: string;
    description?: string;
    timeSlot: { start: Date; end: Date };
    price: number;
    currency: string;
    maxParticipants?: number;
    requiresMint?: boolean;
  }): Promise<{
    success: boolean;
    showcaseId?: string;
    transactionHash?: string;
    error?: string;
  }> {
    try {
      const showcase: CalendarShowcase = {
        id: `calendar_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'calendar',
        walletAddress: params.walletAddress,
        title: params.title,
        description: params.description,
        timeSlot: params.timeSlot,
        price: params.price,
        currency: params.currency,
        maxParticipants: params.maxParticipants,
        currentParticipants: 0,
        requiresMint: params.requiresMint || false,
        status: 'available',
        createdAt: new Date(),
      };

      // TODO: Mint on-chain
      await this.saveShowcase(showcase);

      return {
        success: true,
        showcaseId: showcase.id,
        transactionHash: showcase.transactionHash,
      };
    } catch (error) {
      console.error('Error creating calendar showcase:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create calendar showcase',
      };
    }
  }

  /**
   * Book calendar showcase
   */
  public async bookCalendarShowcase(
    showcaseId: string,
    bookerWallet: string
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      const showcase = await this.getShowcase(showcaseId);
      if (!showcase || showcase.type !== 'calendar') {
        return { success: false, error: 'Showcase not found or invalid type' };
      }

      const calendarShowcase = showcase as CalendarShowcase;

      if (calendarShowcase.status !== 'available') {
        return { success: false, error: 'Showcase is not available' };
      }

      if (calendarShowcase.maxParticipants && calendarShowcase.currentParticipants >= calendarShowcase.maxParticipants) {
        return { success: false, error: 'Showcase is full' };
      }

      // Send mint button in chat if required
      if (calendarShowcase.requiresMint && !calendarShowcase.mintButtonSent) {
        await this.sendMintButtonInChat(showcaseId, bookerWallet);
        calendarShowcase.mintButtonSent = true;
      }

      calendarShowcase.bookedBy = bookerWallet;
      calendarShowcase.status = 'booked';
      calendarShowcase.bookedAt = new Date();
      calendarShowcase.currentParticipants += 1;

      await this.saveShowcase(calendarShowcase);

      return { success: true };
    } catch (error) {
      console.error('Error booking calendar showcase:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to book calendar showcase',
      };
    }
  }

  /**
   * Create loan showcase
   */
  public async createLoanShowcase(params: {
    walletAddress: string;
    loanId: string;
    principal: number;
    currency: string;
    interestRate: number;
    term: number;
    collateral?: {
      type: 'coin' | 'nft' | 'property';
      assetId: string;
      value: number;
    };
  }): Promise<{
    success: boolean;
    showcaseId?: string;
    transactionHash?: string;
    error?: string;
  }> {
    try {
      const showcase: LoanShowcase = {
        id: `loan_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        type: 'loan',
        walletAddress: params.walletAddress,
        loanId: params.loanId,
        principal: params.principal,
        currency: params.currency,
        interestRate: params.interestRate,
        term: params.term,
        collateral: params.collateral,
        status: 'available',
        createdAt: new Date(),
      };

      // TODO: Mint on-chain
      await this.saveShowcase(showcase);

      return {
        success: true,
        showcaseId: showcase.id,
        transactionHash: showcase.transactionHash,
      };
    } catch (error) {
      console.error('Error creating loan showcase:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create loan showcase',
      };
    }
  }

  /**
   * Place bid on showcase (for time showcases)
   */
  public async placeBid(params: {
    showcaseId: string;
    bidderWallet: string;
    amount: number;
    currency: string;
  }): Promise<{
    success: boolean;
    bidId?: string;
    error?: string;
  }> {
    try {
      const showcase = await this.getShowcase(params.showcaseId);
      if (!showcase) {
        return { success: false, error: 'Showcase not found' };
      }

      // Only calendar showcases support bidding
      if (showcase.type !== 'calendar') {
        return { success: false, error: 'Bidding only available for calendar showcases' };
      }

      const bid: ShowcaseBid = {
        id: `bid_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        showcaseId: params.showcaseId,
        bidderWallet: params.bidderWallet,
        amount: params.amount,
        currency: params.currency,
        createdAt: new Date(),
        status: 'pending',
      };

      await this.saveBid(bid);

      return {
        success: true,
        bidId: bid.id,
      };
    } catch (error) {
      console.error('Error placing bid:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to place bid',
      };
    }
  }

  /**
   * Send mint button in chat (for calendar bookings)
   */
  private async sendMintButtonInChat(
    showcaseId: string,
    bookerWallet: string
  ): Promise<void> {
    // TODO: Integrate with chat service to send mint button
    // Creative flows can automatically send the mint button in chat on chain
    console.log(`Sending mint button for showcase ${showcaseId} to ${bookerWallet}`);
  }

  /**
   * Get showcase
   */
  private async getShowcase(showcaseId: string): Promise<Showcase | null> {
    try {
      const key = `${this.STORAGE_KEY_PREFIX}${showcaseId}`;
      const data = await AsyncStorage.getItem(key);
      if (!data) return null;

      const showcase: Showcase = JSON.parse(data);
      
      // Convert dates based on type
      if (showcase.type === 'trophy') {
        (showcase as TrophyShowcase).slotTime = new Date((showcase as TrophyShowcase).slotTime);
        (showcase as TrophyShowcase).mintedAt = new Date((showcase as TrophyShowcase).mintedAt);
      } else if (showcase.type === 'calendar') {
        const cal = showcase as CalendarShowcase;
        cal.timeSlot.start = new Date(cal.timeSlot.start);
        cal.timeSlot.end = new Date(cal.timeSlot.end);
        cal.createdAt = new Date(cal.createdAt);
        if (cal.bookedAt) {
          cal.bookedAt = new Date(cal.bookedAt);
        }
      } else {
        showcase.createdAt = new Date(showcase.createdAt);
      }

      return showcase;
    } catch (error) {
      console.error('Error getting showcase:', error);
      return null;
    }
  }

  /**
   * Save showcase
   */
  private async saveShowcase(showcase: Showcase): Promise<void> {
    try {
      const key = `${this.STORAGE_KEY_PREFIX}${showcase.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(showcase));
    } catch (error) {
      console.error('Error saving showcase:', error);
    }
  }

  /**
   * Save bid
   */
  private async saveBid(bid: ShowcaseBid): Promise<void> {
    try {
      const key = `${this.BID_KEY_PREFIX}${bid.id}`;
      await AsyncStorage.setItem(key, JSON.stringify(bid));
    } catch (error) {
      console.error('Error saving bid:', error);
    }
  }

  /**
   * Get showcases for wallet
   */
  public async getWalletShowcases(walletAddress: string): Promise<Showcase[]> {
    // TODO: Implement fetching all showcases for wallet
    return [];
  }

  /**
   * Get showcases by type
   */
  public async getShowcasesByType(type: Showcase['type']): Promise<Showcase[]> {
    // TODO: Implement fetching showcases by type
    return [];
  }
}

export default ShowcaseService;





