/**
 * Date Format Service
 * Handles date formatting with US locale as default
 * Supports language-specific formatting
 */

export interface DateFormatOptions {
  locale?: string;
  timeZone?: string;
  format?: 'short' | 'medium' | 'long' | 'full' | 'custom';
  customFormat?: string;
  includeTime?: boolean;
  includeYear?: boolean;
}

class DateFormatService {
  private static instance: DateFormatService;
  private userLanguage: string = 'en-US'; // Default to US English
  private userTimeZone: string = 'America/New_York'; // Default to Eastern Time

  private constructor() {
    this.loadUserPreferences();
  }

  public static getInstance(): DateFormatService {
    if (!DateFormatService.instance) {
      DateFormatService.instance = new DateFormatService();
    }
    return DateFormatService.instance;
  }

  /**
   * Set user language preference
   */
  public setUserLanguage(language: string): void {
    this.userLanguage = language;
    this.saveUserPreferences();
  }

  /**
   * Set user timezone preference
   */
  public setUserTimeZone(timeZone: string): void {
    this.userTimeZone = timeZone;
    this.saveUserPreferences();
  }

  /**
   * Format date with US locale by default
   */
  public formatDate(date: Date | string, options?: DateFormatOptions): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    if (isNaN(dateObj.getTime())) {
      return 'Invalid Date';
    }

    const {
      locale = 'en-US', // Default to US English
      timeZone = this.userTimeZone,
      format = 'medium',
      includeTime = false,
      includeYear = true
    } = options || {};

