import { Platform } from 'react-native';

export interface MetaMaskAccount {
  address: string;
  balance: string;
  chainId: string;
  cardanoAddress?: string;
  cardanoBalance?: string;
}

export interface MetaMaskResult {
  success: boolean;
  account?: MetaMaskAccount;
  error?: string;
}

export default class MetaMaskService {
  private static instance: MetaMaskService;

  private constructor() {}

  public static getInstance(): MetaMaskService {
    if (!MetaMaskService.instance) {
      MetaMaskService.instance = new MetaMaskService();
    }
    return MetaMaskService.instance;
  }

  /**
   * Check if MetaMask is installed
   */
  async isMetaMaskInstalled(): Promise<boolean> {
    try {
      if (Platform.OS === 'web') {
        return typeof window !== 'undefined' && typeof (window as any).ethereum !== 'undefined';
      } else {
        // For mobile, MetaMask would be available through deep linking
        return false; // Not implemented for mobile yet
      }
    } catch (error) {
      console.error('Error checking MetaMask installation:', error);
      return false;
    }
  }

  /**
   * Connect to MetaMask
   */
  async connectToMetaMask(): Promise<MetaMaskResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.connectMetaMaskWeb();
      } else {
        return await this.connectMetaMaskMobile();
      }
    } catch (error: any) {
      console.error('MetaMask connection error:', error);
      return {
        success: false,
        error: error.message || 'Failed to connect to MetaMask'
      };
    }
  }

  /**
   * Connect to MetaMask on Web
   */
  private async connectMetaMaskWeb(): Promise<MetaMaskResult> {
    try {
      if (typeof window === 'undefined' || !(window as any).ethereum) {
        return {
          success: false,
          error: 'MetaMask is not installed. Please install MetaMask to continue.'
        };
      }

      const ethereum = (window as any).ethereum;

      // Request account access
      const accounts = await ethereum.request({
        method: 'eth_requestAccounts'
      });

      if (!accounts || accounts.length === 0) {
        return {
          success: false,
          error: 'No accounts found. Please unlock MetaMask and try again.'
        };
      }

      const address = accounts[0];

      // Get account balance
      const balance = await ethereum.request({
        method: 'eth_getBalance',
        params: [address, 'latest']
      });

      // Get chain ID
      const chainId = await ethereum.request({
        method: 'eth_chainId'
      });

      return {
        success: true,
        account: {
          address,
          balance: this.hexToEth(balance),
          chainId
        }
      };
    } catch (error: any) {
      console.error('MetaMask Web connection error:', error);
      
      if (error.code === 4001) {
        return {
          success: false,
          error: 'User rejected the connection request.'
        };
      } else if (error.code === -32002) {
        return {
          success: false,
          error: 'Connection request already pending. Please check MetaMask.'
        };
      } else {
        return {
          success: false,
          error: error.message || 'Failed to connect to MetaMask'
        };
      }
    }
  }

  /**
   * Connect to MetaMask on Mobile
   */
  private async connectMetaMaskMobile(): Promise<MetaMaskResult> {
    try {
      // For mobile, we use WalletConnect or deep linking
      // Check if we're in a mobile browser
      const isMobile = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
      
      if (isMobile) {
        // Try to detect if MetaMask mobile is available
        if (typeof window !== 'undefined' && (window as any).ethereum) {
          // MetaMask is already available (in-app browser)
          return await this.connectMetaMaskWeb();
        } else {
          // Open MetaMask app with deep link
          const metamaskUrl = 'metamask://dapp/';
          const currentUrl = window.location.href;
          
          // Create a temporary link to open MetaMask
          const link = document.createElement('a');
          link.href = `${metamaskUrl}${encodeURIComponent(currentUrl)}`;
          link.target = '_blank';
          link.click();
          
          // Return a promise that resolves when MetaMask connects
          return new Promise((resolve) => {
            const checkConnection = () => {
              if (typeof window !== 'undefined' && (window as any).ethereum) {
                this.connectMetaMaskWeb().then(resolve);
              } else {
                setTimeout(checkConnection, 1000);
              }
            };
            
            // Start checking after a short delay
            setTimeout(checkConnection, 2000);
            
            // Timeout after 30 seconds
            setTimeout(() => {
              resolve({
                success: false,
                error: 'MetaMask connection timed out. Please try again.'
              });
            }, 30000);
          });
        }
      } else {
        // Not mobile, use web connection
        return await this.connectMetaMaskWeb();
      }
    } catch (error: any) {
      console.error('MetaMask Mobile connection error:', error);
      return {
        success: false,
        error: error.message || 'Failed to connect to MetaMask on mobile'
      };
    }
  }

  /**
   * Get current MetaMask account
   */
  async getCurrentAccount(): Promise<MetaMaskResult> {
    try {
      if (Platform.OS === 'web') {
        return await this.getCurrentAccountWeb();
      } else {
        return {
          success: false,
          error: 'MetaMask mobile support not yet implemented'
        };
      }
    } catch (error: any) {
      console.error('Error getting current MetaMask account:', error);
      return {
        success: false,
        error: error.message || 'Failed to get current account'
      };
    }
  }

  /**
   * Get current MetaMask account on Web
   */
  private async getCurrentAccountWeb(): Promise<MetaMaskResult> {
    try {
      if (typeof window === 'undefined' || !(window as any).ethereum) {
        return {
          success: false,
          error: 'MetaMask is not installed'
        };
      }

      const ethereum = (window as any).ethereum;

      // Get current accounts
      const accounts = await ethereum.request({
        method: 'eth_accounts'
      });

      if (!accounts || accounts.length === 0) {
        return {
          success: false,
          error: 'No accounts connected. Please connect MetaMask first.'
        };
      }

      const address = accounts[0];

      // Get account balance
      const balance = await ethereum.request({
        method: 'eth_getBalance',
        params: [address, 'latest']
      });

      // Get chain ID
      const chainId = await ethereum.request({
        method: 'eth_chainId'
      });

      return {
        success: true,
        account: {
          address,
          balance: this.hexToEth(balance),
          chainId
        }
      };
    } catch (error: any) {
      console.error('Error getting current MetaMask account:', error);
      return {
        success: false,
        error: error.message || 'Failed to get current account'
      };
    }
  }

  /**
   * Switch to Cardano network (if supported)
   */
  async switchToCardanoNetwork(): Promise<{ success: boolean; error?: string }> {
    try {
      if (Platform.OS === 'web') {
        return await this.switchToCardanoNetworkWeb();
      } else {
        return {
          success: false,
          error: 'Cardano network switching not supported on mobile'
        };
      }
    } catch (error: any) {
      console.error('Error switching to Cardano network:', error);
      return {
        success: false,
        error: error.message || 'Failed to switch to Cardano network'
      };
    }
  }

  /**
   * Switch to Cardano network on Web
   */
  private async switchToCardanoNetworkWeb(): Promise<{ success: boolean; error?: string }> {
    try {
      if (typeof window === 'undefined' || !(window as any).ethereum) {
        return {
          success: false,
          error: 'MetaMask is not installed'
        };
      }

      const ethereum = (window as any).ethereum;

      // Note: MetaMask doesn't natively support Cardano
      // This would require a custom Cardano network configuration
      // For now, we'll return an error explaining the limitation
      return {
        success: false,
        error: 'MetaMask does not natively support Cardano. Please use a Cardano-compatible wallet like Vespr, Eternl, or Yoroi.'
      };
    } catch (error: any) {
      console.error('Error switching to Cardano network:', error);
      return {
        success: false,
        error: error.message || 'Failed to switch to Cardano network'
      };
    }
  }

  /**
   * Sign message with MetaMask
   */
  async signMessage(message: string): Promise<{ success: boolean; signature?: string; error?: string }> {
    try {
      if (Platform.OS === 'web') {
        return await this.signMessageWeb(message);
      } else {
        return {
          success: false,
          error: 'Message signing not supported on mobile'
        };
      }
    } catch (error: any) {
      console.error('Error signing message with MetaMask:', error);
      return {
        success: false,
        error: error.message || 'Failed to sign message'
      };
    }
  }

  /**
   * Sign message with MetaMask on Web
   */
  private async signMessageWeb(message: string): Promise<{ success: boolean; signature?: string; error?: string }> {
    try {
      if (typeof window === 'undefined' || !(window as any).ethereum) {
        return {
          success: false,
          error: 'MetaMask is not installed'
        };
      }

      const ethereum = (window as any).ethereum;

      // Get current account
      const accounts = await ethereum.request({
        method: 'eth_accounts'
      });

      if (!accounts || accounts.length === 0) {
        return {
          success: false,
          error: 'No accounts connected. Please connect MetaMask first.'
        };
      }

      // Sign message
      const signature = await ethereum.request({
        method: 'personal_sign',
        params: [message, accounts[0]]
      });

      return {
        success: true,
        signature
      };
    } catch (error: any) {
      console.error('Error signing message:', error);
      
      if (error.code === 4001) {
        return {
          success: false,
          error: 'User rejected the signature request.'
        };
      } else {
        return {
          success: false,
          error: error.message || 'Failed to sign message'
        };
      }
    }
  }

  /**
   * Convert hex to ETH
   */
  private hexToEth(hex: string): string {
    const wei = parseInt(hex, 16);
    return (wei / Math.pow(10, 18)).toFixed(6);
  }

  /**
   * Listen for account changes
   */
  onAccountsChanged(callback: (accounts: string[]) => void): void {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && (window as any).ethereum) {
      const ethereum = (window as any).ethereum;
      ethereum.on('accountsChanged', callback);
    }
  }

  /**
   * Listen for chain changes
   */
  onChainChanged(callback: (chainId: string) => void): void {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && (window as any).ethereum) {
      const ethereum = (window as any).ethereum;
      ethereum.on('chainChanged', callback);
    }
  }

  /**
   * Remove event listeners
   */
  removeAllListeners(): void {
    if (Platform.OS === 'web' && typeof window !== 'undefined' && (window as any).ethereum) {
      const ethereum = (window as any).ethereum;
      ethereum.removeAllListeners();
    }
  }

  /**
   * Install Cardano Wallet Snap
   */
  async installCardanoWalletSnap(): Promise<{ success: boolean; error?: string }> {
    try {
      if (Platform.OS !== 'web' || typeof window === 'undefined' || !(window as any).ethereum) {
        return {
          success: false,
          error: 'MetaMask is not available'
        };
      }

      const ethereum = (window as any).ethereum;
      
      // Request to install Cardano Wallet Snap
      const result = await ethereum.request({
        method: 'wallet_requestSnaps',
        params: {
          'npm:@cardano-foundation/cardano-wallet-snap': {}
        }
      });

      if (result && result['npm:@cardano-foundation/cardano-wallet-snap']) {
        return { success: true };
      } else {
        return {
          success: false,
          error: 'Failed to install Cardano Wallet Snap'
        };
      }
    } catch (error: any) {
      console.error('Error installing Cardano Wallet Snap:', error);
      return {
        success: false,
        error: error.message || 'Failed to install Cardano Wallet Snap'
      };
    }
  }

  /**
   * Get Cardano address from MetaMask Snap
   */
  async getCardanoAddress(): Promise<{ success: boolean; address?: string; error?: string }> {
    try {
      if (Platform.OS !== 'web' || typeof window === 'undefined' || !(window as any).ethereum) {
        return {
          success: false,
          error: 'MetaMask is not available'
        };
      }

      const ethereum = (window as any).ethereum;
      
      // Get Cardano address from the snap
      const result = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: 'npm:@cardano-foundation/cardano-wallet-snap',
          request: {
            method: 'getAddress'
          }
        }
      });

      if (result && result.address) {
        return {
          success: true,
          address: result.address
        };
      } else {
        return {
          success: false,
          error: 'Failed to get Cardano address from snap'
        };
      }
    } catch (error: any) {
      console.error('Error getting Cardano address:', error);
      return {
        success: false,
        error: error.message || 'Failed to get Cardano address'
      };
    }
  }

  /**
   * Get Cardano balance from MetaMask Snap
   */
  async getCardanoBalance(): Promise<{ success: boolean; balance?: string; error?: string }> {
    try {
      if (Platform.OS !== 'web' || typeof window === 'undefined' || !(window as any).ethereum) {
        return {
          success: false,
          error: 'MetaMask is not available'
        };
      }

      const ethereum = (window as any).ethereum;
      
      // Get Cardano balance from the snap
      const result = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: 'npm:@cardano-foundation/cardano-wallet-snap',
          request: {
            method: 'getBalance'
          }
        }
      });

      if (result && result.balance !== undefined) {
        return {
          success: true,
          balance: result.balance.toString()
        };
      } else {
        return {
          success: false,
          error: 'Failed to get Cardano balance from snap'
        };
      }
    } catch (error: any) {
      console.error('Error getting Cardano balance:', error);
      return {
        success: false,
        error: error.message || 'Failed to get Cardano balance'
      };
    }
  }

  /**
   * Connect to MetaMask with Cardano Wallet Snap
   */
  async connectWithCardanoSnap(): Promise<MetaMaskResult> {
    try {
      // First connect to MetaMask
      const metamaskResult = await this.connectToMetaMask();
      if (!metamaskResult.success || !metamaskResult.account) {
        return metamaskResult;
      }

      // Install Cardano Wallet Snap
      const snapInstallResult = await this.installCardanoWalletSnap();
      if (!snapInstallResult.success) {
        return {
          success: false,
          error: snapInstallResult.error || 'Failed to install Cardano Wallet Snap'
        };
      }

      // Get Cardano address
      const cardanoAddressResult = await this.getCardanoAddress();
      if (!cardanoAddressResult.success) {
        return {
          success: false,
          error: cardanoAddressResult.error || 'Failed to get Cardano address'
        };
      }

      // Get Cardano balance
      const cardanoBalanceResult = await this.getCardanoBalance();
      const cardanoBalance = cardanoBalanceResult.success ? cardanoBalanceResult.balance : '0';

      // Return combined account info
      return {
        success: true,
        account: {
          ...metamaskResult.account,
          cardanoAddress: cardanoAddressResult.address,
          cardanoBalance: cardanoBalance
        }
      };
    } catch (error: any) {
      console.error('Error connecting with Cardano Snap:', error);
      return {
        success: false,
        error: error.message || 'Failed to connect with Cardano Wallet Snap'
      };
    }
  }

  /**
   * Sign Cardano transaction with MetaMask Snap
   */
  async signCardanoTransaction(transaction: any): Promise<{ success: boolean; signature?: string; error?: string }> {
    try {
      if (Platform.OS !== 'web' || typeof window === 'undefined' || !(window as any).ethereum) {
        return {
          success: false,
          error: 'MetaMask is not available'
        };
      }

      const ethereum = (window as any).ethereum;
      
      // Sign Cardano transaction using the snap
      const result = await ethereum.request({
        method: 'wallet_invokeSnap',
        params: {
          snapId: 'npm:@cardano-foundation/cardano-wallet-snap',
          request: {
            method: 'signTransaction',
            params: {
              transaction
            }
          }
        }
      });

      if (result && result.signature) {
        return {
          success: true,
          signature: result.signature
        };
      } else {
        return {
          success: false,
          error: 'Failed to sign Cardano transaction'
        };
      }
    } catch (error: any) {
      console.error('Error signing Cardano transaction:', error);
      return {
        success: false,
        error: error.message || 'Failed to sign Cardano transaction'
      };
    }
  }
}
