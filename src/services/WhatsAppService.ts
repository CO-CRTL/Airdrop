/**
 * WhatsAppService - Virtual number integration (no personal number required)
 * Uses WhatsApp Business API or Cloud API for messaging without connecting personal number
 */

import Constants from 'expo-constants';

export interface WhatsAppNumber {
  id: string;
  number: string;
  displayName: string;
  status: 'active' | 'inactive' | 'pending';
  provider: 'twilio' | 'messagebird' | 'cloud_api' | 'meta';
  verified: boolean;
}

export interface WhatsAppMessage {
  id: string;
  to: string;
  from: string;
  body: string;
  timestamp: string;
  status: 'sent' | 'delivered' | 'read' | 'failed';
  mediaUrl?: string;
  mediaType?: 'image' | 'video' | 'audio' | 'document';
}

export interface WhatsAppTemplate {
  id: string;
  name: string;
  language: string;
  category: 'MARKETING' | 'UTILITY' | 'AUTHENTICATION';
  status: 'APPROVED' | 'PENDING' | 'REJECTED';
}

class WhatsAppService {
  private static instance: WhatsAppService;
  private baseUrl = 'https://graph.facebook.com/v18.0';
  private twilioUrl = 'https://api.twilio.com/2010-04-01';
  private accessToken?: string;
  private phoneNumberId?: string;

  private constructor() {}

  public static getInstance(): WhatsAppService {
    if (!WhatsAppService.instance) {
      WhatsAppService.instance = new WhatsAppService();
    }
    return WhatsAppService.instance;
  }

  /**
   * Initialize WhatsApp Business API
   */
  public initialize(accessToken: string, phoneNumberId: string): void {
    this.accessToken = accessToken;
    this.phoneNumberId = phoneNumberId;
  }

  /**
   * Get virtual WhatsApp number via Twilio
   */
  public async getVirtualNumber(provider: 'twilio' | 'messagebird' | 'cloud_api' = 'cloud_api'): Promise<WhatsAppNumber> {
    try {
      if (provider === 'cloud_api') {
        // Meta WhatsApp Cloud API
        const accountId = Constants.expoConfig?.extra?.WHATSAPP_ACCOUNT_ID;
        const accessToken = Constants.expoConfig?.extra?.WHATSAPP_ACCESS_TOKEN;
        
        if (!accountId || !accessToken) {
          throw new Error('WhatsApp Cloud API credentials not configured');
        }

        const response = await fetch(
          `${this.baseUrl}/${accountId}/phone_numbers?access_token=${accessToken}`
        );
        if (!response.ok) throw new Error('Failed to get WhatsApp number');
        const data = await response.json();
        
        if (data.data && data.data.length > 0) {
          const number = data.data[0];
          return {
            id: number.id,
            number: number.display_phone_number || number.verified_name,
            displayName: number.verified_name || number.display_phone_number,
            status: 'active',
            provider: 'cloud_api',
            verified: number.code_verification_status === 'VERIFIED',
          };
        }
        
        throw new Error('No WhatsApp numbers available');
      } else if (provider === 'twilio') {
        // Twilio WhatsApp API
        const accountSid = Constants.expoConfig?.extra?.TWILIO_ACCOUNT_SID;
        const authToken = Constants.expoConfig?.extra?.TWILIO_AUTH_TOKEN;
        
        if (!accountSid || !authToken) {
          throw new Error('Twilio credentials not configured');
        }

        const credentials = btoa(`${accountSid}:${authToken}`);
        const response = await fetch(
          `${this.twilioUrl}/Accounts/${accountSid}/IncomingPhoneNumbers.json?PhoneNumberType=TOLLFREE&Type=mobile`,
          {
            headers: { Authorization: `Basic ${credentials}` },
          }
        );
        if (!response.ok) throw new Error('Failed to get Twilio number');
        const data = await response.json();
        
        if (data.incoming_phone_numbers && data.incoming_phone_numbers.length > 0) {
          const number = data.incoming_phone_numbers[0];
          return {
            id: number.sid,
            number: number.phone_number,
            displayName: number.friendly_name || number.phone_number,
            status: 'active',
            provider: 'twilio',
            verified: true,
          };
        }
        
        throw new Error('No Twilio numbers available');
      }
      
      throw new Error('Unsupported provider');
    } catch (error) {
      console.error('Error getting virtual number:', error);
      throw error;
    }
  }

  /**
   * Send WhatsApp message
   */
  public async sendMessage(
    to: string,
    message: string,
    mediaUrl?: string,
    mediaType?: 'image' | 'video' | 'audio' | 'document'
  ): Promise<WhatsAppMessage> {
    try {
      if (!this.accessToken || !this.phoneNumberId) {
        throw new Error('WhatsApp not initialized');
      }

      const payload: any = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: mediaUrl ? this.getMediaType(mediaType || 'image') : 'text',
      };

      if (mediaUrl) {
        payload[payload.type] = {
          link: mediaUrl,
          caption: message,
        };
      } else {
        payload.text = { body: message };
      }

      const response = await fetch(
        `${this.baseUrl}/${this.phoneNumberId}/messages?access_token=${this.accessToken}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Failed to send message');
      }

      const data = await response.json();
      return {
        id: data.messages[0].id,
        to,
        from: this.phoneNumberId,
        body: message,
        timestamp: new Date().toISOString(),
        status: 'sent',
        mediaUrl,
        mediaType,
      };
    } catch (error) {
      console.error('Error sending WhatsApp message:', error);
      throw error;
    }
  }

  /**
   * Send template message (requires approved template)
   */
  public async sendTemplate(
    to: string,
    templateName: string,
    language: string = 'en_US',
    parameters?: string[]
  ): Promise<WhatsAppMessage> {
    try {
      if (!this.accessToken || !this.phoneNumberId) {
        throw new Error('WhatsApp not initialized');
      }

      const payload: any = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to,
        type: 'template',
        template: {
          name: templateName,
          language: { code: language },
        },
      };

      if (parameters && parameters.length > 0) {
        payload.template.components = [
          {
            type: 'body',
            parameters: parameters.map((p) => ({ type: 'text', text: p })),
          },
        ];
      }

      const response = await fetch(
        `${this.baseUrl}/${this.phoneNumberId}/messages?access_token=${this.accessToken}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error?.message || 'Failed to send template');
      }

      const data = await response.json();
      return {
        id: data.messages[0].id,
        to,
        from: this.phoneNumberId,
        body: templateName,
        timestamp: new Date().toISOString(),
        status: 'sent',
      };
    } catch (error) {
      console.error('Error sending WhatsApp template:', error);
      throw error;
    }
  }

  /**
   * Get message templates
   */
  public async getTemplates(): Promise<WhatsAppTemplate[]> {
    try {
      if (!this.accessToken || !this.phoneNumberId) {
        throw new Error('WhatsApp not initialized');
      }

      const response = await fetch(
        `${this.baseUrl}/${this.phoneNumberId}/message_templates?access_token=${this.accessToken}`
      );
      if (!response.ok) throw new Error('Failed to get templates');
      const data = await response.json();
      return (data.data || []).map((t: any) => ({
        id: t.id,
        name: t.name,
        language: t.language || 'en_US',
        category: t.category,
        status: t.status,
      }));
    } catch (error) {
      console.error('Error getting templates:', error);
      throw error;
    }
  }

  private getMediaType(type: string): string {
    const map: Record<string, string> = {
      image: 'image',
      video: 'video',
      audio: 'audio',
      document: 'document',
    };
    return map[type] || 'image';
  }
}

export default WhatsAppService;


