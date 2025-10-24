import Constants from 'expo-constants';

export interface AirtableBase {
  id: string;
  name: string;
  description?: string;
  createdTime: string;
  modifiedTime: string;
  tables: AirtableTable[];
}

export interface AirtableTable {
  id: string;
  name: string;
  description?: string;
  fields: AirtableField[];
  views: AirtableView[];
}

export interface AirtableField {
  id: string;
  name: string;
  type: string;
  description?: string;
  options?: any;
}

export interface AirtableView {
  id: string;
  name: string;
  type: string;
}

export interface AirtableRecord {
  id: string;
  createdTime: string;
  fields: Record<string, any>;
}

export interface AirtableCalendarEvent {
  id: string;
  title: string;
  description?: string;
  start: Date;
  end: Date;
  allDay: boolean;
  location?: string;
  attendees: Array<{
    name: string;
    email: string;
    status: 'accepted' | 'declined' | 'tentative' | 'pending';
  }>;
  provider: 'airtable';
  color: string;
  isOnline: boolean;
  meetingUrl?: string;
  recordId?: string;
  baseId?: string;
  tableId?: string;
}

export default class AirtableCalendarService {
  private static instance: AirtableCalendarService;
  private accessToken: string | null = null;

  private constructor() {}

  public static getInstance(): AirtableCalendarService {
    if (!AirtableCalendarService.instance) {
      AirtableCalendarService.instance = new AirtableCalendarService();
    }
    return AirtableCalendarService.instance;
  }

  public setAccessToken(token: string): void {
    this.accessToken = token;
  }

  public getAccessToken(): string | null {
    return this.accessToken;
  }

  /**
   * Get user's accessible bases
   */
  async getBases(): Promise<AirtableBase[]> {
    if (!this.accessToken) {
      throw new Error('Airtable access token not set');
    }

    try {
      const response = await fetch('https://api.airtable.com/v0/meta/bases', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Airtable bases: ${response.statusText}`);
      }

      const data = await response.json();
      return data.bases || [];
    } catch (error) {
      console.error('Error fetching Airtable bases:', error);
      throw error;
    }
  }

  /**
   * Get tables from a specific base
   */
  async getTables(baseId: string): Promise<AirtableTable[]> {
    if (!this.accessToken) {
      throw new Error('Airtable access token not set');
    }

    try {
      const response = await fetch(`https://api.airtable.com/v0/meta/bases/${baseId}/tables`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Airtable tables: ${response.statusText}`);
      }

      const data = await response.json();
      return data.tables || [];
    } catch (error) {
      console.error('Error fetching Airtable tables:', error);
      throw error;
    }
  }

