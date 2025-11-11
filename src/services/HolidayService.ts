/**
 * Holiday Service - Fetches public holidays, religious holidays, and special days by country
 * Uses Calendarific API for holiday data
 */

export interface Holiday {
  id: string;
  name: string;
  nameLocal?: string;
  date: Date;
  type: 'public' | 'religious' | 'national' | 'international' | 'observance' | 'seasonal';
  country: string;
  countryCode: string;
  description?: string;
  icon?: string;
  color?: string;
  isUpcoming: boolean;
  daysUntil?: number;
}

interface CachedHolidayData {
  holidays: Holiday[];
  timestamp: number;
  expiresAt: number;
}

class HolidayService {
  private static instance: HolidayService;
  
  // Cache holidays for 24 hours (they change yearly but are static within a year)
  private readonly CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours
  private holidayCache = new Map<string, CachedHolidayData>();

  // Special days that are global or important enough to show
  private readonly SPECIAL_DAYS: Array<{
    name: string;
    date: (year: number) => Date;
    type: Holiday['type'];
    countries?: string[];
    global: boolean;
    icon: string;
    color: string;
    description: string;
  }> = [
    {
      name: "International Women's Day",
      date: (year) => new Date(year, 2, 8), // March 8
      type: 'international',
      global: true,
      icon: 'people',
      color: '#E91E63',
      description: 'A global day celebrating the social, economic, cultural, and political achievements of women.'
    },
    {
      name: "St. Patrick's Day",
      date: (year) => new Date(year, 2, 17), // March 17
      type: 'religious',
      countries: ['IE', 'US', 'CA', 'GB', 'AU', 'NZ'],
      global: false,
      icon: 'leaf',
      color: '#00AA44',
      description: 'Cultural and religious celebration honoring St. Patrick, the patron saint of Ireland.'
    },
    {
      name: "Christmas",
      date: (year) => new Date(year, 11, 25), // December 25
      type: 'religious',
      global: true,
      icon: 'snow',
      color: '#DC2626',
      description: 'Christian holiday celebrating the birth of Jesus Christ, widely observed globally.'
    },
    {
      name: "New Year's Day",
      date: (year) => new Date(year, 0, 1), // January 1
      type: 'public',
      global: true,
      icon: 'calendar',
      color: '#3B82F6',
      description: 'First day of the year in the Gregorian calendar, celebrated worldwide.'
    },
    {
      name: "Easter",
      date: (year) => {
        // Simplified Easter calculation (approximate)
        const a = year % 19;
        const b = Math.floor(year / 100);
        const c = year % 100;
        const d = Math.floor(b / 4);
        const e = b % 4;
        const f = Math.floor((b + 8) / 25);
        const g = Math.floor((b - f + 1) / 3);
        const h = (19 * a + b - d - g + 15) % 30;
        const i = Math.floor(c / 4);
        const k = c % 4;
        const l = (32 + 2 * e + 2 * i - h - k) % 7;
        const m = Math.floor((a + 11 * h + 22 * l) / 451);
        const month = Math.floor((h + l - 7 * m + 114) / 31);
        const day = ((h + l - 7 * m + 114) % 31) + 1;
        return new Date(year, month - 1, day);
      },
      type: 'religious',
      global: true,
      icon: 'egg',
      color: '#10B981',
      description: 'Christian holiday celebrating the resurrection of Jesus Christ from the dead.'
    },
    {
      name: "International Workers' Day",
      date: (year) => new Date(year, 4, 1), // May 1
      type: 'international',
      global: true,
      icon: 'construct',
      color: '#F59E0B',
      description: 'International celebration of laborers and the working class.'
    },
    {
      name: "Halloween",
      date: (year) => new Date(year, 9, 31), // October 31
      type: 'observance',
      countries: ['US', 'CA', 'IE', 'GB', 'AU', 'NZ'],
      global: false,
      icon: 'moon',
      color: '#7C3AED',
      description: 'Annual celebration observed in many countries on the eve of All Saints Day.'
    },
    {
      name: "Valentine's Day",
      date: (year) => new Date(year, 1, 14), // February 14
      type: 'observance',
      global: true,
      icon: 'heart',
      color: '#EC4899',
      description: 'Day of romance and romantic love celebrated in many countries.'
    },
    {
      name: "Diwali",
      date: (year) => {
        // Approximate Diwali date (usually in October/November, varies by Hindu calendar)
        // This is a simplified calculation
        return new Date(year, 10, 12); // November 12 (approximate)
      },
      type: 'religious',
      countries: ['IN', 'NP', 'MY', 'SG', 'FJ', 'MU'],
      global: false,
      icon: 'sunny',
      color: '#FCD34D',
      description: 'Festival of Lights, major Hindu religious festival.'
    },
    {
      name: "Chinese New Year",
      date: (year) => {
        // Approximate - actual date varies by lunar calendar
        // Usually between January 21 and February 20
        return new Date(year, 0, 25); // January 25 (approximate)
      },
      type: 'religious',
      countries: ['CN', 'TW', 'HK', 'SG', 'MY', 'VN'],
      global: false,
      icon: 'fire',
      color: '#DC2626',
      description: 'Festival marking the start of a new year on the traditional Chinese calendar.'
    },
    {
      name: "Thanksgiving",
      date: (year) => {
        // Thanksgiving dates by country
        // 1st Sunday in October (Germany)
        // 2nd Monday in October (Canada)
        // 1st Thursday in November (Liberia)
        // Last Wednesday in November (Norfolk Island)
        // 4th Thursday in November (United States and Brazil)
        // Note: Kazakhstan (1st day of March) is NOT Thanksgiving - handled separately
        const now = new Date();
        const countryCode = now.getTimezoneOffset() < -300 ? 'US' : 'CA'; // Simplified detection
        return this.calculateThanksgivingDate(year, countryCode);
      },
      type: 'public',
      countries: ['DE', 'CA', 'LR', 'NF', 'US', 'BR'], // Removed KZ - not Thanksgiving
      global: false,
      icon: 'gift',
      color: '#F59E0B',
      description: 'Day of giving thanks and celebrating harvest.'
    },
    {
      name: "Kazakhstan National Day",
      date: (year) => new Date(year, 2, 1), // 1st day of March
      type: 'national',
      countries: ['KZ'],
      global: false,
      icon: 'flag',
      color: '#00AA44',
      description: 'Kazakhstan national holiday - crypto-friendly country with Asian ties.'
    }
  ];

