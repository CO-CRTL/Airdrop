import { getCurrentUser } from 'aws-amplify/auth';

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
    return this.request<any[]>(`/addresses/${address}/utxos`);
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
    return this.request<BlockfrostTx>(`/txs/${hash}`);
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
    return this.request<any>('/epochs/latest');
  }
}

export default BlockfrostService.getInstance();
