import Constants from 'expo-constants';

export interface ZoomMeeting {
  id: string;
  topic: string;
  start_time: string;
  duration: number;
  join_url: string;
  password?: string;
  agenda?: string;
  type: number;
  status: string;
  host_id: string;
  host_email: string;
  timezone: string;
  created_at: string;
  start_url: string;
  settings: {
    host_video: boolean;
    participant_video: boolean;
    cn_meeting: boolean;
    in_meeting: boolean;
    join_before_host: boolean;
    jbh_time: number;
    mute_upon_entry: boolean;
    watermark: boolean;
    use_pmi: boolean;
    approval_type: number;
    audio: string;
    auto_recording: string;
    enforce_login: boolean;
    enforce_login_domains: string;
    alternative_hosts: string;
    close_registration: boolean;
    show_share_button: boolean;
    allow_multiple_devices: boolean;
    registrants_confirmation_email: boolean;
    waiting_room: boolean;
    request_permission_to_unmute_participants: boolean;
    global_dial_in_countries: string[];
    global_dial_in_numbers: Array<{
      country: string;
      country_name: string;
      city: string;
      number: string;
      type: string;
    }>;
  };
}

export interface ZoomCalendarEvent {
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
  provider: 'zoom';
  color: string;
  isOnline: boolean;
  meetingUrl?: string;
  meetingId?: string;
  password?: string;
  hostEmail?: string;
}

export default class ZoomCalendarService {
  private static instance: ZoomCalendarService;
  private accessToken: string | null = null;

  private constructor() {}

  public static getInstance(): ZoomCalendarService {
    if (!ZoomCalendarService.instance) {
      ZoomCalendarService.instance = new ZoomCalendarService();
    }
    return ZoomCalendarService.instance;
  }

  public setAccessToken(token: string): void {
    this.accessToken = token;
  }

  public getAccessToken(): string | null {
    return this.accessToken;
  }

  /**
   * Get user's meetings from Zoom
   */
  async getMeetings(userId: string = 'me', type: 'scheduled' | 'live' | 'upcoming' = 'scheduled'): Promise<ZoomMeeting[]> {
    if (!this.accessToken) {
      throw new Error('Zoom access token not set');
    }

    try {
      const response = await fetch(`https://api.zoom.us/v2/users/${userId}/meetings?type=${type}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to fetch Zoom meetings: ${response.statusText}`);
      }

      const data = await response.json();
      return data.meetings || [];
    } catch (error) {
      console.error('Error fetching Zoom meetings:', error);
      throw error;
    }
  }

  /**
   * Get upcoming meetings
   */
  async getUpcomingMeetings(): Promise<ZoomMeeting[]> {
    return this.getMeetings('me', 'upcoming');
  }

  /**
   * Get live meetings
   */
  async getLiveMeetings(): Promise<ZoomMeeting[]> {
    return this.getMeetings('me', 'live');
  }

  /**
   * Get scheduled meetings
   */
  async getScheduledMeetings(): Promise<ZoomMeeting[]> {
    return this.getMeetings('me', 'scheduled');
  }

  /**
   * Create a new meeting
   */
  async createMeeting(meetingData: {
    topic: string;
    start_time: string;
    duration: number;
    agenda?: string;
    password?: string;
    settings?: Partial<ZoomMeeting['settings']>;
  }): Promise<ZoomMeeting> {
    if (!this.accessToken) {
      throw new Error('Zoom access token not set');
    }

    try {
      const response = await fetch('https://api.zoom.us/v2/users/me/meetings', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(meetingData)
      });

      if (!response.ok) {
        throw new Error(`Failed to create Zoom meeting: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error creating Zoom meeting:', error);
      throw error;
    }
  }

  /**
   * Update a meeting
   */
  async updateMeeting(meetingId: string, meetingData: Partial<ZoomMeeting>): Promise<ZoomMeeting> {
    if (!this.accessToken) {
      throw new Error('Zoom access token not set');
    }

    try {
      const response = await fetch(`https://api.zoom.us/v2/meetings/${meetingId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(meetingData)
      });

      if (!response.ok) {
        throw new Error(`Failed to update Zoom meeting: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error updating Zoom meeting:', error);
      throw error;
    }
  }

  /**
   * Delete a meeting
   */
  async deleteMeeting(meetingId: string): Promise<void> {
    if (!this.accessToken) {
      throw new Error('Zoom access token not set');
    }

    try {
      const response = await fetch(`https://api.zoom.us/v2/meetings/${meetingId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to delete Zoom meeting: ${response.statusText}`);
      }
    } catch (error) {
      console.error('Error deleting Zoom meeting:', error);
      throw error;
    }
  }

  /**
   * Convert Zoom meetings to calendar events
   */
  convertMeetingsToCalendarEvents(meetings: ZoomMeeting[]): ZoomCalendarEvent[] {
    return meetings.map(meeting => ({
      id: meeting.id,
      title: meeting.topic,
      description: meeting.agenda,
      start: new Date(meeting.start_time),
      end: new Date(new Date(meeting.start_time).getTime() + meeting.duration * 60 * 1000),
      allDay: false,
      location: 'Zoom Meeting',
      attendees: [], // Zoom doesn't provide attendee list in basic API
      provider: 'zoom' as const,
      color: '#2D8CFF',
      isOnline: true,
      meetingUrl: meeting.join_url,
      meetingId: meeting.id,
      password: meeting.password,
      hostEmail: meeting.host_email
    }));
  }

  /**
   * Get calendar events from Zoom
   */
  async getCalendarEvents(): Promise<ZoomCalendarEvent[]> {
    try {
      const meetings = await this.getScheduledMeetings();
      return this.convertMeetingsToCalendarEvents(meetings);
    } catch (error) {
      console.error('Error getting Zoom calendar events:', error);
      throw error;
    }
  }

  /**
   * Get user information
   */
  async getUserInfo(): Promise<any> {
    if (!this.accessToken) {
      throw new Error('Zoom access token not set');
    }

    try {
      const response = await fetch('https://api.zoom.us/v2/users/me', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error(`Failed to get Zoom user info: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting Zoom user info:', error);
      throw error;
    }
  }
}