  /**
   * Calculate Thanksgiving date based on country
   */
  private calculateThanksgivingDate(year: number, countryCode: string): Date {
    switch (countryCode) {
      case 'DE': // Germany - 1st Sunday in October
        const oct1 = new Date(year, 9, 1);
        const firstSundayOct = oct1.getDay() === 0 ? oct1 : new Date(year, 9, 1 + (7 - oct1.getDay()));
        return firstSundayOct;
      
      case 'CA': // Canada - 2nd Monday in October
        const oct1CA = new Date(year, 9, 1);
        const firstMondayOct = oct1CA.getDay() === 1 ? oct1CA : new Date(year, 9, 1 + ((1 - oct1CA.getDay() + 7) % 7));
        return new Date(firstMondayOct.getTime() + 7 * 24 * 60 * 60 * 1000); // Add 7 days for 2nd Monday
      
      case 'LR': // Liberia - 1st Thursday in November
        const nov1 = new Date(year, 10, 1);
        const firstThursdayNov = nov1.getDay() === 4 ? nov1 : new Date(year, 10, 1 + ((4 - nov1.getDay() + 7) % 7));
        return firstThursdayNov;
      
      case 'NF': // Norfolk Island - Last Wednesday in November
        const nov30 = new Date(year, 10, 30);
        const lastWednesdayNov = nov30.getDay() === 3 ? nov30 : new Date(year, 10, 30 - ((nov30.getDay() - 3 + 7) % 7));
        return lastWednesdayNov;
      
      case 'US': // United States - 4th Thursday in November
      case 'BR': // Brazil - 4th Thursday in November
      default:
        const nov1US = new Date(year, 10, 1);
        const firstThursdayNovUS = nov1US.getDay() === 4 ? nov1US : new Date(year, 10, 1 + ((4 - nov1US.getDay() + 7) % 7));
        return new Date(firstThursdayNovUS.getTime() + 3 * 7 * 24 * 60 * 60 * 1000); // Add 3 weeks for 4th Thursday
    }
  }

