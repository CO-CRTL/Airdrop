/**
 * Burn Address Service
 * 
 * Provides burn/dead addresses for each chain where wallets are locked
 * Keys are thrown away - wallets permanently locked on source chains
 */

export interface BurnAddress {
  chain: string;
  address: string;
  type: 'dead_address' | 'burn_contract' | 'op_return';
  description: string;
  verified: boolean;
}

export default class BurnAddressService {
  private static instance: BurnAddressService;

  // Burn addresses for each chain (keys thrown away)
  private readonly BURN_ADDRESSES: Record<string, BurnAddress> = {
    ethereum: {
      chain: 'ethereum',
      address: '0x000000000000000000000000000000000000dEaD',
      type: 'dead_address',
      description: 'Ethereum dead address - provably unspendable',
      verified: true,
    },
    bitcoin: {
      chain: 'bitcoin',
      address: '1BitcoinEaterAddressDontSendf59kuE',
      type: 'dead_address',
      description: 'Bitcoin dead address - provably unspendable',
      verified: true,
    },
    solana: {
      chain: 'solana',
      address: '11111111111111111111111111111111',
      type: 'dead_address',
      description: 'Solana system program - burn address',
      verified: true,
    },
    polygon: {
      chain: 'polygon',
      address: '0x000000000000000000000000000000000000dEaD',
      type: 'dead_address',
      description: 'Polygon dead address - provably unspendable',
      verified: true,
    },
    bsc: {
      chain: 'bsc',
      address: '0x000000000000000000000000000000000000dEaD',
      type: 'dead_address',
      description: 'BSC dead address - provably unspendable',
      verified: true,
    },
    avalanche: {
      chain: 'avalanche',
      address: '0x000000000000000000000000000000000000dEaD',
      type: 'dead_address',
      description: 'Avalanche dead address - provably unspendable',
      verified: true,
    },
    arbitrum: {
      chain: 'arbitrum',
      address: '0x000000000000000000000000000000000000dEaD',
      type: 'dead_address',
      description: 'Arbitrum dead address - provably unspendable',
      verified: true,
    },
    optimism: {
      chain: 'optimism',
      address: '0x000000000000000000000000000000000000dEaD',
      type: 'dead_address',
      description: 'Optimism dead address - provably unspendable',
      verified: true,
    },
  };

  private constructor() {}

  public static getInstance(): BurnAddressService {
    if (!BurnAddressService.instance) {
      BurnAddressService.instance = new BurnAddressService();
    }
    return BurnAddressService.instance;
  }

  /**
   * Get burn address for a specific chain
   */
  getBurnAddress(chain: string): BurnAddress | null {
    return this.BURN_ADDRESSES[chain.toLowerCase()] || null;
  }

  /**
   * Get all burn addresses
   */
  getAllBurnAddresses(): BurnAddress[] {
    return Object.values(this.BURN_ADDRESSES);
  }

  /**
   * Verify burn address is valid for chain
   */
  verifyBurnAddress(chain: string, address: string): boolean {
    const burnAddress = this.getBurnAddress(chain);
    if (!burnAddress) return false;
    return burnAddress.address.toLowerCase() === address.toLowerCase();
  }

  /**
   * Check if address is a known burn address
   */
  isBurnAddress(chain: string, address: string): boolean {
    return this.verifyBurnAddress(chain, address);
  }
}