  /**
   * List records from a table
   */
  async listRecords(baseId: string, tableId: string, options?: {
    maxRecords?: number;
    pageSize?: number;
    filterByFormula?: string;
    sort?: Array<{ field: string; direction: 'asc' | 'desc' }>;
    fields?: string[];
  }): Promise<AirtableRecord[]> {
    if (!this.accessToken) {
      throw new Error('Airtable access token not set');
    }

    try {
      const params = new URLSearchParams();
      
      if (options?.maxRecords) params.append('maxRecords', options.maxRecords.toString());
      if (options?.pageSize) params.append('pageSize', options.pageSize.toString());
      if (options?.filterByFormula) params.append('filterByFormula', options.filterByFormula);
      if (options?.sort) params.append('sort', JSON.stringify(options.sort));
      if (options?.fields) params.append('fields', options.fields.join(','));

      const response = await fetch(`https://api.airtable.com/v0/${baseId}/${tableId}?${params}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Airtable records: ${response.statusText}`);
      }

      const data = await response.json();
      return data.records || [];
    } catch (error) {
      console.error('Error fetching Airtable records:', error);
      throw error;
    }
  }

  /**
   * Create a new record
   */
  async createRecord(baseId: string, tableId: string, fields: Record<string, any>): Promise<AirtableRecord> {
    if (!this.accessToken) {
      throw new Error('Airtable access token not set');
    }

    try {
      const response = await fetch(`https://api.airtable.com/v0/${baseId}/${tableId}`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fields
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to create Airtable record: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error creating Airtable record:', error);
      throw error;
    }
  }

  /**
   * Update a record
   */
  async updateRecord(baseId: string, tableId: string, recordId: string, fields: Record<string, any>): Promise<AirtableRecord> {
    if (!this.accessToken) {
      throw new Error('Airtable access token not set');
    }

    try {
      const response = await fetch(`https://api.airtable.com/v0/${baseId}/${tableId}/${recordId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          fields
        })
      });

      if (!response.ok) {
        throw new Error(`Failed to update Airtable record: ${response.statusText}`);
      }

      const data = await response.json();
      return data;
    } catch (error) {
      console.error('Error updating Airtable record:', error);
      throw error;
    }
  }

  /**
   * Delete a record
   */
  async deleteRecord(baseId: string, tableId: string, recordId: string): Promise<void> {
    if (!this.accessToken) {
      throw new Error('Airtable access token not set');
    }

    try {
      const response = await fetch(`https://api.airtable.com/v0/${baseId}/${tableId}/${recordId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to delete Airtable record: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error deleting Airtable record:', error);
      throw error;
    }
  }

  /**
   * Get records that could be calendar events
   */
  async getCalendarRecords(baseId: string, tableId: string): Promise<AirtableRecord[]> {
    try {
      // Get records with date fields
      const records = await this.listRecords(baseId, tableId, {
        maxRecords: 100,
        filterByFormula: "NOT({Date} = BLANK())" // Filter for records with date fields
      });
      
      return records;
    } catch (error) {
      console.error('Error getting calendar records:', error);
      throw error;
    }
  }

  /**
   * Convert Airtable records to calendar events
   */
  convertRecordsToCalendarEvents(records: AirtableRecord[], baseId: string, tableId: string): AirtableCalendarEvent[] {
    return records.map(record => {
      const fields = record.fields;
      
      // Try to find date and title fields
      let startDate: Date | null = null;
      let endDate: Date | null = null;
      let title = 'Untitled Event';
      let description = '';

      // Look for common field names
      Object.entries(fields).forEach(([key, value]) => {
        const lowerKey = key.toLowerCase();
        
        if (lowerKey.includes('title') || lowerKey.includes('name') || lowerKey.includes('subject')) {
          title = String(value);
        } else if (lowerKey.includes('description') || lowerKey.includes('notes') || lowerKey.includes('details')) {
          description = String(value);
        } else if (lowerKey.includes('date') || lowerKey.includes('start') || lowerKey.includes('time')) {
          if (typeof value === 'string') {
            startDate = new Date(value);
          }
        } else if (lowerKey.includes('end') || lowerKey.includes('finish')) {
          if (typeof value === 'string') {
            endDate = new Date(value);
          }
        }
      });

      // If no date found, use created time
      if (!startDate) {
        startDate = new Date(record.createdTime);
        endDate = new Date(new Date(record.createdTime).getTime() + 60 * 60 * 1000); // 1 hour default
      }

      // If no end date, add 1 hour to start date
      if (!endDate) {
        endDate = new Date(startDate.getTime() + 60 * 60 * 1000);
      }

      return {
        id: record.id,
        title,
        description,
        start: startDate,
        end: endDate,
        allDay: false,
        location: 'Airtable',
        attendees: [],
        provider: 'airtable' as const,
        color: '#18BFFF',
        isOnline: false,
        recordId: record.id,
        baseId,
        tableId
      };
    });
  }

  /**
   * Get calendar events from Airtable
   */
  async getCalendarEvents(baseId?: string, tableId?: string): Promise<AirtableCalendarEvent[]> {
    try {
      let bases: AirtableBase[];
      
      if (baseId) {
        // Use specific base
        bases = [{ id: baseId } as AirtableBase];
      } else {
        // Get all bases
        bases = await this.getBases();
      }

      const allEvents: AirtableCalendarEvent[] = [];

      for (const base of bases) {
        try {
          let tables: AirtableTable[];
          
          if (tableId) {
            // Use specific table
            tables = [{ id: tableId } as AirtableTable];
          } else {
            // Get all tables from base
            tables = await this.getTables(base.id);
          }

          for (const table of tables) {
            try {
              const records = await this.getCalendarRecords(base.id, table.id);
              const events = this.convertRecordsToCalendarEvents(records, base.id, table.id);
              allEvents.push(...events);
            } catch (error) {
              console.error(`Error getting events from table ${table.id}:`, error);
              // Continue with other tables
            }
          }
        } catch (error) {
          console.error(`Error getting events from base ${base.id}:`, error);
          // Continue with other bases
        }
      }

      return allEvents;
    } catch (error) {
      console.error('Error getting Airtable calendar events:', error);
      throw error;
    }
  }

  /**
   * Get user information
   */
  async getUserInfo(): Promise<any> {
    if (!this.accessToken) {
      throw new Error('Airtable access token not set');
    }

    try {
      const response = await fetch('https://api.airtable.com/v0/meta/whoami', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get Airtable user info: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting Airtable user info:', error);
      throw error;
    }
  }
}
