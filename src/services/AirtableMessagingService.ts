import Constants from 'expo-constants';

export interface AirtableMessage {
  id: string;
  content: string;
  author: {
    id: string;
    name: string;
    email: string;
  };
  timestamp: string;
  baseId: string;
  baseName: string;
  tableId: string;
  tableName: string;
  recordId: string;
  recordTitle: string;
  fields: Record<string, any>;
  attachments?: Array<{
    id: string;
    filename: string;
    url: string;
    size: number;
    type: string;
  }>;
}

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

export interface AirtableUser {
  id: string;
  name: string;
  email: string;
  profilePictureUrl?: string;
}

export default class AirtableMessagingService {
  private static instance: AirtableMessagingService;
  private accessToken: string | null = null;

  private constructor() {}

  public static getInstance(): AirtableMessagingService {
    if (!AirtableMessagingService.instance) {
      AirtableMessagingService.instance = new AirtableMessagingService();
    }
    return AirtableMessagingService.instance;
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
   * Get records from a table
   */
  async getRecords(baseId: string, tableId: string, options?: {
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
   * Search records across bases
   */
  async searchRecords(query: string, baseIds?: string[]): Promise<AirtableMessage[]> {
    if (!this.accessToken) {
      throw new Error('Airtable access token not set');
    }

    try {
      let bases: AirtableBase[];
      
      if (baseIds && baseIds.length > 0) {
        bases = baseIds.map(id => ({ id } as AirtableBase));
      } else {
        bases = await this.getBases();
      }

      const allMessages: AirtableMessage[] = [];

      for (const base of bases) {
        try {
          const tables = await this.getTables(base.id);
          
          for (const table of tables) {
            try {
              const records = await this.getRecords(base.id, table.id, {
                filterByFormula: `SEARCH("${query}", {Name})`,
                maxRecords: 10
              });

              const messages = records.map(record => ({
                id: record.id,
                content: this.extractContentFromRecord(record),
                author: {
                  id: 'system',
                  name: 'Airtable',
                  email: 'system@airtable.com'
                },
                timestamp: record.createdTime,
                baseId: base.id,
                baseName: base.name,
                tableId: table.id,
                tableName: table.name,
                recordId: record.id,
                recordTitle: this.getRecordTitle(record),
                fields: record.fields
              }));

              allMessages.push(...messages);
            } catch (error) {
              console.error(`Error searching in table ${table.id}:`, error);
              // Continue with other tables
            }
          }
        } catch (error) {
          console.error(`Error searching in base ${base.id}:`, error);
          // Continue with other bases
        }
      }

      return allMessages;
    } catch (error) {
      console.error('Error searching Airtable records:', error);
      throw error;
    }
  }

  /**
   * Get recent activity (recently created/modified records)
   */
  async getRecentActivity(baseId?: string, limit: number = 20): Promise<AirtableMessage[]> {
    if (!this.accessToken) {
      throw new Error('Airtable access token not set');
    }

    try {
      let bases: AirtableBase[];
      
      if (baseId) {
        bases = [{ id: baseId } as AirtableBase];
      } else {
        bases = await this.getBases();
      }

      const allMessages: AirtableMessage[] = [];

      for (const base of bases) {
        try {
          const tables = await this.getTables(base.id);
          
          for (const table of tables) {
            try {
              const records = await this.getRecords(base.id, table.id, {
                maxRecords: Math.ceil(limit / tables.length),
                sort: [{ field: 'Created', direction: 'desc' }]
              });

              const messages = records.map(record => ({
                id: record.id,
                content: this.extractContentFromRecord(record),
                author: {
                  id: 'system',
                  name: 'Airtable',
                  email: 'system@airtable.com'
                },
                timestamp: record.createdTime,
                baseId: base.id,
                baseName: base.name,
                tableId: table.id,
                tableName: table.name,
                recordId: record.id,
                recordTitle: this.getRecordTitle(record),
                fields: record.fields
              }));

              allMessages.push(...messages);
            } catch (error) {
              console.error(`Error getting recent activity from table ${table.id}:`, error);
              // Continue with other tables
            }
          }
        } catch (error) {
          console.error(`Error getting recent activity from base ${base.id}:`, error);
          // Continue with other bases
        }
      }

      // Sort by timestamp and limit results
      return allMessages
        .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime())
        .slice(0, limit);
    } catch (error) {
      console.error('Error getting Airtable recent activity:', error);
      throw error;
    }
  }

  /**
   * Get user information
   */
  async getUserInfo(): Promise<AirtableUser> {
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

  /**
   * Helper method to extract content from a record
   */
  private extractContentFromRecord(record: AirtableRecord): string {
    const fields = record.fields;
    
    // Look for common content fields
    const contentFields = ['Name', 'Title', 'Description', 'Content', 'Notes', 'Summary'];
    
    for (const fieldName of contentFields) {
      if (fields[fieldName]) {
        return String(fields[fieldName]);
      }
    }

    // If no common fields found, return the first text field
    for (const [key, value] of Object.entries(fields)) {
      if (typeof value === 'string' && value.length > 0) {
        return value;
      }
    }

    return 'No content available';
  }

  /**
   * Helper method to get record title
   */
  private getRecordTitle(record: AirtableRecord): string {
    const fields = record.fields;
    
    // Look for common title fields
    const titleFields = ['Name', 'Title', 'Subject', 'Title'];
    
    for (const fieldName of titleFields) {
      if (fields[fieldName]) {
        return String(fields[fieldName]);
      }
    }

    return 'Untitled Record';
  }
}
