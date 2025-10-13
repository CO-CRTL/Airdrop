export interface WidgetConfig {
  projectName: string;
  theme: string;
  size: 'small' | 'medium' | 'large';
  showWatermark: boolean;
  userId: string;
  donationEnabled?: boolean;
  recipientAddress?: string;
  recipientName?: string;
  suggestedAmounts?: number[];
}

export interface WidgetCode {
  html: string;
  react: string;
  iframe: string;
  markdown: string;
}

class DiscordWidgetService {
  private static instance: DiscordWidgetService;

  static getInstance(): DiscordWidgetService {
    if (!DiscordWidgetService.instance) {
      DiscordWidgetService.instance = new DiscordWidgetService();
    }
    return DiscordWidgetService.instance;
  }

  /**
   * Create widget configuration
   */
  createWidgetConfig(
    userId: string, 
    type: string, 
    options: {
      theme?: string;
      size?: string;
      showBalance?: boolean;
      showPrice?: boolean;
      showActions?: boolean;
      donationEnabled?: boolean;
      recipientAddress?: string;
      recipientName?: string;
      suggestedAmounts?: number[];
    }
  ): WidgetConfig {
    return {
      projectName: 'My Project',
      theme: options.theme || 'snek-blue',
      size: (options.size as any) || 'medium',
      showWatermark: false,
      userId,
      donationEnabled: options.donationEnabled || false,
      recipientAddress: options.recipientAddress,
      recipientName: options.recipientName,
      suggestedAmounts: options.suggestedAmounts || [5, 10, 25, 50, 100]
    };
  }

  /**
   * Get widget statistics
   */
  async getWidgetStats(): Promise<{
    totalWidgets: number;
    activeWidgets: number;
    totalUsage: number;
  }> {
    // Placeholder implementation - would fetch from database
    return {
      totalWidgets: 150,
      activeWidgets: 120,
      totalUsage: 5000
    };
  }

  /**
   * Generate widget code for different formats
   */
  generateWidgetCode(config: WidgetConfig): WidgetCode {
    const baseUrl = 'https://coins-online.app/widget';
    const params = new URLSearchParams({
      userId: config.userId,
      theme: config.theme,
      size: config.size,
      watermark: config.showWatermark.toString()
    });
    
    const widgetUrl = `${baseUrl}?${params.toString()}`;
    
    // Track widget usage for profit sharing
    this.trackWidgetUsage(config);
    
    return {
      html: this.generateHTMLCode(widgetUrl, config),
      react: this.generateReactCode(widgetUrl, config),
      iframe: widgetUrl,
      markdown: this.generateMarkdownCode(widgetUrl, config)
    };
  }

  /**
   * Track widget usage for profit sharing
   */
  private async trackWidgetUsage(config: WidgetConfig): Promise<void> {
    try {
      if (config.userId && config.userId !== 'current_user') {
        const WidgetProfitSharingService = (await import('./WidgetProfitSharingService')).default;
        const profitService = WidgetProfitSharingService.getInstance();
        
        await profitService.trackWidgetUsage(
          config.userId,
          config.projectName || 'default-widget',
          'donation', // Widget donation type
          1.0 // 1 ADA DON fee
        );
      }
    } catch (error) {
      console.error('Error tracking widget usage:', error);
    }
  }

  /**
   * Generate HTML embed code for verification Play button widget
   */
  private generateHTMLCode(widgetUrl: string, config: WidgetConfig): string {
    const watermark = config.showWatermark ? 
      '<div style="position: absolute; bottom: 8px; right: 8px; font-size: 10px; color: #8E8E93;">Powered by Coins Online</div>' : '';
    
    return `<div style="position: relative; display: inline-block;">
  <iframe 
    src="${widgetUrl}"
    width="${this.getWidth(config.size)}"
    height="${this.getHeight(config.size)}"
    frameborder="0"
    allowtransparency="true"
    style="border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.1);"
  ></iframe>
  ${watermark}
</div>`;
  }

