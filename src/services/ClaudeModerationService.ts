export interface ClaudeModerationRequest {
  id: string;
  serverId: string;
  channelId: string;
  messageId: string;
  content: string;
  userId: string;
  username: string;
  messageType: 'text' | 'image' | 'embed' | 'attachment';
  timestamp: string;
  creditsRequired: number;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  result?: ClaudeModerationResult;
  processedAt?: string;
}

export interface ClaudeModerationResult {
  isApproved: boolean;
  confidence: number; // 0-100
  violations: ModerationViolation[];
  suggestions: string[];
  replacementText?: string;
  action: 'approve' | 'reject' | 'edit' | 'warn';
  reasoning: string;
}

export interface ModerationViolation {
  type: 'spam' | 'harassment' | 'hate_speech' | 'inappropriate' | 'off_topic' | 'self_promotion' | 'nsfw';
  severity: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  confidence: number;
  suggestedAction: 'delete' | 'edit' | 'warn' | 'timeout' | 'ban';
}

export interface ServerModerationSettings {
  serverId: string;
  ownerId: string;
  isEnabled: boolean;
  creditsPerMessage: number;
  autoModerate: boolean;
  moderationLevel: 'strict' | 'moderate' | 'lenient';
  customRules: string[];
  whitelistUsers: string[];
  blacklistUsers: string[];
  notificationChannel?: string;
}

class ClaudeModerationService {
  private static instance: ClaudeModerationService;
  
  private readonly CREDITS_PER_MESSAGE = 1; // 1 credit per moderation request
  private readonly CREDITS_PER_IMAGE = 2; // 2 credits for image moderation
  
  private constructor() {}

  public static getInstance(): ClaudeModerationService {
    if (!ClaudeModerationService.instance) {
      ClaudeModerationService.instance = new ClaudeModerationService();
    }
    return ClaudeModerationService.instance;
  }

  /**
   * Enable Claude moderation for Discord server
   */
  public async enableServerModeration(
    serverId: string,
    ownerId: string,
    settings: Partial<ServerModerationSettings> = {}
  ): Promise<{
    success: boolean;
    moderationSettings?: ServerModerationSettings;
    error?: string;
  }> {
    try {
      // Check if user has enough credits
      const hasCredits = await this.checkUserCredits(ownerId, 100); // 100 credits to enable
      if (!hasCredits) {
        return {
          success: false,
          error: 'Insufficient credits to enable Claude moderation. Need 100 credits.'
        };
      }

      const moderationSettings: ServerModerationSettings = {
        serverId,
        ownerId,
        isEnabled: true,
        creditsPerMessage: settings.creditsPerMessage || this.CREDITS_PER_MESSAGE,
        autoModerate: settings.autoModerate ?? true,
        moderationLevel: settings.moderationLevel || 'moderate',
        customRules: settings.customRules || [],
        whitelistUsers: settings.whitelistUsers || [],
        blacklistUsers: settings.blacklistUsers || [],
        notificationChannel: settings.notificationChannel
      };

      // Store moderation settings
      await this.storeModerationSettings(moderationSettings);

      // Deduct setup credits
      await this.deductCredits(ownerId, 100, 'Claude moderation setup');

      return {
        success: true,
        moderationSettings
      };
    } catch (error) {
      console.error('Error enabling Claude moderation:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to enable Claude moderation'
      };
    }
  }

