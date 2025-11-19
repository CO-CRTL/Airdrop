/**
 * Personal Calendar Service
 * Manages personal calendar events including birthdays
 * Events can be set to show globally or remain personal
 */

import AsyncStorage from '@react-native-async-storage/async-storage';

export interface PersonalCalendarEvent {
  id: string;
  userId: string;
  title: string;
  description?: string;
  start: Date;
  end: Date;
  allDay: boolean;
  eventType: 'birthday' | 'anniversary' | 'reminder' | 'custom';
  location?: string;
  isRecurring: boolean;
  recurringFrequency?: 'yearly' | 'monthly' | 'weekly' | 'daily';
  showGlobally: boolean; // Whether to show this event to others
  createdAt: Date;
  updatedAt: Date;
  // For birthdays
  personName?: string;
  personId?: string; // Reference to friend/user ID if applicable
}

export interface EventDisplayPreference {
  showPersonalEvents: boolean; // Show personal events on queue icon (default: true)
  showGlobalEvents: boolean; // Show global events on queue icon (default: false)
}

class PersonalCalendarService {
  private static instance: PersonalCalendarService;
  private readonly STORAGE_KEY_PREFIX = 'personal_calendar_events_';
  private readonly PREFERENCE_KEY_PREFIX = 'calendar_display_pref_';

  private constructor() {}

  public static getInstance(): PersonalCalendarService {
    if (!PersonalCalendarService.instance) {
      PersonalCalendarService.instance = new PersonalCalendarService();
    }
    return PersonalCalendarService.instance;
  }

  /**
   * Add a personal calendar event
   */
  async addEvent(
    userId: string,
    event: Omit<PersonalCalendarEvent, 'id' | 'userId' | 'createdAt' | 'updatedAt'>
  ): Promise<{ success: boolean; event?: PersonalCalendarEvent; error?: string }> {
    try {
      const newEvent: PersonalCalendarEvent = {
        ...event,
        id: `personal_event_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        userId,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      const events = await this.getEvents(userId);
      events.push(newEvent);
      await this.saveEvents(userId, events);

      return { success: true, event: newEvent };
    } catch (error) {
      console.error('Error adding personal calendar event:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add event'
      };
    }
  }

  /**
   * Add a birthday event
   */
  async addBirthday(
    userId: string,
    personName: string,
    birthday: Date,
    personId?: string,
    showGlobally: boolean = false
  ): Promise<{ success: boolean; event?: PersonalCalendarEvent; error?: string }> {
    const startDate = new Date(birthday);
    startDate.setHours(0, 0, 0, 0);
    
    const endDate = new Date(birthday);
    endDate.setHours(23, 59, 59, 999);

    return this.addEvent(userId, {
      title: `${personName}'s Birthday`,
      description: `Birthday for ${personName}`,
      start: startDate,
      end: endDate,
      allDay: true,
      eventType: 'birthday',
      isRecurring: true,
      recurringFrequency: 'yearly',
      showGlobally,
      personName,
      personId,
    });
  }

  /**
   * Get all personal calendar events for a user
   */
  async getEvents(userId: string, startDate?: Date, endDate?: Date): Promise<PersonalCalendarEvent[]> {
    try {
      const key = `${this.STORAGE_KEY_PREFIX}${userId}`;
      const eventsJson = await AsyncStorage.getItem(key);
      
      if (!eventsJson) {
        return [];
      }

      const events: PersonalCalendarEvent[] = JSON.parse(eventsJson).map((e: any) => ({
        ...e,
        start: new Date(e.start),
        end: new Date(e.end),
        createdAt: new Date(e.createdAt),
        updatedAt: new Date(e.updatedAt),
      }));

      // Filter by date range if provided
      if (startDate || endDate) {
        return events.filter(event => {
          const eventStart = new Date(event.start);
          if (startDate && eventStart < startDate) return false;
          if (endDate && eventStart > endDate) return false;
          return true;
        });
      }

      return events;
    } catch (error) {
      console.error('Error getting personal calendar events:', error);
      return [];
    }
  }

  /**
   * Get upcoming events (within next 30 days)
   */
  async getUpcomingEvents(userId: string, days: number = 30): Promise<PersonalCalendarEvent[]> {
    const now = new Date();
    const endDate = new Date(now);
    endDate.setDate(endDate.getDate() + days);

    const allEvents = await this.getEvents(userId);
    
    // Filter upcoming events and handle recurring events
    const upcoming: PersonalCalendarEvent[] = [];
    
    for (const event of allEvents) {
      if (event.isRecurring && event.recurringFrequency === 'yearly') {
        // For yearly recurring events (like birthdays), check if they occur in the next N days
        const eventDate = new Date(event.start);
        const currentYear = now.getFullYear();
        const nextYear = currentYear + 1;
        
        // Check this year
        eventDate.setFullYear(currentYear);
        if (eventDate >= now && eventDate <= endDate) {
          upcoming.push({
            ...event,
            start: eventDate,
            end: new Date(eventDate.getTime() + 24 * 60 * 60 * 1000 - 1),
          });
        }
        
        // Check next year if within range
        eventDate.setFullYear(nextYear);
        if (eventDate >= now && eventDate <= endDate) {
          upcoming.push({
            ...event,
            start: eventDate,
            end: new Date(eventDate.getTime() + 24 * 60 * 60 * 1000 - 1),
          });
        }
      } else {
        // Non-recurring events
        if (event.start >= now && event.start <= endDate) {
          upcoming.push(event);
        }
      }
    }

    // Sort by start date
    return upcoming.sort((a, b) => a.start.getTime() - b.start.getTime());
  }

