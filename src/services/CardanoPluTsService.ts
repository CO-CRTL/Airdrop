/**
 * CardanoPluTsService - CIP-30 wallet integration
 * 
 * Submits transactions directly to Cardano network through wallet.
 * Wallet handles distribution to SPOs equally.
 */

import { Platform } from 'react-native';

export interface Cip30Api {
  getUsedAddresses(): Promise<string[]>;
  getBalance(): Promise<string>;
  getNetworkId(): Promise<number>;
  signData(address: string, payload: string): Promise<string>;
  signTx(txBody: string, partialSign?: boolean): Promise<string>;
  submitTx(txCbor: string): Promise<string>;
}

export type Cip30WalletId = 'brave';

export interface ConnectedWalletInfo {
  walletId: Cip30WalletId;
  address: string;
  networkId: number;
  api: Cip30Api;
}

class CardanoPluTsService {
  private static instance: CardanoPluTsService;

  public static getInstance(): CardanoPluTsService {
    if (!CardanoPluTsService.instance) {
      CardanoPluTsService.instance = new CardanoPluTsService();
    }
    return CardanoPluTsService.instance;
  }

  async connectWebWallet(preferred?: Cip30WalletId): Promise<ConnectedWalletInfo> {
    if (Platform.OS !== 'web' || typeof window === 'undefined') {
      throw new Error('CIP-30 wallets available on web only');
    }
    const cardano: any = (window as any).cardano;
    if (!cardano) throw new Error('No Cardano wallet detected');

    // Only support Brave wallet
    const walletId: Cip30WalletId = 'brave';
    if (!cardano[walletId]) {
      throw new Error('Brave Wallet not detected. Please install Brave Browser with Brave Wallet enabled.');
    }

    const api: Cip30Api = await cardano[walletId].enable();
    const addresses = await api.getUsedAddresses();
    if (!addresses?.length) throw new Error('No addresses in wallet');
    const networkId = await api.getNetworkId();

    return { walletId, address: addresses[0], networkId, api };
  }

  async signMessageWeb(message: string, preferred?: Cip30WalletId): Promise<{ signature: string; address: string }>{
    const { api, address } = await this.connectWebWallet('brave');
    const signature = await api.signData(address, message);
    return { signature, address };
  }

  /**
   * Sign and submit transaction directly to Cardano network
   * Wallet (CIP-30) handles submission to network and distribution to SPOs
   */
  async signAndSubmitSimpleTxWeb(txCborHex: string, preferred?: Cip30WalletId): Promise<string> {
    const { api } = await this.connectWebWallet('brave');
    const signed = await api.signTx(txCborHex, false);
    // Wallet submits directly to Cardano network
    // Network distributes to SPOs equally
    const txHash = await api.submitTx(signed);
    return txHash;
  }
}

export default CardanoPluTsService.getInstance();
