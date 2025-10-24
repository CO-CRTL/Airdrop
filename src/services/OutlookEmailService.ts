/**
 * Outlook Email Service
 * Provides comprehensive email integration with Microsoft Outlook/Exchange
 */

export interface OutlookEmail {
  id: string;
  subject: string;
  from: {
    name: string;
    email: string;
  };
  to: Array<{
    name: string;
    email: string;
  }>;
  cc?: Array<{
    name: string;
    email: string;
  }>;
  bcc?: Array<{
    name: string;
    email: string;
  }>;
  body: {
    content: string;
    contentType: 'text' | 'html';
  };
  receivedDateTime: Date;
  sentDateTime: Date;
  importance: 'low' | 'normal' | 'high';
  isRead: boolean;
  isDraft: boolean;
  hasAttachments: boolean;
  attachments?: OutlookAttachment[];
  categories: string[];
  conversationId?: string;
  internetMessageId: string;
  webLink: string;
}

export interface OutlookAttachment {
  id: string;
  name: string;
  contentType: string;
  size: number;
  isInline: boolean;
  contentId?: string;
  contentBytes?: string;
  downloadUrl?: string;
}

export interface OutlookFolder {
  id: string;
  displayName: string;
  parentFolderId?: string;
  childFolderCount: number;
  unreadItemCount: number;
  totalItemCount: number;
  isHidden: boolean;
}

export interface OutlookContact {
  id: string;
  displayName: string;
  givenName?: string;
  surname?: string;
  emailAddresses: Array<{
    address: string;
    name?: string;
    type: 'personal' | 'business' | 'other';
  }>;
  businessPhones?: string[];
  mobilePhone?: string;
  jobTitle?: string;
  companyName?: string;
  officeLocation?: string;
  photo?: string;
}

export interface OutlookCalendarEvent {
  id: string;
  subject: string;
  start: {
    dateTime: Date;
    timeZone: string;
  };
  end: {
    dateTime: Date;
    timeZone: string;
  };
  location?: {
    displayName: string;
    address?: {
      street: string;
      city: string;
      state: string;
      countryOrRegion: string;
      postalCode: string;
    };
  };
  attendees: Array<{
    emailAddress: {
      address: string;
      name: string;
    };
    type: 'required' | 'optional' | 'resource';
    status: {
      response: 'none' | 'organizer' | 'tentativelyAccepted' | 'accepted' | 'declined' | 'notResponded';
      time: Date;
    };
  }>;
  isAllDay: boolean;
  isCancelled: boolean;
  isOnlineMeeting: boolean;
  onlineMeetingProvider?: 'teamsForBusiness' | 'skypeForBusiness' | 'teamsForConsumer';
  webLink: string;
}

class OutlookEmailService {
  private static instance: OutlookEmailService;
  private accessToken: string | null = null;
  private baseUrl = 'https://graph.microsoft.com/v1.0';
  private userEmail: string | null = null;

  public static getInstance(): OutlookEmailService {
    if (!OutlookEmailService.instance) {
      OutlookEmailService.instance = new OutlookEmailService();
    }
    return OutlookEmailService.instance;
  }

  /**
   * Set access token for Microsoft Graph API
   */
  public setAccessToken(token: string): void {
    this.accessToken = token;
  }

  /**
   * Set user email address
   */
  public setUserEmail(email: string): void {
    this.userEmail = email;
  }

  /**
   * Get user's emails with pagination
   */
  public async getEmails(
    folderId: string = 'inbox',
    top: number = 25,
    skip: number = 0,
    filter?: string
  ): Promise<OutlookEmail[]> {
    if (!this.accessToken) {
      throw new Error('Access token not set');
    }

    try {
      let url = `${this.baseUrl}/me/mailFolders/${folderId}/messages?$top=${top}&$skip=${skip}&$orderby=receivedDateTime desc`;
      
      if (filter) {
        url += `&$filter=${encodeURIComponent(filter)}`;
      }

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.value.map(this.mapEmailFromGraph);
    } catch (error) {
      console.error('Error fetching emails:', error);
      throw error;
    }
  }

