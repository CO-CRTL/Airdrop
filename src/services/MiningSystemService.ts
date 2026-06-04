export interface MiningRates {
  baseRates: {
    connect: number;
    active: number;
  };
  bonuses: {
    chain: {
      consecutiveDays: number;
    };
  };
}

export interface WalletStakeInfo {
  isStaked: boolean;
  stakePoolId?: string;
  epoch?: number;
}

const DEFAULT_MINING_RATES: MiningRates = {
  baseRates: {
    connect: 0,
    active: 0,
  },
  bonuses: {
    chain: {
      consecutiveDays: 0,
    },
  },
};

class MiningSystemService {
  getMiningRates(): MiningRates {
    return DEFAULT_MINING_RATES;
  }

  calculateTotalMiningRate(): number {
    const rates = this.getMiningRates();
    return rates.baseRates.connect + rates.baseRates.active;
  }

  async checkWalletStaking(_address: string): Promise<WalletStakeInfo> {
    return {
      isStaked: false,
    };
  }
}

export default new MiningSystemService();
