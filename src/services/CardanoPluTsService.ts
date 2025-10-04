import { Platform } from 'react-native';

export interface Cip30Api {
  getUsedAddresses(): Promise<string[]>;
  getBalance(): Promise<string>;
  getNetworkId(): Promise<number>;
  signData(address: string, payload: string): Promise<string>;
  signTx(txBody: string, partialSign?: boolean): Promise<string>;
  submitTx(txCbor: string): Promise<string>;
}

export type Cip30WalletId =
  | 'lace' | 'nami' | 'flint' | 'gero' | 'typhon' | 'nufi' | 'eternl' | 'yoroi' | 'vespr' | 'begin' | 'tokeo';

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

    const candidateIds: Cip30WalletId[] = preferred ? [preferred] : (Object.keys(cardano) as Cip30WalletId[]);
    const targetId = candidateIds.find(id => !!cardano[id]);
    if (!targetId) throw new Error('No compatible wallet available');

    const api: Cip30Api = await cardano[targetId].enable();
    const addresses = await api.getUsedAddresses();
    if (!addresses?.length) throw new Error('No addresses in wallet');
    const networkId = await api.getNetworkId();

    return { walletId: targetId, address: addresses[0], networkId, api };
  }

  async signMessageWeb(message: string, preferred?: Cip30WalletId): Promise<{ signature: string; address: string }>{
    const { api, address } = await this.connectWebWallet(preferred);
    const signature = await api.signData(address, message);
    return { signature, address };
  }

  async signAndSubmitSimpleTxWeb(txCborHex: string, preferred?: Cip30WalletId): Promise<string> {
    const { api } = await this.connectWebWallet(preferred);
    const signed = await api.signTx(txCborHex, false);
    const txHash = await api.submitTx(signed);
    return txHash;
  }
}

export default CardanoPluTsService.getInstance();
