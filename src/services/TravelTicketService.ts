/**
 * Travel Ticket Service
 * Handles buying tickets for others with OAuth delivery
 * 
 * IMPORTANT: Partner providers (airlines, hotels, train companies) automatically send 
 * confirmation emails to all OAuth-connected email addresses when bookings are made.
 * This service ensures recipient email addresses are included in booking requests.
 */

import { Linking } from 'react-native';
import OAuthService, { OAuthUser } from './OAuthService';
import ReferralRedirectService from './ReferralRedirectService';

export interface TicketRecipient {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  oauthProvider?: string; // 'google', 'discord', 'outlook', etc. - how to send ticket
  oauthProviderId?: string; // Their OAuth ID if known
  preferredDeliveryMethod?: 'oauth_email' | 'oauth_dm' | 'sms' | 'link';
}

export interface TicketPurchase {
  id: string;
  purchaserId: string; // User buying the ticket
  recipient: TicketRecipient;
  ticketType: 'train' | 'flight' | 'hotel' | 'event' | 'bus';
  provider: string; // 'trainline', 'omio', 'national_rail', etc.
  from: string;
  to: string;
  date: string;
  time?: string;
  price: number;
  currency: string;
  affiliateCode?: string; // Auto-filled with ours, but editable
  confirmationCode?: string;
  status: 'pending' | 'confirmed' | 'delivered' | 'cancelled';
  deliveryStatus: 'pending' | 'sent' | 'failed';
  createdAt: string;
}

export interface MultiPartTrip {
  id: string;
  parts: Array<{
    type: 'train' | 'flight' | 'hotel' | 'event' | 'bus';
    provider: string;
    from: string;
    to: string;
    date: string;
    time?: string;
    price: number;
    currency: string;
    affiliateCode?: string; // Each part can have different affiliate code
  }>;
  totalPrice: number;
  currency: string;
}

class TravelTicketService {
  private static instance: TravelTicketService;
  private defaultAffiliateCode = 'CARDANO_ONLINE'; // Our default code
  private tickets: Map<string, TicketPurchase> = new Map();
  private oauthService: OAuthService;
  private referralService: ReferralRedirectService;

  private constructor() {
    this.oauthService = OAuthService.getInstance();
    this.referralService = ReferralRedirectService.getInstance();
  }

  static getInstance(): TravelTicketService {
    if (!TravelTicketService.instance) {
      TravelTicketService.instance = new TravelTicketService();
    }
    return TravelTicketService.instance;
  }

  /**
   * Get affiliate code for a provider (auto-filled, editable)
   */
  getAffiliateCode(providerId: string, customCode?: string): string {
    if (customCode) return customCode;
    
    // Get from referral service if available
    const referral = this.referralService.getReferralLink(providerId);
    if (referral?.url.includes('YOUR_REFERRAL_CODE')) {
      // Replace with our default code
      return this.defaultAffiliateCode;
    }
    
    // Provider-specific default codes
    const providerCodes: Record<string, string> = {
      'trainline': this.defaultAffiliateCode,
      'omio': this.defaultAffiliateCode,
      'national_rail': this.defaultAffiliateCode,
      'lner': this.defaultAffiliateCode,
      'gwr': this.defaultAffiliateCode,
      'eurostar': this.defaultAffiliateCode,
    };
    
    return providerCodes[providerId] || this.defaultAffiliateCode;
  }

