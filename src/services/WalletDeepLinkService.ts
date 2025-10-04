import { Platform } from 'react-native';
import * as RN from 'react-native';

export type MobileWalletId = 'vespr' | 'metamask' | 'eternl' | 'begin' | 'yoroi' | 'tokeo';

interface DeepLinkConfig {
  scheme: string; // app scheme
  signMessagePath?: string; // path template for message signing
  signTxPath?: string; // path template for tx signing
}

const Linking = (RN as any).Linking as typeof RN.Linking;

const WALLET_CONFIG: Record<MobileWalletId, DeepLinkConfig> = {
  vespr:   { scheme: 'vespr://',   signMessagePath: 'sign?msg={msg}&cb={cb}',     signTxPath: 'signTx?cbor={cbor}&cb={cb}' },
  metamask:{ scheme: 'metamask://',signMessagePath: 'dapp/co?msg={msg}&cb={cb}', signTxPath: 'dapp/co?tx={cbor}&cb={cb}' },
  eternl:  { scheme: 'eternl://',  signMessagePath: 'sign?msg={msg}&cb={cb}',     signTxPath: 'signTx?cbor={cbor}&cb={cb}' },
  begin:   { scheme: 'begin://',   signMessagePath: 'sign?msg={msg}&cb={cb}',     signTxPath: 'signTx?cbor={cbor}&cb={cb}' },
  yoroi:   { scheme: 'yoroi://',   signMessagePath: 'sign?msg={msg}&cb={cb}',     signTxPath: 'signTx?cbor={cbor}&cb={cb}' },
  tokeo:   { scheme: 'tokeo://',   signMessagePath: 'sign?msg={msg}&cb={cb}',     signTxPath: 'signTx?cbor={cbor}&cb={cb}' },
};

function encode(str: string) {
  return encodeURIComponent(str);
}

class WalletDeepLinkService {
  private static instance: WalletDeepLinkService;
  private pending?: { resolve: (v: any)=>void; reject: (e:any)=>void };

  public static getInstance(): WalletDeepLinkService {
    if (!WalletDeepLinkService.instance) {
      WalletDeepLinkService.instance = new WalletDeepLinkService();
    }
    return WalletDeepLinkService.instance;
  }

  private getCallbackUrl(): string {
    // Uses app scheme from app.config.js: scheme: co.mining.app
    return 'co.mining.app://redirect';
  }

  private async openUrl(url: string): Promise<void> {
    const supported = await Linking.canOpenURL(url);
    if (!supported) throw new Error('Wallet app not installed');
    await Linking.openURL(url);
  }

  private listenOnce(): Promise<any> {
    if (this.pending) {
      this.pending.reject(new Error('Another signing request already pending'));
      this.pending = undefined;
    }
    return new Promise((resolve, reject) => {
      this.pending = { resolve, reject };
      const handler = ({ url }: { url: string }) => {
        try {
          const parsed = new URL(url);
          const sig = parsed.searchParams.get('signature') || parsed.searchParams.get('sig');
          const hash = parsed.searchParams.get('txHash') || parsed.searchParams.get('hash');
          const addr = parsed.searchParams.get('address') || undefined;
          this.pending = undefined;
          sub.remove();
          resolve({ signature: sig || undefined, txHash: hash || undefined, address: addr });
        } catch (e) {
          this.pending = undefined;
          sub.remove();
          reject(e);
        }
      };
      const sub = Linking.addEventListener('url', handler as any);
    });
  }

  async signMessage(walletId: MobileWalletId, message: string): Promise<{ signature: string; address?: string }> {
    if (Platform.OS === 'web') throw new Error('Deep links are mobile-only');
    const cfg = WALLET_CONFIG[walletId];
    if (!cfg?.signMessagePath) throw new Error('Wallet does not support message signing');
    const cb = this.getCallbackUrl();
    const url = `${cfg.scheme}${cfg.signMessagePath.replace('{msg}', encode(message)).replace('{cb}', encode(cb))}`;
    const wait = this.listenOnce();
    await this.openUrl(url);
    const res = await wait;
    if (!res?.signature) throw new Error('No signature returned');
    return { signature: res.signature, address: res.address };
  }

  async signTx(walletId: MobileWalletId, txCbor: string): Promise<{ txHash?: string; signature?: string }> {
    if (Platform.OS === 'web') throw new Error('Deep links are mobile-only');
    const cfg = WALLET_CONFIG[walletId];
    if (!cfg?.signTxPath) throw new Error('Wallet does not support tx signing');
    const cb = this.getCallbackUrl();
    const url = `${cfg.scheme}${cfg.signTxPath.replace('{cbor}', encode(txCbor)).replace('{cb}', encode(cb))}`;
    const wait = this.listenOnce();
    await this.openUrl(url);
    const res = await wait;
    if (!res?.txHash && !res?.signature) throw new Error('No signing result returned');
    return { txHash: res.txHash, signature: res.signature };
  }

  async openWalletForStaking(walletId: MobileWalletId): Promise<void> {
    if (Platform.OS === 'web') throw new Error('Deep links are mobile-only');
    const cfg = WALLET_CONFIG[walletId];
    if (!cfg) throw new Error('Wallet not supported');
    
    // Open wallet app for staking delegation
    const stakeUrl = `${cfg.scheme}stake`;
    await this.openUrl(stakeUrl);
  }
}

export default WalletDeepLinkService.getInstance();

