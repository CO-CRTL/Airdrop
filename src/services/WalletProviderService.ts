/**
 * WalletProviderService - Manages wallet connections similar to OAuth providers
 * Supports multi-chain addresses for all wallet types including hot and hardware wallets
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import WalletStatsService from './WalletStatsService';

export type WalletId = 'metamask' | 'brave' | 'ledger' | 'phantom' | 'trezor' | 'nautilus' | 'eternl' | 'vespr' | 'yoroi' | 'typhon' | 'begin' | 'tokeo';

export interface WalletProvider {
  id: WalletId;
  name: string;
  icon: string;
  color: string;
  supportedChains: ('ethereum' | 'cardano' | 'solana')[];
  description: string;
  isHardware?: boolean;
  isHotWallet?: boolean;
}

export interface ConnectedWallet {
  walletId: WalletId;
  addresses: {
    ethereum?: string;
    cardano?: string;
    solana?: string;
  };
  connectedAt: string;
  lastActiveAt: string;
  isActive: boolean;
}

export interface WalletProviderConfig {
  id: WalletId;
  name: string;
  icon: string;
  color: string;
  description: string;
  supportedChains: ('ethereum' | 'cardano' | 'solana')[];
  isHardware?: boolean;
  isHotWallet?: boolean;
}

// Primary wallets: Brave (web via CIP-30) and Ledger (hardware wallet)
export const PRIMARY_WALLET_PROVIDERS: WalletProviderConfig[] = [
  {
    id: 'brave',
    name: 'Brave Wallet',
    icon: 'logo-firefox',
    color: '#FF9500',
    description: 'Cardano wallet via CIP-30',
    supportedChains: ['cardano'],
    isHotWallet: true,
  },
  {
    id: 'ledger',
    name: 'Ledger',
    icon: 'hardware-chip',
    color: '#000000',
    description: 'Hardware wallet - Cold storage',
    supportedChains: ['ethereum', 'cardano'],
    isHardware: true,
  },
];

// Extended wallets available via + button (MetaMask, Phantom, Trezor, Cardano wallets)
export const EXTENDED_WALLET_PROVIDERS: WalletProviderConfig[] = [
  {
    id: 'metamask',
    name: 'MetaMask',
    icon: 'logo-ethereum',
    color: '#F6851B',
    description: 'Ethereum & Cardano wallet via Snap',
    supportedChains: ['ethereum', 'cardano'],
    isHotWallet: true,
  },
  {
    id: 'phantom',
    name: 'Phantom',
    icon: 'wallet',
    color: '#AB9FF2',
    description: 'Solana & Ethereum wallet',
    supportedChains: ['solana', 'ethereum'],
    isHotWallet: true,
  },
  {
    id: 'trezor',
    name: 'Trezor',
    icon: 'hardware-chip',
    color: '#00AEFF',
    description: 'Hardware wallet - Cold storage',
    supportedChains: ['ethereum', 'cardano'],
    isHardware: true,
  },
  {
    id: 'nautilus',
    name: 'Nautilus',
    icon: 'wallet',
    color: '#1E88E5',
    description: 'Cardano wallet',
    supportedChains: ['cardano'],
    isHotWallet: true,
  },
  {
    id: 'eternl',
    name: 'Eternl',
    icon: 'wallet',
    color: '#F7931A',
    description: 'Cardano wallet',
    supportedChains: ['cardano'],
    isHotWallet: true,
  },
  {
    id: 'vespr',
    name: 'Vespr',
    icon: 'wallet',
    color: '#8B5CF6',
    description: 'Cardano mobile wallet',
    supportedChains: ['cardano'],
    isHotWallet: true,
  },
  {
    id: 'yoroi',
    name: 'Yoroi',
    icon: 'wallet',
    color: '#00C853',
    description: 'Cardano wallet',
    supportedChains: ['cardano'],
    isHotWallet: true,
  },
  {
    id: 'typhon',
    name: 'Typhon',
    icon: 'wallet',
    color: '#FF6B35',
    description: 'Cardano wallet',
    supportedChains: ['cardano'],
    isHotWallet: true,
  },
  {
    id: 'begin',
    name: 'Begin',
    icon: 'wallet',
    color: '#00BCD4',
    description: 'Cardano wallet',
    supportedChains: ['cardano'],
    isHotWallet: true,
  },
  {
    id: 'tokeo',
    name: 'Tokeo',
    icon: 'wallet',
    color: '#EAB308',
    description: 'Cardano wallet',
    supportedChains: ['cardano'],
    isHotWallet: true,
  },
];

// All wallets combined
export const ALL_WALLET_PROVIDERS: WalletProviderConfig[] = [
  ...PRIMARY_WALLET_PROVIDERS,
  ...EXTENDED_WALLET_PROVIDERS,
];

class WalletProviderService {
  private static instance: WalletProviderService;
  private readonly STORAGE_KEY = 'connected_wallets';
  private readonly WALLET_ADDRESSES_KEY = 'wallet_addresses';

  public static getInstance(): WalletProviderService {
    if (!WalletProviderService.instance) {
      WalletProviderService.instance = new WalletProviderService();
    }
    return WalletProviderService.instance;
  }

  /**
   * Get primary wallet providers (for 3x2 grid)
   */
  public getPrimaryProviders(): WalletProviderConfig[] {
    return PRIMARY_WALLET_PROVIDERS;
  }

  /**
   * Get extended wallet providers (for + button modal)
   */
  public getExtendedProviders(): WalletProviderConfig[] {
    return EXTENDED_WALLET_PROVIDERS;
  }

  /**
   * Get all available wallet providers
   */
  public getAvailableProviders(): WalletProviderConfig[] {
    return ALL_WALLET_PROVIDERS;
  }

  /**
   * Get provider config by ID
   */
  public getProviderConfig(walletId: string): WalletProviderConfig | undefined {
    return ALL_WALLET_PROVIDERS.find(p => p.id === walletId);
  }

  /**
   * Get all connected wallets
   */
  public async getConnectedWallets(): Promise<ConnectedWallet[]> {
    try {
      const data = await AsyncStorage.getItem(this.STORAGE_KEY);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting connected wallets:', error);
      return [];
    }
  }

  /**
   * Get connected wallet by ID
   */
  public async getConnectedWallet(walletId: string): Promise<ConnectedWallet | null> {
    const wallets = await this.getConnectedWallets();
    return wallets.find(w => w.walletId === walletId) || null;
  }

  /**
   * Check if wallet is connected
   */
  public async isWalletConnected(walletId: string): Promise<boolean> {
    const wallet = await this.getConnectedWallet(walletId);
    return wallet !== null && wallet.isActive;
  }

  /**
   * Connect a wallet with multi-chain addresses
   */
  public async connectWallet(
    walletId: WalletId,
    addresses: { ethereum?: string; cardano?: string; solana?: string }
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const wallets = await this.getConnectedWallets();
      const existingIndex = wallets.findIndex(w => w.walletId === walletId);

      const walletData: ConnectedWallet = {
        walletId,
        addresses,
        connectedAt: new Date().toISOString(),
        lastActiveAt: new Date().toISOString(),
        isActive: true,
      };

      if (existingIndex >= 0) {
        wallets[existingIndex] = walletData;
      } else {
        wallets.push(walletData);
      }

      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(wallets));
      
      // Also update the main wallet_addresses storage for backward compatibility
      await this.updateWalletAddressesStorage(walletId, addresses);

      // Log wallet connection for stats tracking
      // Use primary address (prefer Cardano, then Ethereum, then Solana)
      const primaryAddress = addresses.cardano || addresses.ethereum || addresses.solana;
      if (primaryAddress && primaryAddress !== 'pending_connection') {
        const chain = addresses.cardano ? 'cardano' : addresses.ethereum ? 'ethereum' : addresses.solana ? 'solana' : 'multi';
        
        // Pass wallet type for tracking (walletId is the wallet type)
        WalletStatsService.getInstance().logWalletConnection(
          primaryAddress, 
          chain,
          walletId // walletId is the wallet type (metamask, phantom, etc.)
        ).catch(() => {
          // Silently fail - stats logging shouldn't break wallet connection
        });
      }

      return { success: true };
    } catch (error: any) {
      console.error('Error connecting wallet:', error);
      return { success: false, error: error.message || 'Failed to connect wallet' };
    }
  }

  /**
   * Disconnect a wallet
   */
  public async disconnectWallet(walletId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const wallets = await this.getConnectedWallets();
      const filtered = wallets.filter(w => w.walletId !== walletId);
      await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(filtered));
      return { success: true };
    } catch (error: any) {
      console.error('Error disconnecting wallet:', error);
      return { success: false, error: error.message || 'Failed to disconnect wallet' };
    }
  }

  /**
   * Update wallet activity timestamp
   */
  public async updateWalletActivity(walletId: string): Promise<void> {
    try {
      const wallets = await this.getConnectedWallets();
      const wallet = wallets.find(w => w.walletId === walletId);
      if (wallet) {
        wallet.lastActiveAt = new Date().toISOString();
        await AsyncStorage.setItem(this.STORAGE_KEY, JSON.stringify(wallets));
      }
    } catch (error) {
      console.error('Error updating wallet activity:', error);
    }
  }

  /**
   * Get wallet address for a specific chain
   */
  public async getWalletAddress(walletId: string, chain: 'ethereum' | 'cardano' | 'solana'): Promise<string | null> {
    const wallet = await this.getConnectedWallet(walletId);
    if (!wallet) return null;
    return wallet.addresses[chain] || null;
  }

  /**
   * Get all wallet addresses (for multi-chain support)
   */
  public async getAllWalletAddresses(): Promise<Record<string, { ethereum?: string; cardano?: string; solana?: string }>> {
    const wallets = await this.getConnectedWallets();
    const result: Record<string, { ethereum?: string; cardano?: string; solana?: string }> = {};
    
    wallets.forEach(wallet => {
      result[wallet.walletId] = wallet.addresses;
    });
    
    return result;
  }

  /**
   * Connect all primary wallets at once (for initial setup)
   */
  public async connectAllPrimaryWallets(): Promise<{ success: boolean; results: Record<string, { success: boolean; error?: string }> }> {
    const results: Record<string, { success: boolean; error?: string }> = {};
    const walletIds: WalletId[] = ['brave', 'metamask', 'ledger', 'phantom', 'trezor'];
    
    for (const walletId of walletIds) {
      try {
        // This will trigger actual wallet connection flows
        // For now, create placeholder entries that user needs to complete
        const addresses: { ethereum?: string; cardano?: string; solana?: string } = {};
        
        // Placeholder addresses - actual connection will require user interaction
        if (walletId === 'brave') {
          addresses.cardano = 'pending_connection';
        } else if (walletId === 'metamask') {
          addresses.ethereum = 'pending_connection';
          addresses.cardano = 'pending_connection';
        } else if (walletId === 'ledger' || walletId === 'trezor') {
          addresses.ethereum = 'pending_connection';
          addresses.cardano = 'pending_connection';
        } else if (walletId === 'phantom') {
          addresses.solana = 'pending_connection';
          addresses.ethereum = 'pending_connection';
        }
        
        const result = await this.connectWallet(walletId, addresses);
        results[walletId] = result;
      } catch (error: any) {
        results[walletId] = { success: false, error: error.message };
      }
    }
    
    const allSuccess = Object.values(results).every(r => r.success);
    return { success: allSuccess, results };
  }

  /**
   * Update the main wallet_addresses storage for backward compatibility
   */
  private async updateWalletAddressesStorage(
    walletId: string,
    addresses: { ethereum?: string; cardano?: string; solana?: string }
  ): Promise<void> {
    try {
      // Store the primary address (prefer Cardano if available, else Ethereum)
      const primaryAddress = addresses.cardano || addresses.ethereum;
      if (primaryAddress) {
        await AsyncStorage.setItem('wallet_address', primaryAddress);
      }

      // Also store multi-chain addresses
      const existing = await AsyncStorage.getItem(this.WALLET_ADDRESSES_KEY);
      const multiChainAddresses = existing ? JSON.parse(existing) : {};
      multiChainAddresses[walletId] = addresses;
      await AsyncStorage.setItem(this.WALLET_ADDRESSES_KEY, JSON.stringify(multiChainAddresses));
    } catch (error) {
      console.error('Error updating wallet addresses storage:', error);
    }
  }
}

export default WalletProviderService.getInstance();
