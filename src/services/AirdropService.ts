export interface AirdropClaim {
  id: string;
  claimedAt: string;
  amount: number;
  tokenName?: string;
}

class AirdropService {
  private static instance: AirdropService;

  static getInstance(): AirdropService {
    if (!AirdropService.instance) {
      AirdropService.instance = new AirdropService();
    }
    return AirdropService.instance;
  }

  async getUserAirdropClaims(_userId: string): Promise<AirdropClaim[]> {
    return [];
  }
}

export default AirdropService;
