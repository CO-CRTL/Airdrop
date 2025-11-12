/**
 * Universal Action Button Service
 * 
 * Universal action buttons on any data point:
 * ℠ - Send message (QR, Airdrop, Link)
 * ? - AI reference (with circle)
 * © - Copy button
 * ® - I Mint (use real universal tourist info symbol) - SWAPPED with ℹ
 * ℹ - Registered Real minted back ups (Real R) - SWAPPED with ®
 * ™ - Prediction market
 * $ - Donate button (with circle)
 * <Share> - Universal share button
 */

export interface UniversalActionButton {
  symbol: '℠' | '?' | '©' | '®' | 'ℹ' | '™' | '$' | 'share';
  name: string;
  action: string;
  icon: string;
  description: string;
}

export interface DataPointAction {
  dataPointId: string;
  dataType: string;
  actions: UniversalActionButton[];
}

export default class UniversalActionButtonService {
  private static instance: UniversalActionButtonService;

  private constructor() {}

  public static getInstance(): UniversalActionButtonService {
    if (!UniversalActionButtonService.instance) {
      UniversalActionButtonService.instance = new UniversalActionButtonService();
    }
    return UniversalActionButtonService.instance;
  }

  /**
   * Get all universal action buttons
   * Note: ℹ and ® are swapped:
   * - ® is now "I Mint" (was Registered Real)
   * - ℹ is now "Registered Real minted back ups" (was I Mint)
   */
  getUniversalActions(): UniversalActionButton[] {
    return [
      {
        symbol: '℠',
        name: 'Send Message',
        action: 'send_message',
        icon: 'chatbubble-ellipses',
        description: 'Send message (QR, Airdrop, Link)',
      },
      {
        symbol: '?',
        name: 'AI Reference',
        action: 'ai_reference',
        icon: 'help-circle',
        description: 'AI reference (with circle)',
      },
      {
        symbol: '©',
        name: 'Copy',
        action: 'copy',
        icon: 'copy',
        description: 'Copy button',
      },
      {
        symbol: '®',
        name: 'I Mint',
        action: 'i_mint',
        icon: 'information-circle', // Universal tourist info symbol
        description: 'I Mint (use real universal tourist info symbol)',
      },
      {
        symbol: 'ℹ',
        name: 'Registered Real Minted Backups',
        action: 'registered_real',
        icon: 'shield-checkmark',
        description: 'Registered Real minted back ups (Real R)',
      },
      {
        symbol: '™',
        name: 'Prediction Market',
        action: 'prediction_market',
        icon: 'bulb',
        description: 'Prediction market',
      },
      {
        symbol: '$',
        name: 'Donate',
        action: 'donate',
        icon: 'heart-circle',
        description: 'Donate button (with circle)',
      },
      {
        symbol: 'share',
        name: 'Share',
        action: 'share',
        icon: 'share-social',
        description: 'Universal share button',
      },
    ];
  }

  /**
   * Start form/chat on any data point from ℠ button
   */
  async startFormOrChat(params: {
    dataPointId: string;
    dataType: string;
    action: 'form' | 'chat';
  }): Promise<{
    formId?: string;
    chatId?: string;
    chain: 'ada' | 'erg' | 'iagon' | 'all';
  }> {
    // Start form or chat on any data point
    // Chats can be on any chain (wallet level)
    return {
      chatId: `chat_${Date.now()}`,
      chain: 'ada', // Default, can be any chain
    };
  }

  /**
   * Share: QR link and airdrop (mobile to mobile), RFID
   */
  async shareDataPoint(params: {
    dataPointId: string;
    method: 'qr' | 'airdrop' | 'rfid' | 'link';
  }): Promise<{
    qrCode?: string;
    airdropLink?: string;
    rfidTag?: string;
    shareLink?: string;
  }> {
    // Share functionality
    return {
      shareLink: `https://app.com/share/${params.dataPointId}`,
    };
  }
}


