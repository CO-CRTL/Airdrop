export interface StepAwardRecord {
  userId: string;
  step: 'start' | 'play' | 'ad' | 'sign' | 'active';
  awardedPy: number;
  txHash?: string;
  createdAt: string;
}

class RewardsLedgerService {
  private static instance: RewardsLedgerService;

  // In-memory placeholder; replace with persistent storage
  private stepAwards: Map<string, StepAwardRecord> = new Map();
  private usedTxHashes: Set<string> = new Set();

  static getInstance(): RewardsLedgerService {
    if (!RewardsLedgerService.instance) {
      RewardsLedgerService.instance = new RewardsLedgerService();
    }
    return RewardsLedgerService.instance;
  }

  getAwardKey(userId: string, step: StepAwardRecord['step']): string {
    return `${userId}:${step}`;
  }

  hasAward(userId: string, step: StepAwardRecord['step']): boolean {
    return this.stepAwards.has(this.getAwardKey(userId, step));
  }

  hasTxBeenUsed(txHash: string): boolean {
    if (!txHash) return false;
    return this.usedTxHashes.has(txHash.toLowerCase());
  }

  recordAward(record: StepAwardRecord): boolean {
    const key = this.getAwardKey(record.userId, record.step);
    if (this.stepAwards.has(key)) {
      return false; // idempotent: already awarded
    }
    if (record.txHash) {
      const lowered = record.txHash.toLowerCase();
      if (this.usedTxHashes.has(lowered)) {
        return false; // duplicate tx across users
      }
      this.usedTxHashes.add(lowered);
    }

    this.stepAwards.set(key, {
      ...record,
      createdAt: new Date().toISOString(),
    });
    return true;
  }
}

export default RewardsLedgerService.getInstance();


