/**
 * Most Celebrated Holiday Service
 * 
 * Displays the most celebrated holiday for said day
 * Easter and Xmas as anomalies
 * Hover to see all holidays on the day (like coin stack)
 * Icon is the most celebrated
 * Unified system with everyone on the same Icon/Emoji
 * Cementing culture into everyone
 */

import HolidayService, { Holiday } from './HolidayService';

export interface MostCelebratedHoliday {
  date: Date;
  mostCelebrated: Holiday; // Most celebrated holiday
  allHolidays: Holiday[]; // All holidays on this day (for hover)
  icon: string; // Unified icon/emoji
  emoji: string; // Emoji for display
  celebrationCount: number; // How many countries celebrate
  isAnomaly: boolean; // Easter or Xmas
}

export default class MostCelebratedHolidayService {
  private static instance: MostCelebratedHolidayService;
  private holidayService: HolidayService;
  
  // Anomalies (Easter and Xmas)
  private readonly ANOMALIES = ['Easter', 'Christmas'];

  private constructor() {
    this.holidayService = HolidayService.getInstance();
  }

  public static getInstance(): MostCelebratedHolidayService {
    if (!MostCelebratedHolidayService.instance) {
      MostCelebratedHolidayService.instance = new MostCelebratedHolidayService();
    }
    return MostCelebratedHolidayService.instance;
  }

  /**
   * Get most celebrated holiday for today
   * Unified system with everyone on the same Icon/Emoji
   */
  async getMostCelebratedHoliday(countryCode: string): Promise<MostCelebratedHoliday | null> {
    try {
      const today = new Date();
      const holidays = await this.holidayService.getHolidaysForCountry(countryCode);
      
      // Get all holidays happening today
      const todayHolidays = holidays.filter(holiday => {
        const holidayDate = new Date(holiday.date);
        return (
          holidayDate.getDate() === today.getDate() &&
          holidayDate.getMonth() === today.getMonth() &&
          holidayDate.getFullYear() === today.getFullYear()
        );
      });

      if (todayHolidays.length === 0) {
        return null;
      }

      // Check for anomalies (Easter and Xmas)
      const anomaly = todayHolidays.find(h => this.ANOMALIES.includes(h.name));
      
      // Determine most celebrated (by country count or global status)
      const mostCelebrated = this.determineMostCelebrated(todayHolidays, anomaly);

      // Get unified icon/emoji
      const { icon, emoji } = this.getUnifiedIcon(mostCelebrated);

      return {
        date: today,
        mostCelebrated,
        allHolidays: todayHolidays, // For hover display (like coin stack)
        icon,
        emoji,
        celebrationCount: this.getCelebrationCount(mostCelebrated),
        isAnomaly: !!anomaly,
      };
    } catch (error) {
      console.error('Error getting most celebrated holiday:', error);
      return null;
    }
  }

  /**
   * Determine most celebrated holiday
   * For globalism and peace - displays the most celebrated holiday for said day
   * Easter and Xmas as anomalies
   */
  private determineMostCelebrated(holidays: Holiday[], anomaly?: Holiday): Holiday {
    // If there's an anomaly (Easter/Xmas), prioritize it
    if (anomaly) {
      return anomaly;
    }

    // For globalism and peace - find most celebrated (by country count)
    // Sort by celebration count (how many countries celebrate it)
    const sortedByCelebration = holidays.sort((a, b) => {
      const aCount = this.getCelebrationCount(a);
      const bCount = this.getCelebrationCount(b);
      return bCount - aCount;
    });

    // Return most celebrated
    return sortedByCelebration[0];
  }

  /**
   * Get unified icon/emoji (cementing culture into everyone)
   */
  private getUnifiedIcon(holiday: Holiday): { icon: string; emoji: string } {
    // Unified system - everyone sees the same icon/emoji
    const iconMap: Record<string, { icon: string; emoji: string }> = {
      'Christmas': { icon: 'snow', emoji: '🎄' },
      'Easter': { icon: 'egg', emoji: '🐣' },
      "New Year's Day": { icon: 'calendar', emoji: '🎉' },
      "International Women's Day": { icon: 'people', emoji: '👩' },
      "Valentine's Day": { icon: 'heart', emoji: '❤️' },
      "St. Patrick's Day": { icon: 'leaf', emoji: '☘️' },
      "International Workers' Day": { icon: 'construct', emoji: '🔧' },
      "Halloween": { icon: 'moon', emoji: '🎃' },
      "Thanksgiving": { icon: 'gift', emoji: '🦃' },
      "Diwali": { icon: 'sunny', emoji: '🪔' },
      "Chinese New Year": { icon: 'fire', emoji: '🐉' },
    };

    const defaultIcon = { icon: 'calendar', emoji: '📅' };
    return iconMap[holiday.name] || { icon: holiday.icon || defaultIcon.icon, emoji: defaultIcon.emoji };
  }

  /**
   * Get celebration count (how many countries celebrate)
   * For globalism and peace - determines most celebrated
   */
  private getCelebrationCount(holiday: Holiday): number {
    // For globalism and peace - count how many countries celebrate
    if (holiday.type === 'international') {
      return 150; // Most countries
    }
    if (holiday.type === 'public') {
      return 100; // Many countries
    }
    if (holiday.type === 'religious') {
      // Easter and Xmas are global
      if (holiday.name === 'Easter' || holiday.name === 'Christmas') {
        return 80; // Many countries
      }
      return 10; // Regional religious
    }
    // Country-specific holidays
    return holiday.countryCode ? 1 : 0;
  }

  /**
   * Get all holidays for hover (like coin stack display)
   */
  async getAllHolidaysForHover(countryCode: string, date: Date): Promise<Holiday[]> {
    const holidays = await this.holidayService.getHolidaysForCountry(countryCode);
    
    return holidays.filter(holiday => {
      const holidayDate = new Date(holiday.date);
      return (
        holidayDate.getDate() === date.getDate() &&
        holidayDate.getMonth() === date.getMonth() &&
        holidayDate.getFullYear() === date.getFullYear()
      );
    });
  }
}

