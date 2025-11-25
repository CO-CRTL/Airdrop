/**
 * CO Token Definition Service
 * 
 * CO = 2k ADA airdrop value
 * 2,000 ADA airdrop value = 1 CO token
 */

export interface COTokenDefinition {
  adaValuePerCO: number; // 2000 ADA = 1 CO
  coPerAirdrop: (adaValue: number) => number;
  definition: string;
}

class COTokenDefinitionService {
  private static instance: COTokenDefinitionService;
  private readonly ADA_VALUE_PER_CO = 2000; // 2k ADA = 1 CO

  private constructor() {}

  public static getInstance(): COTokenDefinitionService {
    if (!COTokenDefinitionService.instance) {
      COTokenDefinitionService.instance = new COTokenDefinitionService();
    }
    return COTokenDefinitionService.instance;
  }

  /**
   * Get CO token definition
   */
  getCODefinition(): COTokenDefinition {
    return {
      adaValuePerCO: this.ADA_VALUE_PER_CO,
      coPerAirdrop: (adaValue: number) => this.calculateCOFromAirdrop(adaValue),
      definition: '2k ADA airdrop value = 1 CO',
    };
  }

  /**
   * Calculate CO tokens from airdrop ADA value
   * @param adaValue Total ADA value of airdrop
   * @returns CO tokens (2k ADA = 1 CO)
   */
  calculateCOFromAirdrop(adaValue: number): number {
    return Math.floor(adaValue / this.ADA_VALUE_PER_CO);
  }

  /**
   * Calculate ADA value needed for CO tokens
   * @param coTokens Desired CO tokens
   * @returns ADA value needed
   */
  calculateADAForCO(coTokens: number): number {
    return coTokens * this.ADA_VALUE_PER_CO;
  }

  /**
   * Check if airdrop qualifies for CO minting
   * @param adaValue Total ADA value of airdrop
   * @returns true if airdrop value >= 2k ADA
   */
  qualifiesForCO(adaValue: number): boolean {
    return adaValue >= this.ADA_VALUE_PER_CO;
  }
}

export default COTokenDefinitionService;


