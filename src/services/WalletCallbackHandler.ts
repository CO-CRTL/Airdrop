import { Linking } from 'react-native';
import { Alert } from 'react-native';

interface WalletCallbackData {
  signature?: string;
  txHash?: string;
  address?: string;
  walletId?: string;
}

class WalletCallbackHandler {
  private static instance: WalletCallbackHandler;
  private pendingCallbacks: Map<string, (data: WalletCallbackData) => void> = new Map();

  private constructor() {
    this.setupDeepLinkListener();
  }

  public static getInstance(): WalletCallbackHandler {
    if (!WalletCallbackHandler.instance) {
      WalletCallbackHandler.instance = new WalletCallbackHandler();
    }
    return WalletCallbackHandler.instance;
  }

  /**
   * Setup deep link listener for wallet callbacks
   */
  private setupDeepLinkListener(): void {
    // Listen for incoming deep links
    Linking.addEventListener('url', this.handleDeepLink.bind(this));
    
    // Check if app was opened with a deep link
    Linking.getInitialURL().then((url) => {
      if (url) {
        this.handleDeepLink({ url });
      }
    });
  }

  /**
   * Handle incoming deep link
   */
  private handleDeepLink(event: { url: string }): void {
    try {
      const url = new URL(event.url);
      
      // Check if it's a wallet callback
      if (url.protocol === 'co.mining.app:' && url.pathname.includes('/wallet/callback')) {
        this.processWalletCallback(url);
      }
    } catch (error) {
      console.error('Error handling deep link:', error);
    }
  }

  /**
   * Process wallet callback data
   */
  private processWalletCallback(url: URL): void {
    try {
      const params = new URLSearchParams(url.search);
      
      const callbackData: WalletCallbackData = {
        signature: params.get('signature') || params.get('sig') || undefined,
        txHash: params.get('txHash') || params.get('hash') || undefined,
        address: params.get('address') || params.get('addr') || undefined,
        walletId: params.get('walletId') || params.get('wallet') || undefined
      };

      console.log('Wallet callback received:', callbackData);

      // Notify any pending callbacks
      this.pendingCallbacks.forEach((callback) => {
        callback(callbackData);
      });

      // Clear pending callbacks
      this.pendingCallbacks.clear();

      // Show success message
      if (callbackData.signature || callbackData.txHash) {
        Alert.alert(
          '✓ Wallet Connected!',
          'Your wallet has been successfully connected. You can now proceed with the transaction.',
          [{ text: 'Continue' }]
        );
      }

    } catch (error) {
      console.error('Error processing wallet callback:', error);
      Alert.alert('Error', 'Failed to process wallet response. Please try again.');
    }
  }

  /**
   * Wait for wallet callback
   */
  public waitForCallback(timeoutMs: number = 30000): Promise<WalletCallbackData> {
    return new Promise((resolve, reject) => {
      const timeoutId = setTimeout(() => {
        this.pendingCallbacks.delete('default');
        reject(new Error('Wallet callback timeout'));
      }, timeoutMs);

      this.pendingCallbacks.set('default', (data) => {
        clearTimeout(timeoutId);
        this.pendingCallbacks.delete('default');
        resolve(data);
      });
    });
  }

  /**
   * Register a specific callback handler
   */
  public registerCallback(key: string, callback: (data: WalletCallbackData) => void): void {
    this.pendingCallbacks.set(key, callback);
  }

  /**
   * Unregister a callback handler
   */
  public unregisterCallback(key: string): void {
    this.pendingCallbacks.delete(key);
  }
}

export default WalletCallbackHandler.getInstance();