  /**
   * Get events for today
   */
  async getTodayEvents(userId: string): Promise<PersonalCalendarEvent[]> {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const tomorrow = new Date(today);
    tomorrow.setDate(tomorrow.getDate() + 1);

    const allEvents = await this.getEvents(userId);
    const todayEvents: PersonalCalendarEvent[] = [];

    for (const event of allEvents) {
      if (event.isRecurring && event.recurringFrequency === 'yearly') {
        // Check if this yearly event occurs today
        const eventDate = new Date(event.start);
        eventDate.setFullYear(today.getFullYear());
        
        if (eventDate.getMonth() === today.getMonth() && 
            eventDate.getDate() === today.getDate()) {
          todayEvents.push({
            ...event,
            start: eventDate,
            end: new Date(eventDate.getTime() + 24 * 60 * 60 * 1000 - 1),
          });
        }
      } else {
        const eventStart = new Date(event.start);
        eventStart.setHours(0, 0, 0, 0);
        
        if (eventStart.getTime() === today.getTime()) {
          todayEvents.push(event);
        }
      }
    }

    return todayEvents;
  }

  /**
   * Update an event
   */
  async updateEvent(
    userId: string,
    eventId: string,
    updates: Partial<Omit<PersonalCalendarEvent, 'id' | 'userId' | 'createdAt' | 'updatedAt'>>
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const events = await this.getEvents(userId);
      const eventIndex = events.findIndex(e => e.id === eventId);

      if (eventIndex === -1) {
        return { success: false, error: 'Event not found' };
      }

      events[eventIndex] = {
        ...events[eventIndex],
        ...updates,
        updatedAt: new Date(),
      };

      await this.saveEvents(userId, events);
      return { success: true };
    } catch (error) {
      console.error('Error updating event:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update event'
      };
    }
  }

  /**
   * Delete an event
   */
  async deleteEvent(userId: string, eventId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const events = await this.getEvents(userId);
      const filtered = events.filter(e => e.id !== eventId);
      await this.saveEvents(userId, filtered);
      return { success: true };
    } catch (error) {
      console.error('Error deleting event:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete event'
      };
    }
  }

  /**
   * Get global events (events marked as showGlobally)
   */
  async getGlobalEvents(userIds: string[]): Promise<PersonalCalendarEvent[]> {
    const allGlobalEvents: PersonalCalendarEvent[] = [];
    
    for (const userId of userIds) {
      const events = await this.getEvents(userId);
      const globalEvents = events.filter(e => e.showGlobally);
      allGlobalEvents.push(...globalEvents);
    }

    return allGlobalEvents;
  }

  /**
   * Get display preference
   */
  async getDisplayPreference(userId: string): Promise<EventDisplayPreference> {
    try {
      const key = `${this.PREFERENCE_KEY_PREFIX}${userId}`;
      const prefJson = await AsyncStorage.getItem(key);
      
      if (prefJson) {
        return JSON.parse(prefJson);
      }

      // Default preferences
      return {
        showPersonalEvents: true,
        showGlobalEvents: false,
      };
    } catch (error) {
      console.error('Error getting display preference:', error);
      return {
        showPersonalEvents: true,
        showGlobalEvents: false,
      };
    }
  }

  /**
   * Set display preference
   */
  async setDisplayPreference(
    userId: string,
    preference: Partial<EventDisplayPreference>
  ): Promise<{ success: boolean }> {
    try {
      const current = await this.getDisplayPreference(userId);
      const updated = { ...current, ...preference };
      
      const key = `${this.PREFERENCE_KEY_PREFIX}${userId}`;
      await AsyncStorage.setItem(key, JSON.stringify(updated));
      
      return { success: true };
    } catch (error) {
      console.error('Error setting display preference:', error);
      return { success: false };
    }
  }

  /**
   * Save events to storage
   */
  private async saveEvents(userId: string, events: PersonalCalendarEvent[]): Promise<void> {
    const key = `${this.STORAGE_KEY_PREFIX}${userId}`;
    await AsyncStorage.setItem(key, JSON.stringify(events));
  }
}

export default PersonalCalendarService;

