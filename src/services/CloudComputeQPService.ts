/**
 * Cloud Compute QP Service
 * - Cloud compute is currently receiving QP
 * - For everyone including cloud service wallet
 * - Everyone gets QP including end user
 * - Everyone down the chain (and up!) gets QP
 */

export interface CloudComputeQP {
  cloudServiceWallet: string;
  endUserWallet: string;
  computeHours: number;
  cloudServiceQP: number;
  endUserQP: number;
  totalQP: number;
}

class CloudComputeQPService {
  private static instance: CloudComputeQPService;
  private qpRecords: Map<string, number> = new Map();

  private constructor() {}

  public static getInstance(): CloudComputeQPService {
    if (!CloudComputeQPService.instance) {
      CloudComputeQPService.instance = new CloudComputeQPService();
    }
    return CloudComputeQPService.instance;
  }

  /**
   * Distribute QP for cloud compute
   */
  async distributeCloudComputeQP(params: {
    cloudServiceWallet: string;
    endUserWallet: string;
    computeHours: number;
  }): Promise<CloudComputeQP> {
    // Cloud compute is currently receiving QP
    // For everyone including cloud service wallet
    // Everyone gets QP including end user
    // Everyone down the chain (and up!) gets QP

    const baseQP = params.computeHours * 0.5; // Example: 0.5 QP per hour

    // Cloud service wallet gets QP
    const cloudServiceQP = baseQP * 0.5;
    await this.addQP(params.cloudServiceWallet, cloudServiceQP, 'cloud_compute');

    // End user gets QP
    const endUserQP = baseQP * 0.5;
    await this.addQP(params.endUserWallet, endUserQP, 'cloud_compute');

    return {
      cloudServiceWallet: params.cloudServiceWallet,
      endUserWallet: params.endUserWallet,
      computeHours: params.computeHours,
      cloudServiceQP,
      endUserQP,
      totalQP: baseQP,
    };
  }

  /**
   * Get QP for wallet
   */
  async getQP(walletAddress: string): Promise<number> {
    return this.qpRecords.get(walletAddress) || 0;
  }

  /**
   * Add QP to wallet
   */
  private async addQP(walletAddress: string, amount: number, source: string): Promise<void> {
    const current = this.qpRecords.get(walletAddress) || 0;
    this.qpRecords.set(walletAddress, current + amount);
    
    // Log QP addition
    console.log(`Added ${amount} QP to ${walletAddress} from ${source}`);
  }
}

export default CloudComputeQPService.getInstance();