  /**
   * Get a specific email by ID
   */
  public async getEmail(emailId: string): Promise<OutlookEmail> {
    if (!this.accessToken) {
      throw new Error('Access token not set');
    }

    try {
      const response = await fetch(`${this.baseUrl}/me/messages/${emailId}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return this.mapEmailFromGraph(data);
    } catch (error) {
      console.error('Error fetching email:', error);
      throw error;
    }
  }

  /**
   * Send an email
   */
  public async sendEmail(email: {
    to: string[];
    cc?: string[];
    bcc?: string[];
    subject: string;
    body: string;
    bodyType?: 'text' | 'html';
    attachments?: Array<{
      name: string;
      contentType: string;
      contentBytes: string;
    }>;
  }): Promise<boolean> {
    if (!this.accessToken) {
      throw new Error('Access token not set');
    }

    try {
      const message = {
        message: {
          subject: email.subject,
          body: {
            contentType: email.bodyType || 'text',
            content: email.body
          },
          toRecipients: email.to.map(address => ({
            emailAddress: { address }
          })),
          ccRecipients: email.cc?.map(address => ({
            emailAddress: { address }
          })),
          bccRecipients: email.bcc?.map(address => ({
            emailAddress: { address }
          })),
          attachments: email.attachments?.map(attachment => ({
            '@odata.type': '#microsoft.graph.fileAttachment',
            name: attachment.name,
            contentType: attachment.contentType,
            contentBytes: attachment.contentBytes
          }))
        },
        saveToSentItems: true
      };

      const response = await fetch(`${this.baseUrl}/me/sendMail`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(message)
      });

      return response.ok;
    } catch (error) {
      console.error('Error sending email:', error);
      throw error;
    }
  }

  /**
   * Get email folders
   */
  public async getFolders(): Promise<OutlookFolder[]> {
    if (!this.accessToken) {
      throw new Error('Access token not set');
    }

    try {
      const response = await fetch(`${this.baseUrl}/me/mailFolders`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.value.map(this.mapFolderFromGraph);
    } catch (error) {
      console.error('Error fetching folders:', error);
      throw error;
    }
  }

  /**
   * Get contacts
   */
  public async getContacts(top: number = 25, skip: number = 0): Promise<OutlookContact[]> {
    if (!this.accessToken) {
      throw new Error('Access token not set');
    }

    try {
      const response = await fetch(`${this.baseUrl}/me/contacts?$top=${top}&$skip=${skip}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.value.map(this.mapContactFromGraph);
    } catch (error) {
      console.error('Error fetching contacts:', error);
      throw error;
    }
  }

  /**
   * Get calendar events
   */
  public async getCalendarEvents(
    startDate?: Date,
    endDate?: Date,
    top: number = 25
  ): Promise<OutlookCalendarEvent[]> {
    if (!this.accessToken) {
      throw new Error('Access token not set');
    }

    try {
      let url = `${this.baseUrl}/me/events?$top=${top}&$orderby=start/dateTime`;
      
      if (startDate && endDate) {
        const start = startDate.toISOString();
        const end = endDate.toISOString();
        url += `&$filter=start/dateTime ge '${start}' and start/dateTime le '${end}'`;
      }

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.value.map(this.mapCalendarEventFromGraph);
    } catch (error) {
      console.error('Error fetching calendar events:', error);
      throw error;
    }
  }

  /**
   * Search emails
   */
  public async searchEmails(query: string, folderId?: string): Promise<OutlookEmail[]> {
    if (!this.accessToken) {
      throw new Error('Access token not set');
    }

    try {
      const searchQuery = `"${query}"`;
      const baseUrl = folderId 
        ? `${this.baseUrl}/me/mailFolders/${folderId}/messages`
        : `${this.baseUrl}/me/messages`;
      
      const url = `${baseUrl}?$search=${encodeURIComponent(searchQuery)}&$top=25`;

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      const data = await response.json();
      return data.value.map(this.mapEmailFromGraph);
    } catch (error) {
      console.error('Error searching emails:', error);
      throw error;
    }
  }

  /**
   * Mark email as read/unread
   */
  public async markEmailAsRead(emailId: string, isRead: boolean): Promise<boolean> {
    if (!this.accessToken) {
      throw new Error('Access token not set');
    }

    try {
      const response = await fetch(`${this.baseUrl}/me/messages/${emailId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          isRead
        })
      });

      return response.ok;
    } catch (error) {
      console.error('Error marking email as read:', error);
      throw error;
    }
  }

  /**
   * Delete an email
   */
  public async deleteEmail(emailId: string): Promise<boolean> {
    if (!this.accessToken) {
      throw new Error('Access token not set');
    }

    try {
      const response = await fetch(`${this.baseUrl}/me/messages/${emailId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      return response.ok;
    } catch (error) {
      console.error('Error deleting email:', error);
      throw error;
    }
  }

  /**
   * Map Microsoft Graph email to OutlookEmail interface
   */
  private mapEmailFromGraph = (graphEmail: any): OutlookEmail => ({
    id: graphEmail.id,
    subject: graphEmail.subject || '(No Subject)',
    from: {
      name: graphEmail.from?.emailAddress?.name || 'Unknown',
      email: graphEmail.from?.emailAddress?.address || ''
    },
    to: graphEmail.toRecipients?.map((recipient: any) => ({
      name: recipient.emailAddress?.name || '',
      email: recipient.emailAddress?.address || ''
    })) || [],
    cc: graphEmail.ccRecipients?.map((recipient: any) => ({
      name: recipient.emailAddress?.name || '',
      email: recipient.emailAddress?.address || ''
    })),
    bcc: graphEmail.bccRecipients?.map((recipient: any) => ({
      name: recipient.emailAddress?.name || '',
      email: recipient.emailAddress?.address || ''
    })),
    body: {
      content: graphEmail.body?.content || '',
      contentType: graphEmail.body?.contentType || 'text'
    },
    receivedDateTime: new Date(graphEmail.receivedDateTime),
    sentDateTime: new Date(graphEmail.sentDateTime),
    importance: graphEmail.importance || 'normal',
    isRead: graphEmail.isRead || false,
    isDraft: graphEmail.isDraft || false,
    hasAttachments: graphEmail.hasAttachments || false,
    attachments: graphEmail.attachments?.map(this.mapAttachmentFromGraph),
    categories: graphEmail.categories || [],
    conversationId: graphEmail.conversationId,
    internetMessageId: graphEmail.internetMessageId,
    webLink: graphEmail.webLink
  });

  /**
   * Map Microsoft Graph attachment to OutlookAttachment interface
   */
  private mapAttachmentFromGraph = (graphAttachment: any): OutlookAttachment => ({
    id: graphAttachment.id,
    name: graphAttachment.name,
    contentType: graphAttachment.contentType,
    size: graphAttachment.size,
    isInline: graphAttachment.isInline,
    contentId: graphAttachment.contentId,
    contentBytes: graphAttachment.contentBytes,
    downloadUrl: graphAttachment.contentBytes ? 
      `data:${graphAttachment.contentType};base64,${graphAttachment.contentBytes}` : undefined
  });

  /**
   * Map Microsoft Graph folder to OutlookFolder interface
   */
  private mapFolderFromGraph = (graphFolder: any): OutlookFolder => ({
    id: graphFolder.id,
    displayName: graphFolder.displayName,
    parentFolderId: graphFolder.parentFolderId,
    childFolderCount: graphFolder.childFolderCount || 0,
    unreadItemCount: graphFolder.unreadItemCount || 0,
    totalItemCount: graphFolder.totalItemCount || 0,
    isHidden: graphFolder.isHidden || false
  });

  /**
   * Map Microsoft Graph contact to OutlookContact interface
   */
  private mapContactFromGraph = (graphContact: any): OutlookContact => ({
    id: graphContact.id,
    displayName: graphContact.displayName || '',
    givenName: graphContact.givenName,
    surname: graphContact.surname,
    emailAddresses: graphContact.emailAddresses?.map((email: any) => ({
      address: email.address,
      name: email.name,
      type: email.type || 'other'
    })) || [],
    businessPhones: graphContact.businessPhones,
    mobilePhone: graphContact.mobilePhone,
    jobTitle: graphContact.jobTitle,
    companyName: graphContact.companyName,
    officeLocation: graphContact.officeLocation,
    photo: graphContact.photo
  });

  /**
   * Map Microsoft Graph calendar event to OutlookCalendarEvent interface
   */
  private mapCalendarEventFromGraph = (graphEvent: any): OutlookCalendarEvent => ({
    id: graphEvent.id,
    subject: graphEvent.subject || '(No Subject)',
    start: {
      dateTime: new Date(graphEvent.start?.dateTime),
      timeZone: graphEvent.start?.timeZone || 'UTC'
    },
    end: {
      dateTime: new Date(graphEvent.end?.dateTime),
      timeZone: graphEvent.end?.timeZone || 'UTC'
    },
    location: graphEvent.location ? {
      displayName: graphEvent.location.displayName,
      address: graphEvent.location.address
    } : undefined,
    attendees: graphEvent.attendees?.map((attendee: any) => ({
      emailAddress: {
        address: attendee.emailAddress?.address || '',
        name: attendee.emailAddress?.name || ''
      },
      type: attendee.type || 'required',
      status: {
        response: attendee.status?.response || 'notResponded',
        time: new Date(attendee.status?.time || new Date())
      }
    })) || [],
    isAllDay: graphEvent.isAllDay || false,
    isCancelled: graphEvent.isCancelled || false,
    isOnlineMeeting: graphEvent.isOnlineMeeting || false,
    onlineMeetingProvider: graphEvent.onlineMeetingProvider,
    webLink: graphEvent.webLink
  });
}

export default OutlookEmailService;