    try {
      // US format options
      const formatOptions: Intl.DateTimeFormatOptions = {
        timeZone,
        ...this.getFormatOptions(format, includeTime, includeYear)
      };

      if (includeTime) {
        return dateObj.toLocaleString(locale, formatOptions);
      } else {
        return dateObj.toLocaleDateString(locale, formatOptions);
      }
    } catch (error) {
      console.error('Error formatting date:', error);
      // Fallback to US format
      return dateObj.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric'
      });
    }
  }

  /**
   * Format time with US locale by default
   */
  public formatTime(date: Date | string, options?: DateFormatOptions): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    if (isNaN(dateObj.getTime())) {
      return 'Invalid Time';
    }

    const {
      locale = 'en-US', // Default to US English
      timeZone = this.userTimeZone
    } = options || {};

    try {
      return dateObj.toLocaleTimeString(locale, {
        timeZone,
        hour: '2-digit',
        minute: '2-digit',
        hour12: true // US format with AM/PM
      });
    } catch (error) {
      console.error('Error formatting time:', error);
      // Fallback to US format
      return dateObj.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: true
      });
    }
  }

  /**
   * Format relative time (e.g., "2 hours ago", "Yesterday")
   */
  public formatRelativeTime(date: Date | string, options?: DateFormatOptions): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    if (isNaN(dateObj.getTime())) {
      return 'Invalid Date';
    }

    const {
      locale = 'en-US' // Default to US English
    } = options || {};

    try {
      const now = new Date();
      const diffInSeconds = Math.floor((now.getTime() - dateObj.getTime()) / 1000);

      // Use Intl.RelativeTimeFormat for proper localization
      const rtf = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' });

      if (Math.abs(diffInSeconds) < 60) {
        return rtf.format(-diffInSeconds, 'second');
      } else if (Math.abs(diffInSeconds) < 3600) {
        return rtf.format(-Math.floor(diffInSeconds / 60), 'minute');
      } else if (Math.abs(diffInSeconds) < 86400) {
        return rtf.format(-Math.floor(diffInSeconds / 3600), 'hour');
      } else if (Math.abs(diffInSeconds) < 2592000) {
        return rtf.format(-Math.floor(diffInSeconds / 86400), 'day');
      } else if (Math.abs(diffInSeconds) < 31536000) {
        return rtf.format(-Math.floor(diffInSeconds / 2592000), 'month');
      } else {
        return rtf.format(-Math.floor(diffInSeconds / 31536000), 'year');
      }
    } catch (error) {
      console.error('Error formatting relative time:', error);
      // Fallback to simple calculation
      const now = new Date();
      const diffInDays = Math.floor((now.getTime() - dateObj.getTime()) / (1000 * 60 * 60 * 24));
      
      if (diffInDays === 0) return 'Today';
      if (diffInDays === 1) return 'Yesterday';
      if (diffInDays === -1) return 'Tomorrow';
      if (diffInDays > 0) return `${diffInDays} days ago`;
      return `In ${Math.abs(diffInDays)} days`;
    }
  }

  /**
   * Format date for display in chat messages
   */
  public formatChatDate(date: Date | string): string {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    
    if (isNaN(dateObj.getTime())) {
      return 'Invalid Date';
    }

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const messageDate = new Date(dateObj.getFullYear(), dateObj.getMonth(), dateObj.getDate());
    
    // If message is from today, show time only
    if (messageDate.getTime() === today.getTime()) {
      return this.formatTime(dateObj, { locale: 'en-US' });
    }
    
    // If message is from yesterday, show "Yesterday" + time
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    if (messageDate.getTime() === yesterday.getTime()) {
      return `Yesterday ${this.formatTime(dateObj, { locale: 'en-US' })}`;
    }
    
    // Otherwise show date + time
    return `${this.formatDate(dateObj, { locale: 'en-US', format: 'short' })} ${this.formatTime(dateObj, { locale: 'en-US' })}`;
  }

  /**
   * Get format options based on format type
   */
  private getFormatOptions(format: string, includeTime: boolean, includeYear: boolean): Intl.DateTimeFormatOptions {
    const baseOptions: Intl.DateTimeFormatOptions = {
      month: 'short',
      day: 'numeric'
    };

    if (includeYear) {
      baseOptions.year = 'numeric';
    }

    if (includeTime) {
      baseOptions.hour = '2-digit';
      baseOptions.minute = '2-digit';
      baseOptions.hour12 = true; // US format with AM/PM
    }

    switch (format) {
      case 'short':
        return {
          ...baseOptions,
          month: 'numeric',
          day: 'numeric'
        };
      case 'medium':
        return baseOptions;
      case 'long':
        return {
          ...baseOptions,
          month: 'long',
          weekday: 'long'
        };
      case 'full':
        return {
          ...baseOptions,
          month: 'long',
          weekday: 'long',
          day: 'numeric'
        };
      default:
        return baseOptions;
    }
  }

  /**
   * Load user preferences from localStorage
   */
  private loadUserPreferences(): void {
    try {
      const saved = localStorage.getItem('date_format_preferences');
      if (saved) {
        const preferences = JSON.parse(saved);
        this.userLanguage = preferences.language || 'en-US';
        this.userTimeZone = preferences.timeZone || 'America/New_York';
      }
    } catch (error) {
      console.error('Error loading date format preferences:', error);
    }
  }

  /**
   * Save user preferences to localStorage
   */
  private saveUserPreferences(): void {
    try {
      const preferences = {
        language: this.userLanguage,
        timeZone: this.userTimeZone
      };
      localStorage.setItem('date_format_preferences', JSON.stringify(preferences));
    } catch (error) {
      console.error('Error saving date format preferences:', error);
    }
  }

  /**
   * Get available timezones
   */
  public getAvailableTimeZones(): string[] {
    return [
      'America/New_York',    // Eastern Time
      'America/Chicago',     // Central Time
      'America/Denver',      // Mountain Time
      'America/Los_Angeles', // Pacific Time
      'America/Anchorage',   // Alaska Time
      'Pacific/Honolulu',    // Hawaii Time
      'UTC',                 // UTC
      'Europe/London',       // GMT
      'Europe/Paris',        // CET
      'Asia/Tokyo',          // JST
      'Asia/Shanghai',       // CST
      'Australia/Sydney'     // AEST
    ];
  }

  /**
   * Get current user preferences
   */
  public getUserPreferences(): { language: string; timeZone: string } {
    return {
      language: this.userLanguage,
      timeZone: this.userTimeZone
    };
  }
}

export default DateFormatService;
