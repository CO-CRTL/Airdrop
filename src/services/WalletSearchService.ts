import { generateClient } from 'aws-amplify/data';
import type { Schema } from '../../amplify/data/resource';

const client = generateClient<Schema>();

export interface WalletSearchResult {
  walletAddress: string;
  username: string;
  nickname?: string;
  isOnline: boolean;
  lastSeen?: Date;
  profileImage?: string;
}

export default class WalletSearchService {
  private static instance: WalletSearchService;

  private constructor() {}

  public static getInstance(): WalletSearchService {
    if (!WalletSearchService.instance) {
      WalletSearchService.instance = new WalletSearchService();
    }
    return WalletSearchService.instance;
  }

  /**
   * Search for users by wallet address
   */
  async searchByWalletAddress(query: string): Promise<WalletSearchResult[]> {
    try {
      if (!query || query.length < 8) {
        return [];
      }

      // In a real implementation, this would query the database
      // For now, we'll simulate search results
      const mockResults: WalletSearchResult[] = [
        {
          walletAddress: 'addr1q9qy4pgkd5v04an0kc6tauac2lyvtcvv9yzn3lfy7zpr4ka9k7egjua9lzmpcusg47a2yp6qte52yp23n95xaawf5gyszx2nv8',
          username: 'addr1q9qy4',
          nickname: 'CryptoExplorer1234',
          isOnline: true,
          lastSeen: new Date(),
          profileImage: 'https://via.placeholder.com/100'
        },
        {
          walletAddress: 'addr1q8qy4pgkd5v04an0kc6tauac2lyvtcvv9yzn3lfy7zpr4ka9k7egjua9lzmpcusg47a2yp6qte52yp23n95xaawf5gyszx2nv9',
          username: 'addr1q8qy4',
          nickname: 'BlockchainWarrior5678',
          isOnline: false,
          lastSeen: new Date(Date.now() - 3600000), // 1 hour ago
          profileImage: 'https://via.placeholder.com/100'
        }
      ];

      // Filter results based on query
      return mockResults.filter(result => 
        result.walletAddress.toLowerCase().includes(query.toLowerCase()) ||
        result.username.toLowerCase().includes(query.toLowerCase()) ||
        (result.nickname && result.nickname.toLowerCase().includes(query.toLowerCase()))
      );

    } catch (error) {
      console.error('Error searching by wallet address:', error);
      return [];
    }
  }

  /**
   * Search for users by username (first 8 chars of wallet)
   */
  async searchByUsername(query: string): Promise<WalletSearchResult[]> {
    try {
      if (!query || query.length < 3) {
        return [];
      }

      // In a real implementation, this would query the database
      const mockResults: WalletSearchResult[] = [
        {
          walletAddress: 'addr1q9qy4pgkd5v04an0kc6tauac2lyvtcvv9yzn3lfy7zpr4ka9k7egjua9lzmpcusg47a2yp6qte52yp23n95xaawf5gyszx2nv8',
          username: 'addr1q9qy4',
          nickname: 'CryptoExplorer1234',
          isOnline: true,
          lastSeen: new Date()
        }
      ];

      return mockResults.filter(result => 
        result.username.toLowerCase().includes(query.toLowerCase())
      );

    } catch (error) {
      console.error('Error searching by username:', error);
      return [];
    }
  }

  /**
   * Search for users by nickname
   */
  async searchByNickname(query: string): Promise<WalletSearchResult[]> {
    try {
      if (!query || query.length < 3) {
        return [];
      }

      // In a real implementation, this would query the database
      const mockResults: WalletSearchResult[] = [
        {
          walletAddress: 'addr1q9qy4pgkd5v04an0kc6tauac2lyvtcvv9yzn3lfy7zpr4ka9k7egjua9lzmpcusg47a2yp6qte52yp23n95xaawf5gyszx2nv8',
          username: 'addr1q9qy4',
          nickname: 'CryptoExplorer1234',
          isOnline: true,
          lastSeen: new Date()
        }
      ];

      return mockResults.filter(result => 
        result.nickname && result.nickname.toLowerCase().includes(query.toLowerCase())
      );

    } catch (error) {
      console.error('Error searching by nickname:', error);
      return [];
    }
  }

  /**
   * Get user profile by wallet address
   */
  async getUserByWalletAddress(walletAddress: string): Promise<WalletSearchResult | null> {
    try {
      // In a real implementation, this would query the database
      if (walletAddress === 'addr1q9qy4pgkd5v04an0kc6tauac2lyvtcvv9yzn3lfy7zpr4ka9k7egjua9lzmpcusg47a2yp6qte52yp23n95xaawf5gyszx2nv8') {
        return {
          walletAddress,
          username: 'addr1q9qy4',
          nickname: 'CryptoExplorer1234',
          isOnline: true,
          lastSeen: new Date(),
          profileImage: 'https://via.placeholder.com/100'
        };
      }

      return null;
    } catch (error) {
      console.error('Error getting user by wallet address:', error);
      return null;
    }
  }

  /**
   * Validate wallet address format
   */
  validateWalletAddress(address: string): { isValid: boolean; message?: string } {
    if (!address || address.trim().length === 0) {
      return { isValid: false, message: 'Wallet address cannot be empty' };
    }

    // Basic Cardano address validation
    const cardanoAddressRegex = /^(addr1|addr_test1)[a-zA-Z0-9]{50,100}$/;
    if (!cardanoAddressRegex.test(address.trim())) {
      return { isValid: false, message: 'Invalid Cardano wallet address format' };
    }

    return { isValid: true };
  }

  /**
   * Format wallet address for display
   */
  formatWalletAddress(address: string, showFull: boolean = false): string {
    if (!address) return '';
    
    if (showFull) return address;
    
    if (address.length <= 20) return address;
    
    return `${address.substring(0, 8)}...${address.substring(address.length - 8)}`;
  }
}
