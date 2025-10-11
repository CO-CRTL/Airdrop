import crypto from 'crypto';

interface PinRecord {
  userId: string;
  salt: string;
  hash: string;
  createdAt: string;
  updatedAt: string;
}

class PinService {
  private static instance: PinService;

  private records: Map<string, PinRecord> = new Map();
  private attempts: Map<string, { count: number; until?: number }> = new Map();

  static getInstance(): PinService {
    if (!PinService.instance) {
      PinService.instance = new PinService();
    }
    return PinService.instance;
  }

  hasPin(userId: string): boolean {
    return this.records.has(userId);
  }

  getCurrentPin(userId: string): string | null {
    // In a real implementation, this would prompt the user for their PIN
    // For now, we'll return null and let the calling code handle PIN input
    return null;
  }

  setPin(userId: string, pin: string): { success: boolean; error?: string } {
    if (!/^\d{6}$/.test(pin)) {
      return { success: false, error: 'PIN must be 6 digits' };
    }
    const salt = crypto.randomBytes(16).toString('hex');
    const hash = this.hashPin(pin, salt);
    const timestamp = new Date().toISOString();
    this.records.set(userId, { userId, salt, hash, createdAt: timestamp, updatedAt: timestamp });
    this.attempts.delete(userId);
    return { success: true };
  }

  verifyPin(userId: string, pin: string): boolean {
    const lock = this.attempts.get(userId);
    const now = Date.now();
    if (lock?.until && now < lock.until) {
      return false;
    }

    const rec = this.records.get(userId);
    if (!rec) return false;
    const candidate = this.hashPin(pin, rec.salt);
    const ok = rec.hash === candidate;

    if (!ok) {
      const entry = this.attempts.get(userId) || { count: 0 };
      entry.count += 1;
      if (entry.count >= 5) {
        // 5 failed tries → 5 minute cooldown
        entry.until = now + 5 * 60 * 1000;
        entry.count = 0;
      }
      this.attempts.set(userId, entry);
      return false;
    }

    // success resets attempts
    this.attempts.delete(userId);
    rec.updatedAt = new Date().toISOString();
    this.records.set(userId, rec);
    return true;
  }

  private hashPin(pin: string, salt: string): string {
    const key = crypto.scryptSync(pin, salt, 32, { N: 1 << 14, r: 8, p: 1 });
    return key.toString('hex');
  }
}

export default PinService.getInstance();