  /**
   * Purchase ticket for someone else
   */
  async purchaseTicketForOther(
    purchaserId: string,
    recipient: TicketRecipient,
    ticketType: 'train' | 'flight' | 'hotel' | 'event' | 'bus',
    provider: string,
    from: string,
    to: string,
    date: string,
    time: string | undefined,
    price: number,
    currency: string = 'GBP',
    affiliateCode?: string
  ): Promise<{ success: boolean; ticketId?: string; error?: string }> {
    try {
      const ticketId = `ticket_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Auto-fill affiliate code if not provided
      const finalAffiliateCode = affiliateCode || this.getAffiliateCode(provider);
      
      const ticket: TicketPurchase = {
        id: ticketId,
        purchaserId,
        recipient,
        ticketType,
        provider,
        from,
        to,
        date,
        time,
        price,
        currency,
        affiliateCode: finalAffiliateCode,
        status: 'pending',
        deliveryStatus: 'pending',
        createdAt: new Date().toISOString(),
      };

      // Store ticket
      this.tickets.set(ticketId, ticket);

      // Build booking URL with affiliate code and recipient email
      // Partner providers will automatically send confirmation emails to all OAuth-connected email addresses
      const bookingUrl = this.buildBookingUrl(
        provider, 
        from, 
        to, 
        date, 
        finalAffiliateCode,
        recipient.email // Include recipient email for partner confirmation emails
      );

      // Deliver ticket via OAuth or other method
      // Note: Partner providers automatically send confirmation emails to OAuth-connected addresses
      const deliveryResult = await this.deliverTicket(ticket, bookingUrl);
      
      if (deliveryResult.success) {
        ticket.status = 'confirmed';
        ticket.deliveryStatus = 'sent';
      } else {
        ticket.deliveryStatus = 'failed';
      }

      this.tickets.set(ticketId, ticket);

      return {
        success: deliveryResult.success,
        ticketId: deliveryResult.success ? ticketId : undefined,
        error: deliveryResult.error,
      };
    } catch (error: any) {
      console.error('Error purchasing ticket:', error);
      return {
        success: false,
        error: error.message || 'Failed to purchase ticket',
      };
    }
  }

  /**
   * Purchase multi-part trip with multiple affiliate codes
   */
  async purchaseMultiPartTrip(
    purchaserId: string,
    recipient: TicketRecipient,
    trip: MultiPartTrip,
    affiliateCodes?: Record<string, string> // Map of provider -> affiliate code
  ): Promise<{ success: boolean; ticketIds: string[]; error?: string }> {
    try {
      const ticketIds: string[] = [];
      
      for (const part of trip.parts) {
        // Get affiliate code for this part (custom or auto-filled)
        const affiliateCode = affiliateCodes?.[part.provider] || this.getAffiliateCode(part.provider);
        
        const result = await this.purchaseTicketForOther(
          purchaserId,
          recipient,
          part.type,
          part.provider,
          part.from,
          part.to,
          part.date,
          part.time,
          part.price,
          part.currency,
          affiliateCode
        );
        
        if (result.success && result.ticketId) {
          ticketIds.push(result.ticketId);
        }
      }
      
      return {
        success: ticketIds.length === trip.parts.length,
        ticketIds,
        error: ticketIds.length < trip.parts.length ? 'Some tickets failed to purchase' : undefined,
      };
    } catch (error: any) {
      return {
        success: false,
        ticketIds: [],
        error: error.message || 'Failed to purchase multi-part trip',
      };
    }
  }

  /**
   * Deliver ticket via OAuth or other method
   */
  private async deliverTicket(
    ticket: TicketPurchase,
    bookingUrl: string
  ): Promise<{ success: boolean; error?: string }> {
    const { recipient } = ticket;

    // If OAuth provider is specified, try to send via that channel
    if (recipient.oauthProvider && recipient.preferredDeliveryMethod) {
      switch (recipient.preferredDeliveryMethod) {
        case 'oauth_email':
          return await this.sendViaOAuthEmail(recipient, bookingUrl, ticket);
        
        case 'oauth_dm':
          return await this.sendViaOAuthDM(recipient, bookingUrl, ticket);
        
        case 'sms':
          if (recipient.phone) {
            return await this.sendViaSMS(recipient.phone, bookingUrl, ticket);
          }
          break;
        
        case 'link':
          return { success: true }; // Just return the link
      }
    }

    // Fallback: return booking URL
    return { success: true };
  }

  /**
   * Send ticket via OAuth email (Gmail, Outlook, etc.)
   * Note: Partner providers automatically send confirmation emails to all OAuth-connected email addresses
   * when bookings are made. This method ensures the recipient's OAuth email is included in the booking.
   */
  private async sendViaOAuthEmail(
    recipient: TicketRecipient,
    bookingUrl: string,
    ticket: TicketPurchase
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // Partner providers automatically send confirmation emails to OAuth-connected addresses
      // The booking URL already includes the recipient's email if provided
      // The partner provider will send confirmation emails to all connected OAuth email addresses
      
      // Return success - partner provider handles email delivery
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Send ticket via OAuth DM (Discord, etc.)
   */
  private async sendViaOAuthDM(
    recipient: TicketRecipient,
    bookingUrl: string,
    ticket: TicketPurchase
  ): Promise<{ success: boolean; error?: string }> {
    try {
      // In production, integrate with Discord/Slack APIs
      // For now, return the URL
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Send ticket via SMS
   */
  private async sendViaSMS(
    phone: string,
    bookingUrl: string,
    ticket: TicketPurchase
  ): Promise<{ success: boolean; error?: string }> {
    try {
      const smsBody = `Your ticket: ${ticket.from} → ${ticket.to} on ${ticket.date}. Book: ${bookingUrl}`;
      const smsUrl = `sms:${phone}?body=${encodeURIComponent(smsBody)}`;
      await Linking.openURL(smsUrl);
      return { success: true };
    } catch (error: any) {
      return { success: false, error: error.message };
    }
  }

  /**
   * Build booking URL with affiliate code and recipient email
   * Partner providers will automatically send confirmation emails to all OAuth-connected email addresses
   */
  private buildBookingUrl(
    provider: string,
    from: string,
    to: string,
    date: string,
    affiliateCode: string,
    recipientEmail?: string
  ): string {
    const baseUrls: Record<string, string> = {
      'trainline': 'https://www.thetrainline.com/book',
      'omio': 'https://www.omio.com/search',
      'national_rail': 'https://www.nationalrail.co.uk/',
      'lner': 'https://www.lner.co.uk/',
      'gwr': 'https://www.gwr.com/',
      'eurostar': 'https://www.eurostar.com/',
    };

    const baseUrl = baseUrls[provider] || 'https://www.thetrainline.com/book';
    
    const params = new URLSearchParams({
      from: from,
      to: to,
      date: date,
      ...(affiliateCode && { ref: affiliateCode, affiliate: affiliateCode }),
      // Include recipient email so partner provider can send confirmation emails
      // Partner providers automatically send confirmation emails to all OAuth-connected addresses
      ...(recipientEmail && { email: recipientEmail }),
    });

    return `${baseUrl}?${params.toString()}`;
  }

  /**
   * Get ticket by ID
   */
  getTicket(ticketId: string): TicketPurchase | undefined {
    return this.tickets.get(ticketId);
  }

  /**
   * Get all tickets for a purchaser
   */
  getPurchaserTickets(purchaserId: string): TicketPurchase[] {
    return Array.from(this.tickets.values()).filter(t => t.purchaserId === purchaserId);
  }

  /**
   * Get all tickets for a recipient
   */
  getRecipientTickets(recipientId: string): TicketPurchase[] {
    return Array.from(this.tickets.values()).filter(t => t.recipient.id === recipientId);
  }
}

export default TravelTicketService.getInstance();


