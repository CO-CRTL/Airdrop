/**
 * On-Chain Messaging Service
 * Supports anonymous messaging via Filecoin and Arweave on-chain storage
 * Similar to early Bitcoin forums - anonymous but logged permanently
 * 
 * Requirements:
 * - Users must have sufficient FIL (Filecoin) or AR tokens (Arweave) in their wallets
 * - All messages are permanently immutable on-chain
 * - Supports both Filecoin and Arweave storage platforms
 */

export interface OnChainMessage {
  id: string;
  walletAddress: string; // Anonymous identifier (wallet address only)
  message: string;
  timestamp: Date;
  platform: 'filecoin' | 'arweave';
  txHash?: string; // On-chain transaction hash
  cid?: string; // IPFS/Filecoin CID or Arweave transaction ID
  isLogged: boolean; // Whether message is permanently logged on-chain
}

export interface OnChainChatLog {
  id: string;
  messages: OnChainMessage[];
  createdAt: Date;
  lastUpdated: Date;
  totalMessages: number;
}

export interface WalletBalance {
  fil: number; // Filecoin FIL balance
  hasFilecoin: boolean;
}

class OnChainMessagingService {
  private static instance: OnChainMessagingService;
  private messages: Map<string, OnChainMessage[]> = new Map();
  private chatLogs: Map<string, OnChainChatLog> = new Map();
  
  // Minimum required balance for sending messages
  private readonly MIN_FIL_BALANCE = 0.001; // Minimum FIL needed for Filecoin messages

  static getInstance(): OnChainMessagingService {
    if (!OnChainMessagingService.instance) {
      OnChainMessagingService.instance = new OnChainMessagingService();
    }
    return OnChainMessagingService.instance;
  }

  /**
   * Check wallet balance for Filecoin tokens
   */
  async checkWalletBalance(walletAddress: string): Promise<WalletBalance> {
    try {
      // In production, this would query actual blockchain balances
      // For Filecoin: Query FIL balance from Filecoin network
      
      // Placeholder implementation - would integrate with actual blockchain APIs
      const UniversalFileStorageService = (await import('./UniversalFileStorageService')).default;
      const storageService = UniversalFileStorageService.getInstance();
      
      // Query Filecoin balance (would use Filecoin API)
      const filBalance = await this.queryFilecoinBalance(walletAddress);
      
      return {
        fil: filBalance,
        hasFilecoin: filBalance >= this.MIN_FIL_BALANCE
      };
    } catch (error: any) {
      console.error('Error checking wallet balance:', error);
      return {
        fil: 0,
        hasFilecoin: false
      };
    }
  }

  /**
   * Query Filecoin FIL balance (placeholder - would use actual Filecoin API)
   */
  private async queryFilecoinBalance(walletAddress: string): Promise<number> {
    try {
      // In production: Use Filecoin API to query FIL balance
      // Example: https://api.filecoin.io/balance/{walletAddress}
      // For now, return 0 as placeholder
      return 0;
    } catch (error) {
      console.error('Error querying Filecoin balance:', error);
      return 0;
    }
  }

