import PortfolioService from './PortfolioService';

export interface PyBalanceData {
  totalPy: number;
  dailyPy: number;
  weeklyPy: number;
  monthlyPy: number;
  breakdown: {
    active: number;
    connect: number;
    bonuses: number;
    airdrops: number;
  };
  lastUpdated: string;
}

export interface PyRewardItem {
  id: string;
  date: string;
  type: 'active' | 'connect' | 'bonus' | 'airdrop';
  amount: number;
  description: string;
  adaValue: number;
}

class PyBalanceService {
  private static instance: PyBalanceService;

  private constructor() {}

  public static getInstance(): PyBalanceService {
    if (!PyBalanceService.instance) {
      PyBalanceService.instance = new PyBalanceService();
    }
    return PyBalanceService.instance;
  }

  /**
   * Get standardized Py balance for a user
   */
  public async getUserPyBalance(userId: string): Promise<PyBalanceData> {
    try {
      const dailyBreakdown = await PortfolioService.getDailyBreakdown(userId);
      
      // Process all daily rewards to extract Py data
      const pyRewards = this.extractPyRewards(dailyBreakdown);
      
      // Calculate totals
      const totalPy = pyRewards.reduce((sum, reward) => sum + reward.amount, 0);
      
      // Calculate daily Py (today)
      const today = new Date().toISOString().split('T')[0];
      const dailyPy = pyRewards
        .filter(reward => reward.date === today)
        .reduce((sum, reward) => sum + reward.amount, 0);
      
      // Calculate weekly Py (last 7 days)
      const weekAgo = new Date();
      weekAgo.setDate(weekAgo.getDate() - 7);
      const weeklyPy = pyRewards
        .filter(reward => new Date(reward.date) >= weekAgo)
        .reduce((sum, reward) => sum + reward.amount, 0);
      
      // Calculate monthly Py (last 30 days)
      const monthAgo = new Date();
      monthAgo.setDate(monthAgo.getDate() - 30);
      const monthlyPy = pyRewards
        .filter(reward => new Date(reward.date) >= monthAgo)
        .reduce((sum, reward) => sum + reward.amount, 0);
      
      // Calculate breakdown by type
      const breakdown = {
        active: pyRewards
          .filter(reward => reward.type === 'active')
          .reduce((sum, reward) => sum + reward.amount, 0),
        connect: pyRewards
          .filter(reward => reward.type === 'connect')
          .reduce((sum, reward) => sum + reward.amount, 0),
        bonuses: pyRewards
          .filter(reward => reward.type === 'bonus')
          .reduce((sum, reward) => sum + reward.amount, 0),
        airdrops: pyRewards
          .filter(reward => reward.type === 'airdrop')
          .reduce((sum, reward) => sum + reward.amount, 0),
      };
      
      return {
        totalPy,
        dailyPy,
        weeklyPy,
        monthlyPy,
        breakdown,
        lastUpdated: new Date().toISOString()
      };
    } catch (error) {
      console.error('Error getting Py balance:', error);
      return {
        totalPy: 0,
        dailyPy: 0,
        weeklyPy: 0,
        monthlyPy: 0,
        breakdown: {
          active: 0,
          connect: 0,
          bonuses: 0,
          airdrops: 0
        },
        lastUpdated: new Date().toISOString()
      };
    }
  }

  /**
   * Get Py rewards for a specific date range
   */
  public async getPyRewards(userId: string, startDate: string, endDate: string): Promise<PyRewardItem[]> {
    try {
      const dailyBreakdown = await PortfolioService.getDailyBreakdown(userId);
      
      return dailyBreakdown
        .filter(day => day.dateUtc >= startDate && day.dateUtc <= endDate)
        .flatMap(day => this.extractPyRewardsFromDay(day))
        .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
    } catch (error) {
      console.error('Error getting Py rewards:', error);
      return [];
    }
  }

  /**
   * Get previous day Py for airdrop calculations
   */
  public async getPreviousDayPy(userId: string): Promise<number> {
    try {
      const dailyBreakdown = await PortfolioService.getDailyBreakdown(userId);
      
      const yesterday = new Date();
      yesterday.setUTCDate(yesterday.getUTCDate() - 1);
      const yesterdayStr = yesterday.toISOString().split('T')[0];
      
      const yesterdayData = dailyBreakdown.find(day => day.dateUtc === yesterdayStr);
      if (!yesterdayData) return 0;
      
      const pyRewards = this.extractPyRewardsFromDay(yesterdayData);
      return pyRewards.reduce((sum, reward) => sum + reward.amount, 0);
    } catch (error) {
      console.error('Error getting previous day Py:', error);
      return 0;
    }
  }

  /**
   * Extract Py rewards from daily breakdown data
   */
  private extractPyRewards(dailyBreakdown: any[]): PyRewardItem[] {
    return dailyBreakdown.flatMap(day => this.extractPyRewardsFromDay(day));
  }

  /**
   * Extract Py rewards from a single day
   */
  private extractPyRewardsFromDay(day: any): PyRewardItem[] {
    if (!day.items || !Array.isArray(day.items)) return [];
    
    return day.items
      .filter((item: any) => this.isPyRelated(item))
      .map((item: any) => this.convertToPyReward(item, day.dateUtc));
  }

  /**
   * Check if an item is Py-related
   */
  private isPyRelated(item: any): boolean {
    const label = (item?.label || '').toString().toLowerCase();
    return label.includes('py') || 
           label.includes('mining') || 
           label.includes('play') || 
           label.includes('earn') ||
           label.includes('active') ||
           label.includes('connect');
  }

  /**
   * Convert item to Py reward
   */
  private convertToPyReward(item: any, date: string): PyRewardItem {
    const label = (item?.label || '').toString().toLowerCase();
    const adaAmount = Math.abs(Number(item?.adaAmount || 0));
    
    // Determine type and amount
    let type: 'active' | 'connect' | 'bonus' | 'airdrop';
    let amount: number;
    
    if (label.includes('active')) {
      type = 'active';
      amount = 10; // Fixed 10 Py for Active
    } else if (label.includes('connect')) {
      type = 'connect';
      amount = 10; // Fixed 10 Py for Connect
    } else if (label.includes('bonus')) {
      type = 'bonus';
      amount = adaAmount; // 1:1 conversion for bonuses
    } else if (label.includes('airdrop')) {
      type = 'airdrop';
      amount = adaAmount; // 1:1 conversion for airdrops
    } else {
      type = 'bonus';
      amount = adaAmount; // Default 1:1 conversion
    }
    
    return {
      id: `${type}_${date}_${Date.now()}`,
      date,
      type,
      amount,
      description: item.label,
      adaValue: adaAmount
    };
  }

  /**
   * Calculate today's minimum airdrop based on previous day Py
   */
  public async getTodayMinAirdrop(userId: string): Promise<number> {
    const prevDayPy = await this.getPreviousDayPy(userId);
    return Math.floor(prevDayPy / 10) * 0.00001;
  }

  /**
   * Get Py balance summary for display
   */
  public async getPyBalanceSummary(userId: string): Promise<{
    totalPy: number;
    dailyPy: number;
    formattedTotal: string;
    formattedDaily: string;
  }> {
    const balance = await this.getUserPyBalance(userId);
    
    return {
      totalPy: balance.totalPy,
      dailyPy: balance.dailyPy,
      formattedTotal: balance.totalPy.toFixed(2),
      formattedDaily: balance.dailyPy.toFixed(2)
    };
  }
}

export default PyBalanceService.getInstance();