  /**
   * Moderate Discord message with Claude
   */
  public async moderateMessage(
    serverId: string,
    channelId: string,
    messageId: string,
    content: string,
    userId: string,
    username: string,
    messageType: 'text' | 'image' | 'embed' | 'attachment' = 'text'
  ): Promise<{
    success: boolean;
    result?: ClaudeModerationResult;
    error?: string;
  }> {
    try {
      // Get server moderation settings
      const settings = await this.getModerationSettings(serverId);
      if (!settings || !settings.isEnabled) {
        return {
          success: false,
          error: 'Claude moderation not enabled for this server'
        };
      }

      // Check if user is whitelisted
      if (settings.whitelistUsers.includes(userId)) {
        return {
          success: true,
          result: {
            isApproved: true,
            confidence: 100,
            violations: [],
            suggestions: [],
            action: 'approve',
            reasoning: 'User is whitelisted'
          }
        };
      }

      // Check if user is blacklisted
      if (settings.blacklistUsers.includes(userId)) {
        return {
          success: true,
          result: {
            isApproved: false,
            confidence: 100,
            violations: [{
              type: 'harassment',
              severity: 'high',
              description: 'User is blacklisted',
              confidence: 100,
              suggestedAction: 'ban'
            }],
            suggestions: [],
            action: 'reject',
            reasoning: 'User is blacklisted'
          }
        };
      }

      // Calculate credits required
      const creditsRequired = messageType === 'image' ? this.CREDITS_PER_IMAGE : this.CREDITS_PER_MESSAGE;

      // Check if server owner has enough credits
      const hasCredits = await this.checkUserCredits(settings.ownerId, creditsRequired);
      if (!hasCredits) {
        return {
          success: false,
          error: `Insufficient credits for moderation. Need ${creditsRequired} credits.`
        };
      }

      // Create moderation request
      const request: ClaudeModerationRequest = {
        id: `mod_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        serverId,
        channelId,
        messageId,
        content,
        userId,
        username,
        messageType,
        timestamp: new Date().toISOString(),
        creditsRequired,
        status: 'pending'
      };

      // Store request
      await this.storeModerationRequest(request);

      // Process with Claude
      const result = await this.processWithClaude(request, settings);

      // Update request with result
      await this.updateModerationRequest(request.id, {
        status: 'completed',
        result,
        processedAt: new Date().toISOString()
      });

      // Deduct credits
      await this.deductCredits(settings.ownerId, creditsRequired, `Claude moderation for message ${messageId}`);

      return {
        success: true,
        result
      };
    } catch (error) {
      console.error('Error moderating message:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to moderate message'
      };
    }
  }

  /**
   * Process moderation request with Claude
   */
  private async processWithClaude(
    request: ClaudeModerationRequest,
    settings: ServerModerationSettings
  ): Promise<ClaudeModerationResult> {
    try {
      const prompt = this.buildModerationPrompt(request, settings);
      
      // Call Claude API
      const claudeResponse = await this.callClaudeAPI(prompt);
      
      // Parse Claude response
      return this.parseClaudeModerationResponse(claudeResponse);
    } catch (error) {
      console.error('Error processing with Claude:', error);
      return {
        isApproved: false,
        confidence: 0,
        violations: [{
          type: 'inappropriate',
          severity: 'medium',
          description: 'Error processing moderation request',
          confidence: 0,
          suggestedAction: 'warn'
        }],
        suggestions: ['Please try again later'],
        action: 'warn',
        reasoning: 'Technical error occurred during moderation'
      };
    }
  }

  /**
   * Build moderation prompt for Claude
   */
  private buildModerationPrompt(
    request: ClaudeModerationRequest,
    settings: ServerModerationSettings
  ): string {
    const customRules = settings.customRules.length > 0 
      ? `\n\nCustom Server Rules:\n${settings.customRules.map(rule => `- ${rule}`).join('\n')}`
      : '';

    return `You are Claude, an AI moderator for a Discord server. Please analyze this message and provide moderation recommendations.

Server Moderation Level: ${settings.moderationLevel}
Message Type: ${request.messageType}
User: ${request.username}

Message Content:
"${request.content}"

Please analyze this message for:
1. Spam or repetitive content
2. Harassment or bullying
3. Hate speech or discrimination
4. Inappropriate content (NSFW, violence, etc.)
5. Off-topic discussions
6. Self-promotion or advertising
7. Any violations of server rules

${customRules}

Provide your analysis in this JSON format:
{
  "isApproved": boolean,
  "confidence": number (0-100),
  "violations": [
    {
      "type": "spam|harassment|hate_speech|inappropriate|off_topic|self_promotion|nsfw",
      "severity": "low|medium|high|critical",
      "description": "Brief description of the violation",
      "confidence": number (0-100),
      "suggestedAction": "delete|edit|warn|timeout|ban"
    }
  ],
  "suggestions": ["Helpful suggestions for improvement"],
  "replacementText": "Suggested replacement text (if editing)",
  "action": "approve|reject|edit|warn",
  "reasoning": "Brief explanation of your decision"
}

Be thorough but fair in your analysis. Consider the context and intent of the message.`;
  }

  /**
   * Call Claude API for moderation
   */
  private async callClaudeAPI(prompt: string): Promise<string> {
    try {
      // This would call the actual Claude API
      // For now, return a mock response
      return JSON.stringify({
        isApproved: true,
        confidence: 85,
        violations: [],
        suggestions: ["Keep the conversation respectful"],
        action: "approve",
        reasoning: "Message appears to be appropriate for the server"
      });
    } catch (error) {
      console.error('Error calling Claude API:', error);
      throw error;
    }
  }

  /**
   * Parse Claude moderation response
   */
  private parseClaudeModerationResponse(response: string): ClaudeModerationResult {
    try {
      const parsed = JSON.parse(response);
      return {
        isApproved: parsed.isApproved,
        confidence: parsed.confidence,
        violations: parsed.violations || [],
        suggestions: parsed.suggestions || [],
        replacementText: parsed.replacementText,
        action: parsed.action,
        reasoning: parsed.reasoning
      };
    } catch (error) {
      console.error('Error parsing Claude response:', error);
      return {
        isApproved: false,
        confidence: 0,
        violations: [{
          type: 'inappropriate',
          severity: 'medium',
          description: 'Error parsing moderation response',
          confidence: 0,
          suggestedAction: 'warn'
        }],
        suggestions: ['Please try again later'],
        action: 'warn',
        reasoning: 'Error processing moderation response'
      };
    }
  }

  /**
   * Get server moderation settings
   */
  public async getModerationSettings(serverId: string): Promise<ServerModerationSettings | null> {
    try {
      // This would query the database
      return null;
    } catch (error) {
      console.error('Error getting moderation settings:', error);
      return null;
    }
  }

  /**
   * Update moderation settings
   */
  public async updateModerationSettings(
    serverId: string,
    updates: Partial<ServerModerationSettings>
  ): Promise<{
    success: boolean;
    error?: string;
  }> {
    try {
      await this.storeModerationSettings(updates as ServerModerationSettings);
      return { success: true };
    } catch (error) {
      console.error('Error updating moderation settings:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update settings'
      };
    }
  }

  // Helper methods (placeholders)
  private async checkUserCredits(userId: string, credits: number): Promise<boolean> {
    // This would check user's credit balance
    return true; // Placeholder
  }

  private async deductCredits(userId: string, credits: number, reason: string): Promise<void> {
    console.log(`Deducting ${credits} credits from user ${userId} for: ${reason}`);
  }

  private async storeModerationSettings(settings: ServerModerationSettings): Promise<void> {
    console.log('Storing moderation settings:', settings);
  }

  private async storeModerationRequest(request: ClaudeModerationRequest): Promise<void> {
    console.log('Storing moderation request:', request);
  }

  private async updateModerationRequest(
    requestId: string,
    updates: Partial<ClaudeModerationRequest>
  ): Promise<void> {
    console.log('Updating moderation request:', requestId, updates);
  }
}

export default ClaudeModerationService;