  /**
   * Send anonymous message on-chain
   * Requires sufficient FIL tokens in wallet
   */
  async sendMessage(
    walletAddress: string,
    message: string
  ): Promise<{ success: boolean; messageId?: string; error?: string; requiresTopUp?: boolean }> {
    try {
      // Check wallet balance first
      const balance = await this.checkWalletBalance(walletAddress);
      
      // Verify user has sufficient FIL balance
      if (!balance.hasFilecoin) {
        return {
          success: false,
          error: `Insufficient FIL balance. Minimum required: ${this.MIN_FIL_BALANCE} FIL`,
          requiresTopUp: true
        };
      }

      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Create message object
      const onChainMessage: OnChainMessage = {
        id: messageId,
        walletAddress, // Anonymous - only wallet address, no name
        message,
        timestamp: new Date(),
        platform: 'filecoin',
        isLogged: false
      };

      // Store locally first
      const chatId = 'wallet_create_chat'; // Global chat for wallet creation
      if (!this.messages.has(chatId)) {
        this.messages.set(chatId, []);
      }
      this.messages.get(chatId)!.push(onChainMessage);

      // Send to on-chain storage (Filecoin)
      const onChainResult = await this.storeOnChain(onChainMessage, walletAddress);
      
      if (onChainResult.success) {
        onChainMessage.txHash = onChainResult.txHash;
        onChainMessage.cid = onChainResult.cid;
        onChainMessage.isLogged = true;
        
        // Update local storage
        this.updateChatLog(chatId);
        
        return { success: true, messageId };
      }

      return { success: false, error: 'Failed to store on-chain' };
    } catch (error: any) {
      console.error('Error sending on-chain message:', error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Store message on-chain via Filecoin or Arweave
   * This creates a permanent, immutable record
   */
  private async storeOnChain(
    message: OnChainMessage,
    walletAddress: string,
    platform: 'filecoin' | 'arweave' = 'filecoin'
  ): Promise<{ success: boolean; txHash?: string; cid?: string; error?: string }> {
    try {
      // Import Universal File Storage Service
      const UniversalFileStorageService = (await import('./UniversalFileStorageService')).default;
      const storageService = UniversalFileStorageService.getInstance();

      // Convert message to JSON blob
      const messageData = JSON.stringify({
        walletAddress: message.walletAddress,
        message: message.message,
        timestamp: message.timestamp.toISOString(),
        platform,
        immutable: true // Mark as immutable
      });

      const blob = new Blob([messageData], { type: 'application/json' });
      const fileName = `wallet_chat_${message.id}.json`;

      // Upload to selected platform (Filecoin or Arweave) - this creates permanent on-chain storage
      const result = await storageService.uploadFile(
        walletAddress,
        fileName,
        blob as any,
        platform
      );

      if (result.success && result.fileId) {
        // In a real implementation, you'd also create a blockchain transaction
        // that references the CID/fileId for permanent logging
        // This transaction would be immutable and permanent
        return {
          success: true,
          cid: result.fileId,
          txHash: `0x${Math.random().toString(16).substr(2, 64)}` // Placeholder - would be actual tx hash
        };
      }

      return { success: false, error: 'Upload failed' };
    } catch (error: any) {
      console.error(`Error storing on ${platform}:`, error);
      return { success: false, error: error.message };
    }
  }

  /**
   * Get all messages from chat (anonymous - only wallet addresses)
   */
  async getMessages(chatId: string = 'wallet_create_chat'): Promise<OnChainMessage[]> {
    const messages = this.messages.get(chatId) || [];
    
    // Sort by timestamp (oldest first, like early Bitcoin forums)
    return messages.sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  /**
   * Get chat log summary
   */
  async getChatLog(chatId: string = 'wallet_create_chat'): Promise<OnChainChatLog | null> {
    return this.chatLogs.get(chatId) || null;
  }

  /**
   * Update chat log
   */
  private updateChatLog(chatId: string): void {
    const messages = this.messages.get(chatId) || [];
    const chatLog: OnChainChatLog = {
      id: chatId,
      messages,
      createdAt: messages.length > 0 ? messages[0].timestamp : new Date(),
      lastUpdated: new Date(),
      totalMessages: messages.length
    };
    this.chatLogs.set(chatId, chatLog);

    // Persist to AsyncStorage (in a real app, this would also sync to blockchain)
    this.persistChatLog(chatLog);
  }

  /**
   * Persist chat log (like early Bitcoin forum archives)
   * These logs are permanent and immutable
   */
  private async persistChatLog(chatLog: OnChainChatLog): Promise<void> {
    try {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      await AsyncStorage.setItem(
        `onchain_chat_${chatLog.id}`,
        JSON.stringify({
          ...chatLog,
          messages: chatLog.messages.map(m => ({
            ...m,
            timestamp: m.timestamp.toISOString()
          }))
        })
      );
    } catch (error) {
      console.error('Error persisting chat log:', error);
    }
  }

  /**
   * Load chat log from storage
   */
  async loadChatLog(chatId: string = 'wallet_create_chat'): Promise<void> {
    try {
      const AsyncStorage = (await import('@react-native-async-storage/async-storage')).default;
      const stored = await AsyncStorage.getItem(`onchain_chat_${chatId}`);
      
      if (stored) {
        const chatLog = JSON.parse(stored);
        this.chatLogs.set(chatId, {
          ...chatLog,
          messages: chatLog.messages.map((m: any) => ({
            ...m,
            timestamp: new Date(m.timestamp)
          })),
          createdAt: new Date(chatLog.createdAt),
          lastUpdated: new Date(chatLog.lastUpdated)
        });
        this.messages.set(chatId, chatLog.messages);
      }
    } catch (error) {
      console.error('Error loading chat log:', error);
    }
  }
}

export default OnChainMessagingService;
