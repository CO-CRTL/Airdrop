import { getCurrentUser } from 'aws-amplify/auth';
import SmartCacheService from './SmartCacheService';

export interface CardanoNativeAsset {
  unit: string;
  quantity: string;
  name?: string;
  image?: string;
  description?: string;
  policy_id: string;
  asset_name: string;
  fingerprint: string;
  metadata?: {
    name?: string;
    description?: string;
    image?: string;
    decimals?: number;
    ticker?: string;
  };
}

export interface BlockfrostResponse {
  data: CardanoNativeAsset[];
  error?: string;
}

export interface BlockfrostTx {
  hash: string;
  block?: string | null;
  block_height?: number | null;
  confirmations?: number | null;
}

class BlockfrostService {
  private static instance: BlockfrostService;
  private readonly baseUrl: string;
  private readonly apiKey: string;

  private constructor() {
    this.baseUrl = process.env.BLOCKFROST_URL || (process.env.NODE_ENV === 'production'
      ? 'https://cardano-mainnet.blockfrost.io/api/v0'
      : 'https://cardano-preprod.blockfrost.io/api/v0');
    this.apiKey = process.env.BLOCKFROST_API_KEY || '';
  }

  public static getInstance(): BlockfrostService {
    if (!BlockfrostService.instance) {
      BlockfrostService.instance = new BlockfrostService();
    }
    return BlockfrostService.instance;
  }

  private async request<T>(path: string, init?: RequestInit): Promise<T> {
    const res = await fetch(`${this.baseUrl}${path}`, {
      ...init,
        headers: {
          'project_id': this.apiKey,
          'Content-Type': 'application/json',
        ...(init?.headers || {})
      }
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(`Blockfrost ${path} ${res.status}: ${msg}`);
    }
    return res.json();
  }

  async getAddressUtxos(address: string): Promise<any[]> {
    return await SmartCacheService.get({
      service: 'blockfrost',
      action: 'getAddressUtxos',
      params: { address }
    }).then(r => r.data);
  }

  async submitTx(cborHex: string): Promise<string> {
    const res = await fetch(`${this.baseUrl}/tx/submit`, {
      method: 'POST',
      headers: { 'project_id': this.apiKey, 'Content-Type': 'application/cbor' },
      body: Uint8Array.from(Buffer.from(cborHex, 'hex')) as any
    });
    if (!res.ok) {
      const msg = await res.text();
      throw new Error(`Blockfrost submit failed ${res.status}: ${msg}`);
    }
    const hash = await res.text();
    return hash.replace(/\"/g, '').trim();
  }

  async getTx(hash: string): Promise<BlockfrostTx> {
    return await SmartCacheService.get({
      service: 'blockfrost',
      action: 'getTx',
      params: { hash }
    }).then(r => r.data);
  }

  async waitForConfirmation(hash: string, { timeoutMs = 120000, intervalMs = 4000 } = {}): Promise<boolean> {
    const end = Date.now() + timeoutMs;
    while (Date.now() < end) {
      try {
        const tx = await this.getTx(hash);
        if (tx && (tx.block || (tx.confirmations ?? 0) > 0)) return true;
      } catch (_) {}
      await new Promise(r => setTimeout(r, intervalMs));
    }
    return false;
  }

  async getLatestEpoch(): Promise<any> {
    return await SmartCacheService.get({
      service: 'blockfrost',
      action: 'getLatestEpoch',
      params: {}
    }).then(r => r.data);
  }

  async getStakeDelegation(address: string): Promise<{ isDelegated: boolean; poolId?: string; epoch?: number }> {
    try {
      const account = await this.request<any>(`/accounts/${address}`);
      return {
        isDelegated: account.pool_id !== null,
        poolId: account.pool_id || undefined,
        epoch: account.epoch
      };
    } catch (error) {
      console.error('Error checking stake delegation:', error);
      return { isDelegated: false };
    }
  }

  async getAssetInfo(asset: string): Promise<any> {
    return await SmartCacheService.get({
      service: 'blockfrost',
      action: 'getAssetInfo',
      params: { asset }
    }).then(r => r.data);
  }

  async getEpochInfo(epochNumber?: number): Promise<{ epoch: number; startTime: number; endTime: number; progress: number }> {
    try {
      const epoch = epochNumber ? 
        await this.request<any>(`/epochs/${epochNumber}`) :
        await this.getLatestEpoch();
      
      const now = Date.now();
      const startTime = new Date(epoch.start_time * 1000).getTime();
      const endTime = new Date(epoch.end_time * 1000).getTime();
      const progress = Math.min(100, Math.max(0, ((now - startTime) / (endTime - startTime)) * 100));
      
          return {
        epoch: epoch.epoch,
        startTime,
        endTime,
        progress
      };
    } catch (error) {
      console.error('Error getting epoch info:', error);
      throw error;
    }
  }

  /**
   * Get latest Cardano block (for EUTXO stream visualization)
   */
  async getLatestBlock(): Promise<{ hash: string; height: number; time: number; size?: number; tx_count?: number }> {
    const data = await this.request<any>('/blocks/latest');
    return {
      hash: data.hash,
      height: data.height,
      time: data.time,
      size: data.size,
      tx_count: data.tx_count
    };
  }
}

export default BlockfrostService.getInstance();