  private constructor() {
    // Clean up expired cache entries every hour
    setInterval(() => this.cleanExpiredCache(), 60 * 60 * 1000);
  }

  public static getInstance(): HolidayService {
    if (!HolidayService.instance) {
      HolidayService.instance = new HolidayService();
    }
    return HolidayService.instance;
  }

  /**
   * Get holidays for a specific country and year
   */
  public async getHolidaysForCountry(
    countryCode: string,
    year?: number,
    forceRefresh: boolean = false
  ): Promise<Holiday[]> {
    const currentYear = year || new Date().getFullYear();
    const cacheKey = `${countryCode}-${currentYear}`;

    // Check cache first
    if (!forceRefresh) {
      const cached = this.holidayCache.get(cacheKey);
      if (cached && cached.expiresAt > Date.now()) {
        console.log(`✅ Holiday cache HIT for ${countryCode}`);
        return this.markUpcomingHolidays(cached.holidays);
      }
    }

    const holidays: Holiday[] = [];

    try {
      // Get special global days
      this.SPECIAL_DAYS.forEach(day => {
        if (day.global || (day.countries && day.countries.includes(countryCode))) {
          // For Thanksgiving, use country-specific calculation
          const date = day.name === 'Thanksgiving' 
            ? this.calculateThanksgivingDate(currentYear, countryCode)
            : day.date(currentYear);
          
          holidays.push({
            id: `${day.name}-${countryCode}-${currentYear}`,
            name: day.name,
            date,
            type: day.type,
            country: this.getCountryName(countryCode),
            countryCode,
            description: day.description,
            icon: day.icon,
            color: day.color,
            isUpcoming: date >= new Date(),
            daysUntil: this.calculateDaysUntil(date)
          });
        }
      });

      // Try to fetch from API (Calendarific)
      try {
        const apiHolidays = await this.fetchHolidaysFromAPI(countryCode, currentYear);
        holidays.push(...apiHolidays);
      } catch (error) {
        console.warn(`Could not fetch holidays from API for ${countryCode}, using special days only:`, error);
      }

      // Sort by date
      const sortedHolidays = holidays.sort((a, b) => a.date.getTime() - b.date.getTime());

      // Cache the results
      this.holidayCache.set(cacheKey, {
        holidays: sortedHolidays,
        timestamp: Date.now(),
        expiresAt: Date.now() + this.CACHE_TTL
      });

      return this.markUpcomingHolidays(sortedHolidays);
    } catch (error) {
      console.error(`Error getting holidays for ${countryCode}:`, error);
      return holidays;
    }
  }

  /**
   * Get upcoming holidays for a country (next 30 days)
   */
  public async getUpcomingHolidays(
    countryCode: string,
    daysAhead: number = 30
  ): Promise<Holiday[]> {
    const holidays = await this.getHolidaysForCountry(countryCode);
    const now = new Date();
    const futureDate = new Date(now.getTime() + daysAhead * 24 * 60 * 60 * 1000);

    return holidays.filter(holiday => {
      const holidayDate = new Date(holiday.date);
      holidayDate.setHours(0, 0, 0, 0);
      return holidayDate >= now && holidayDate <= futureDate;
    });
  }

  /**
   * Get holidays happening today
   */
  public async getTodayHolidays(countryCode: string): Promise<Holiday[]> {
    const holidays = await this.getHolidaysForCountry(countryCode);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return holidays.filter(holiday => {
      const holidayDate = new Date(holiday.date);
      holidayDate.setHours(0, 0, 0, 0);
      return holidayDate.getTime() === today.getTime();
    });
  }

