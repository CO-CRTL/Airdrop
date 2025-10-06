import { client } from '../aws-config';

export interface FanCount {
  userId: string;
  coinType: string;
  fansToday: number;
  totalFans: number;
  lastUpdated: string;
}

export interface DailyFanRecord {
  userId: string;
  coinType: string;
  fans: number;
  date: string; // YYYY-MM-DD format
}

class FanService {
  private static instance: FanService;
  private fanCache: Map<string, FanCount> = new Map();
  private readonly DEBOUNCE_MS = 1000;
  private debounceTimers: Map<string, NodeJS.Timeout> = new Map();

  static getInstance(): FanService {
    if (!FanService.instance) {
      FanService.instance = new FanService();
    }
    return FanService.instance;
  }

  private getCacheKey(userId: string, coinType: string): string {
    return `${userId}-${coinType}`;
  }

  private getTodayUTC(): string {
    return new Date().toISOString().split('T')[0];
  }

  private async getOrCreateFanCount(userId: string, coinType: string): Promise<FanCount> {
    const cacheKey = this.getCacheKey(userId, coinType);
    const today = this.getTodayUTC();

    // Check cache first
    if (this.fanCache.has(cacheKey)) {
      const cached = this.fanCache.get(cacheKey)!;
      if (cached.lastUpdated.startsWith(today)) {
        return cached;
      }
    }

    try {
      // Get today's fan record
      const { data: todayRecords } = await (client as any).models.DailyFanRecord.list({
        filter: {
          userId: { eq: userId },
          coinType: { eq: coinType },
          date: { eq: today }
        },
        limit: 1
      });

      // Get total fans from all historical records
      const { data: allRecords } = await (client as any).models.DailyFanRecord.list({
        filter: {
          userId: { eq: userId },
          coinType: { eq: coinType }
        }
      });

      const fansToday = todayRecords && todayRecords.length > 0 ? todayRecords[0].fans : 0;
      const totalFans = allRecords ? allRecords.reduce((sum: number, record: any) => sum + record.fans, 0) : 0;

      const fanCount: FanCount = {
        userId,
        coinType,
        fansToday,
        totalFans,
        lastUpdated: new Date().toISOString()
      };

      this.fanCache.set(cacheKey, fanCount);
      return fanCount;
    } catch (error) {
      console.error('Error fetching fan count:', error);
      return {
        userId,
        coinType,
        fansToday: 0,
        totalFans: 0,
        lastUpdated: new Date().toISOString()
      };
    }
  }

  async addFan(userId: string, coinType: string): Promise<void> {
    const cacheKey = this.getCacheKey(userId, coinType);
    
    // Debounce rapid fan additions
    if (this.debounceTimers.has(cacheKey)) {
      clearTimeout(this.debounceTimers.get(cacheKey)!);
    }

    const timer = setTimeout(async () => {
      try {
        const today = this.getTodayUTC();
        const fanCount = await this.getOrCreateFanCount(userId, coinType);
        
        // Increment today's count
        const newFansToday = fanCount.fansToday + 1;
        const newTotalFans = fanCount.totalFans + 1;

        // Update today's record
        const { data: existingRecord } = await (client as any).models.DailyFanRecord.list({
          filter: {
            userId: { eq: userId },
            coinType: { eq: coinType },
            date: { eq: today }
          },
          limit: 1
        });

        if (existingRecord && existingRecord.length > 0) {
          await (client as any).models.DailyFanRecord.update({
            id: existingRecord[0].id,
            fans: newFansToday
          });
        } else {
          await (client as any).models.DailyFanRecord.create({
            userId,
            coinType,
            fans: newFansToday,
            date: today
          });
        }

        // Update cache
        const updatedCount: FanCount = {
          userId,
          coinType,
          fansToday: newFansToday,
          totalFans: newTotalFans,
          lastUpdated: new Date().toISOString()
        };
        this.fanCache.set(cacheKey, updatedCount);

      } catch (error) {
        console.error('Error adding fan:', error);
      }
    }, this.DEBOUNCE_MS);

    this.debounceTimers.set(cacheKey, timer);
  }

  async getFansToday(userId: string, coinType: string): Promise<number> {
    const fanCount = await this.getOrCreateFanCount(userId, coinType);
    return fanCount.fansToday;
  }

  async getTotalFans(userId: string, coinType: string): Promise<number> {
    const fanCount = await this.getOrCreateFanCount(userId, coinType);
    return fanCount.totalFans;
  }

  async getAllFansToday(userId: string): Promise<number> {
    try {
      const today = this.getTodayUTC();
      const { data: records } = await (client as any).models.DailyFanRecord.list({
        filter: {
          userId: { eq: userId },
          date: { eq: today }
        }
      });

      return records ? records.reduce((sum: number, record: any) => sum + record.fans, 0) : 0;
    } catch (error) {
      console.error('Error getting all fans today:', error);
      return 0;
    }
  }

  async getAllTotalFans(userId: string): Promise<number> {
    try {
      const { data: records } = await (client as any).models.DailyFanRecord.list({
        filter: {
          userId: { eq: userId }
        }
      });

      return records ? records.reduce((sum: number, record: any) => sum + record.fans, 0) : 0;
    } catch (error) {
      console.error('Error getting all total fans:', error);
      return 0;
    }
  }

  async getKOTLForType(coinType: string): Promise<{ userId: string; fans: number } | null> {
    try {
      const today = this.getTodayUTC();
      const { data: records } = await (client as any).models.DailyFanRecord.list({
        filter: {
          coinType: { eq: coinType },
          date: { eq: today }
        }
      });

      if (!records || records.length === 0) {
        return null;
      }

      // Find the user with the most fans today for this type
      const topRecord = records.reduce((max: any, record: any) => 
        record.fans > max.fans ? record : max
      );

      return {
        userId: topRecord.userId,
        fans: topRecord.fans
      };
    } catch (error) {
      console.error('Error getting KOTL for type:', error);
      return null;
    }
  }

  // Clear cache when day changes
  clearCache(): void {
    this.fanCache.clear();
  }
}

export default FanService;
