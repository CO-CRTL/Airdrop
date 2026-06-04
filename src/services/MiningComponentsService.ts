class MiningComponentsService {
  async getMiningSummary(): Promise<Record<string, unknown>> {
    return {};
  }

  async connectWallet(_address: string, _transactionHash?: string): Promise<boolean> {
    return false;
  }
}

export default new MiningComponentsService();
