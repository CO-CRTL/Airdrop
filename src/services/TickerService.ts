import { client } from '../aws-config';

export interface TickerCount {
  userId: string;
  coinType: string;
  tickersToday: number;
  totalTickers: number;
  lastUpdated: string;
}

export interface DailyTickerRecord {
  userId: string;
  coinType: string;
  tickers: number;
  date: string; // YYYY-MM-DD format
}

class TickerService {
  private static instance: TickerService;
  private tickerCache: Map<string, TickerCount> = new Map();
  private readonly DEBOUNCE_MS = 1000;
  private debounceTimers: Map<string, NodeJS.Timeout> = new Map();

  static getInstance(): TickerService {
    if (!TickerService.instance) {
      TickerService.instance = new TickerService();
    }
    return TickerService.instance;
  }

  private getCacheKey(userId: string, coinType: string): string {
    return `${userId}-${coinType}`;
  }

  private getTodayUTC(): string {
    return new Date().toISOString().split('T')[0];
  }

  private async getOrCreateTickerCount(userId: string, coinType: string): Promise<TickerCount> {
    const cacheKey = this.getCacheKey(userId, coinType);
    const today = this.getTodayUTC();

    // Check cache first
    if (this.tickerCache.has(cacheKey)) {
      const cached = this.tickerCache.get(cacheKey)!;
      if (cached.lastUpdated.startsWith(today)) {
        return cached;
      }
    }

    try {
      // Get today's ticker record
      const { data: todayRecords } = await (client as any).models.DailyTickerRecord.list({
        filter: {
          userId: { eq: userId },
          coinType: { eq: coinType },
          date: { eq: today }
        },
        limit: 1
      });

      // Get total tickers from all historical records
      const { data: allRecords } = await (client as any).models.DailyTickerRecord.list({
        filter: {
          userId: { eq: userId },
          coinType: { eq: coinType }
        }
      });

      const tickersToday = todayRecords && todayRecords.length > 0 ? todayRecords[0].tickers : 0;
      const totalTickers = allRecords ? allRecords.reduce((sum: number, record: any) => sum + record.tickers, 0) : 0;

      const tickerCount: TickerCount = {
        userId,
        coinType,
        tickersToday,
        totalTickers,
        lastUpdated: new Date().toISOString()
      };

      this.tickerCache.set(cacheKey, tickerCount);
      return tickerCount;
    } catch (error) {
      console.error('Error fetching ticker count:', error);
      return {
        userId,
        coinType,
        tickersToday: 0,
        totalTickers: 0,
        lastUpdated: new Date().toISOString()
      };
    }
  }

  async addTicker(userId: string, coinType: string): Promise<void> {
    const cacheKey = this.getCacheKey(userId, coinType);
    
    // Debounce rapid ticker additions
    if (this.debounceTimers.has(cacheKey)) {
      clearTimeout(this.debounceTimers.get(cacheKey)!);
    }

    const timer = setTimeout(async () => {
      try {
        const today = this.getTodayUTC();
        const tickerCount = await this.getOrCreateTickerCount(userId, coinType);
        
        // Increment today's count
        const newTickersToday = tickerCount.tickersToday + 1;
        const newTotalTickers = tickerCount.totalTickers + 1;

        // Update today's record
        const { data: existingRecord } = await (client as any).models.DailyTickerRecord.list({
          filter: {
            userId: { eq: userId },
            coinType: { eq: coinType },
            date: { eq: today }
          },
          limit: 1
        });

        if (existingRecord && existingRecord.length > 0) {
          await (client as any).models.DailyTickerRecord.update({
            id: existingRecord[0].id,
            tickers: newTickersToday
          });
        } else {
          await (client as any).models.DailyTickerRecord.create({
            userId,
            coinType,
            tickers: newTickersToday,
            date: today
          });
        }

        // Update cache
        const updatedCount: TickerCount = {
          userId,
          coinType,
          tickersToday: newTickersToday,
          totalTickers: newTotalTickers,
          lastUpdated: new Date().toISOString()
        };
        this.tickerCache.set(cacheKey, updatedCount);

        this.debounceTimers.delete(cacheKey);
      } catch (error) {
        console.error('Error adding ticker:', error);
        this.debounceTimers.delete(cacheKey);
      }
    }, this.DEBOUNCE_MS);

    this.debounceTimers.set(cacheKey, timer);
  }

  async getTickersToday(userId: string, coinType: string): Promise<number> {
    const tickerCount = await this.getOrCreateTickerCount(userId, coinType);
    return tickerCount.tickersToday;
  }

  async getTotalTickers(userId: string, coinType: string): Promise<number> {
    const tickerCount = await this.getOrCreateTickerCount(userId, coinType);
    return tickerCount.totalTickers;
  }

  async getAllTickersToday(userId: string): Promise<number> {
    try {
      const today = this.getTodayUTC();
      const { data: records } = await (client as any).models.DailyTickerRecord.list({
        filter: {
          userId: { eq: userId },
          date: { eq: today }
        }
      });

      return records ? records.reduce((sum: number, record: any) => sum + record.tickers, 0) : 0;
    } catch (error) {
      console.error('Error getting all tickers today:', error);
      return 0;
    }
  }

  async getAllTotalTickers(userId: string): Promise<number> {
    try {
      const { data: records } = await (client as any).models.DailyTickerRecord.list({
        filter: {
          userId: { eq: userId }
        }
      });

      return records ? records.reduce((sum: number, record: any) => sum + record.tickers, 0) : 0;
    } catch (error) {
      console.error('Error getting all total tickers:', error);
      return 0;
    }
  }

  async getKOTLForType(coinType: string): Promise<{ userId: string; tickers: number } | null> {
    try {
      const today = this.getTodayUTC();
      const { data: records } = await (client as any).models.DailyTickerRecord.list({
        filter: {
          coinType: { eq: coinType },
          date: { eq: today }
        }
      });

      if (!records || records.length === 0) {
        return null;
      }

      // Find the user with the most tickers today for this type
      const topRecord = records.reduce((max: any, record: any) => 
        record.tickers > max.tickers ? record : max
      );

      return {
        userId: topRecord.userId,
        tickers: topRecord.tickers
      };
    } catch (error) {
      console.error('Error getting KOTL for type:', error);
      return null;
    }
  }

  clearCache(): void {
    this.tickerCache.clear();
    this.debounceTimers.forEach(timer => clearTimeout(timer));
    this.debounceTimers.clear();
  }
}

export default TickerService;