  /**
   * Fetch holidays from external API (Calendarific)
   */
  private async fetchHolidaysFromAPI(
    countryCode: string,
    year: number
  ): Promise<Holiday[]> {
    const calendarificKey = process.env.CALENDARIFIC_API_KEY;
    if (!calendarificKey) {
      return [];
    }

    try {
      const response = await fetch(
        `https://calendarific.com/api/v2/holidays?api_key=${calendarificKey}&country=${countryCode}&year=${year}`
      );

      if (!response.ok) {
        throw new Error(`Holiday API error: ${response.status}`);
      }

      const data = await response.json();
      return (data.response?.holidays || []).map((holiday: any) => ({
        id: `cal-${holiday.name}-${countryCode}-${year}-${holiday.date.iso}`,
        name: holiday.name,
        nameLocal: holiday.name,
        date: new Date(holiday.date.iso),
        type: this.mapHolidayType(holiday.type?.[0] || 'public'),
        country: this.getCountryName(countryCode),
        countryCode,
        description: holiday.description || undefined,
        isUpcoming: new Date(holiday.date.iso) >= new Date(),
        daysUntil: this.calculateDaysUntil(new Date(holiday.date.iso))
      }));
    } catch (error) {
      console.warn('Could not fetch from Calendarific:', error);
      return [];
    }
  }

  /**
   * Map API holiday type to our type system
   */
  private mapHolidayType(apiType: string): Holiday['type'] {
    const typeLower = apiType?.toLowerCase() || 'public';
    
    if (typeLower.includes('religious') || typeLower.includes('religion')) {
      return 'religious';
    }
    if (typeLower.includes('national') || typeLower.includes('independence')) {
      return 'national';
    }
    if (typeLower.includes('international') || typeLower.includes('global')) {
      return 'international';
    }
    if (typeLower.includes('observance') || typeLower.includes('observ')) {
      return 'observance';
    }
    if (typeLower.includes('season') || typeLower.includes('solstice')) {
      return 'seasonal';
    }
    
    return 'public';
  }

  /**
   * Get country name from code
   */
  private getCountryName(code: string): string {
    const countries: Record<string, string> = {
      'US': 'United States',
      'GB': 'United Kingdom',
      'CA': 'Canada',
      'AU': 'Australia',
      'NZ': 'New Zealand',
      'IE': 'Ireland',
      'IN': 'India',
      'CN': 'China',
      'JP': 'Japan',
      'KR': 'South Korea',
      'DE': 'Germany',
      'FR': 'France',
      'IT': 'Italy',
      'ES': 'Spain',
      'BR': 'Brazil',
      'MX': 'Mexico',
      'AR': 'Argentina',
      'ZA': 'South Africa',
      'NG': 'Nigeria',
      'EG': 'Egypt',
      'SA': 'Saudi Arabia',
      'AE': 'United Arab Emirates',
      'SG': 'Singapore',
      'MY': 'Malaysia',
      'TH': 'Thailand',
      'VN': 'Vietnam',
      'PH': 'Philippines',
      'ID': 'Indonesia',
      'TW': 'Taiwan',
      'HK': 'Hong Kong',
      'NP': 'Nepal',
      'FJ': 'Fiji',
      'MU': 'Mauritius'
    };
    
    return countries[code] || code;
  }

  /**
   * Calculate days until holiday
   */
  private calculateDaysUntil(date: Date): number {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const holidayDate = new Date(date);
    holidayDate.setHours(0, 0, 0, 0);
    
    const diff = holidayDate.getTime() - now.getTime();
    return Math.ceil(diff / (1000 * 60 * 60 * 24));
  }

  /**
   * Mark upcoming holidays
   */
  private markUpcomingHolidays(holidays: Holiday[]): Holiday[] {
    const now = new Date();
    return holidays.map(holiday => ({
      ...holiday,
      isUpcoming: holiday.date >= now,
      daysUntil: holiday.isUpcoming ? this.calculateDaysUntil(holiday.date) : undefined
    }));
  }

  /**
   * Clean up expired cache entries
   */
  private cleanExpiredCache(): void {
    const now = Date.now();
    for (const [key, value] of this.holidayCache.entries()) {
      if (value.expiresAt <= now) {
        this.holidayCache.delete(key);
      }
    }
  }

  /**
   * Clear all caches
   */
  public clearCache(): void {
    this.holidayCache.clear();
    console.log('🗑️ Holiday cache cleared');
  }
}

export default HolidayService;