  /**
   * Generate React component code for verification Play button widget
   */
  private generateReactCode(widgetUrl: string, config: WidgetConfig): string {
    const watermark = config.showWatermark ? 
      '<div style={{ position: "absolute", bottom: "8px", right: "8px", fontSize: "10px", color: "#8E8E93" }}>Powered by Coins Online</div>' : '';
    
    return `import React from 'react';

const CoinsOnlineVerificationWidget = ({ theme = '${config.theme}', size = '${config.size}' }) => {
  const widgetUrl = \`https://coins-online.app/widget?type=verification&theme=\${theme}&size=\${size}\`;
  
  return (
    <div style={{ position: 'relative', display: 'inline-block' }}>
      <iframe 
        src={widgetUrl}
        width="${this.getWidth(config.size)}"
        height="${this.getHeight(config.size)}"
        frameBorder="0"
        allowTransparency={true}
        style={{
          borderRadius: '8px',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)'
        }}
      />
      ${watermark}
    </div>
  );
};

export default CoinsOnlineVerificationWidget;`;
  }

  /**
   * Generate Markdown code
   */
  private generateMarkdownCode(widgetUrl: string, config: WidgetConfig): string {
    return `[Coins Online Widget](${widgetUrl})`;
  }

  /**
   * Generate verification widget button embed
   */
  generateWidgetButtonEmbed(config: WidgetConfig): any {
    const donationFeatures = config.donationEnabled ? 
      '\n• Donation support\n• Direct recipient payments\n• 0% platform fees' : '';
    
    return {
      title: '🎮 Verification Widget',
      description: 'Interactive Play button for verification flow on other platforms',
      color: this.getThemeColor(config.theme),
      fields: [
        {
          name: 'Verification Flow',
          value: 'Start (Login) → Play (AD) → Sign (Connect) → Play → Sign (Active)',
          inline: false
        },
        {
          name: 'Features',
          value: `• Iconic Play button\n• Complete verification flow\n• Cross-platform integration\n• Toggleable watermark${donationFeatures}`,
          inline: false
        },
        {
          name: 'Quick Actions',
          value: `[View Widget](${this.generateWidgetCode(config).iframe})\n[Copy HTML](${this.generateWidgetCode(config).html})`,
          inline: false
        }
      ],
      footer: {
        text: 'Coins Online - Discord Bot'
      }
    };
  }

  /**
   * Generate donation widget embed
   */
  generateDonationWidgetEmbed(config: WidgetConfig): any {
    if (!config.donationEnabled) {
      throw new Error('Donation widget requires donationEnabled to be true');
    }

    return {
      title: '💝 Donation Widget',
      description: `Support ${config.recipientName || 'this creator'} with a donation`,
      color: this.getThemeColor(config.theme),
      fields: [
        {
          name: 'Donation Features',
          value: '• Direct ADA/USD donations\n• 80:20 Developer:Dispenser split\n• Custom amounts\n• Optional messages\n• Instant processing',
          inline: false
        },
        {
          name: 'Suggested Amounts',
          value: config.suggestedAmounts?.map(amount => `$${amount}`).join(' • ') || '$5 • $10 • $25 • $50 • $100',
          inline: false
        },
        {
          name: 'Recipient',
          value: `**Name:** ${config.recipientName || 'Anonymous'}\n**Address:** \`${config.recipientAddress?.slice(0, 20)}...\``,
          inline: false
        },
        {
          name: 'Quick Actions',
          value: `[View Widget](${this.generateWidgetCode(config).iframe})\n[Copy HTML](${this.generateWidgetCode(config).html})`,
          inline: false
        }
      ],
      footer: {
        text: 'Coins Online - Donation Widget'
      }
    };
  }

  /**
   * Get width based on size
   */
  private getWidth(size: string): string {
    const widths = {
      'small': '300',
      'medium': '400',
      'large': '600'
    };
    return widths[size as keyof typeof widths] || '400';
  }

  /**
   * Get height based on size
   */
  private getHeight(size: string): string {
    const heights = {
      'small': '200',
      'medium': '300',
      'large': '400'
    };
    return heights[size as keyof typeof heights] || '300';
  }

  /**
   * Get theme color
   */
  private getThemeColor(theme: string): number {
    const colors: { [key: string]: number } = {
      'snek-blue': 0x007DFF,
      'rainbow-1': 0xFF6B6B,
      'rainbow-2': 0x4ECDC4,
      'rainbow-3': 0x45B7D1,
      'rainbow-4': 0x96CEB4,
      'rainbow-5': 0xFFEAA7,
      'rainbow-6': 0xDDA0DD,
      'rainbow-7': 0x98D8C8
    };
    return colors[theme] || 0x007DFF;
  }
}

export default DiscordWidgetService.getInstance();
