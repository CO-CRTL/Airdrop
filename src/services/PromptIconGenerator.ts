/**
 * Prompt Icon Generator Service
 * Generates icons based on prompt text using AI or pattern matching
 */

import GeminiFlashService from './GeminiFlashService';
import ClaudeAIService from './ClaudeAIService';

export interface IconGenerationResult {
  success: boolean;
  icon?: string; // Ionicons name or emoji
  emoji?: string; // Emoji representation
  color?: string; // Suggested color
  error?: string;
}

class PromptIconGenerator {
  private static instance: PromptIconGenerator;
  private geminiService: GeminiFlashService;
  private claudeService: ClaudeAIService;
  private iconCache: Map<string, IconGenerationResult> = new Map();

  // Common prompt patterns mapped to icons
  private readonly iconPatterns: Array<{
    pattern: RegExp;
    icon: string;
    emoji: string;
    color: string;
  }> = [
    // Space/astronomy
    { pattern: /space|rocket|mars|moon|planet|star|galaxy|astronaut/i, icon: 'rocket', emoji: '🚀', color: '#6366F1' },
    // Design/creative
    { pattern: /design|create|build|make|art|draw|paint|sketch/i, icon: 'brush', emoji: '🎨', color: '#EC4899' },
    // Code/programming
    { pattern: /code|program|script|function|algorithm|debug|develop/i, icon: 'code', emoji: '💻', color: '#10B981' },
    // Data/analytics
    { pattern: /data|analyze|chart|graph|statistics|metrics|report/i, icon: 'analytics', emoji: '📊', color: '#F59E0B' },
    // Writing/text
    { pattern: /write|text|document|article|blog|story|content/i, icon: 'document-text', emoji: '📝', color: '#8B5CF6' },
    // Image/photo
    { pattern: /image|photo|picture|image|visual|graphic/i, icon: 'image', emoji: '🖼️', color: '#06B6D4' },
    // Video
    { pattern: /video|film|movie|animation|clip/i, icon: 'videocam', emoji: '🎬', color: '#EF4444' },
    // Music/audio
    { pattern: /music|audio|sound|song|track|melody/i, icon: 'musical-notes', emoji: '🎵', color: '#A855F7' },
    // Business/finance
    { pattern: /business|finance|money|revenue|profit|investment|trading/i, icon: 'cash', emoji: '💰', color: '#10B981' },
    // Health/fitness
    { pattern: /health|fitness|exercise|workout|diet|nutrition/i, icon: 'fitness', emoji: '💪', color: '#EF4444' },
    // Travel
    { pattern: /travel|trip|journey|vacation|flight|hotel/i, icon: 'airplane', emoji: '✈️', color: '#06B6D4' },
    // Food
    { pattern: /food|recipe|cooking|meal|restaurant|dining/i, icon: 'restaurant', emoji: '🍽️', color: '#F59E0B' },
    // Education/learning
    { pattern: /learn|study|education|course|lesson|tutorial|teach/i, icon: 'school', emoji: '📚', color: '#8B5CF6' },
    // Shopping
    { pattern: /shop|buy|purchase|product|store|marketplace/i, icon: 'cart', emoji: '🛒', color: '#EC4899' },
    // Social
    { pattern: /social|friend|chat|message|community|network/i, icon: 'people', emoji: '👥', color: '#6366F1' },
    // Weather
    { pattern: /weather|climate|temperature|forecast|rain|sun/i, icon: 'partly-sunny', emoji: '☀️', color: '#F59E0B' },
    // Calendar/time
    { pattern: /calendar|schedule|time|date|event|meeting|appointment/i, icon: 'calendar', emoji: '📅', color: '#8B5CF6' },
    // Location/map
    { pattern: /location|map|place|address|navigation|directions/i, icon: 'map', emoji: '📍', color: '#06B6D4' },
    // Security/privacy
    { pattern: /security|privacy|lock|password|encrypt|protect/i, icon: 'lock-closed', emoji: '🔒', color: '#EF4444' },
    // Settings/config
    { pattern: /settings|config|preferences|options|setup/i, icon: 'settings', emoji: '⚙️', color: '#6B7280' },
  ];

  private constructor() {
    this.geminiService = GeminiFlashService.getInstance();
    this.claudeService = ClaudeAIService.getInstance();
  }

  public static getInstance(): PromptIconGenerator {
    if (!PromptIconGenerator.instance) {
      PromptIconGenerator.instance = new PromptIconGenerator();
    }
    return PromptIconGenerator.instance;
  }

  /**
   * Generate icon from prompt text
   */
  public async generateIcon(promptText: string, useAI: boolean = false): Promise<IconGenerationResult> {
    // Check cache first
    const cacheKey = promptText.toLowerCase().trim();
    if (this.iconCache.has(cacheKey)) {
      return this.iconCache.get(cacheKey)!;
    }

    // Try pattern matching first (fast and free)
    const patternMatch = this.matchPattern(promptText);
    if (patternMatch && !useAI) {
      this.iconCache.set(cacheKey, patternMatch);
      return patternMatch;
    }

    // Use AI if requested or pattern matching failed
    if (useAI || !patternMatch) {
      const aiResult = await this.generateWithAI(promptText);
      if (aiResult.success) {
        this.iconCache.set(cacheKey, aiResult);
        return aiResult;
      }
    }

    // Fallback to default
    const defaultResult: IconGenerationResult = {
      success: true,
      icon: 'sparkles',
      emoji: '✨',
      color: '#6366F1',
    };
    this.iconCache.set(cacheKey, defaultResult);
    return defaultResult;
  }

  /**
   * Match prompt against known patterns
   */
  private matchPattern(promptText: string): IconGenerationResult | null {
    for (const { pattern, icon, emoji, color } of this.iconPatterns) {
      if (pattern.test(promptText)) {
        return {
          success: true,
          icon,
          emoji,
          color,
        };
      }
    }
    return null;
  }

  /**
   * Generate icon using AI
   */
  private async generateWithAI(promptText: string): Promise<IconGenerationResult> {
    try {
      // Use Gemini Flash for fast, free generation
      if (this.geminiService.isAvailable()) {
        const prompt = `Based on this prompt, suggest an appropriate icon:
"${promptText}"

Respond with JSON only:
{
  "icon": "ionicons_name",
  "emoji": "emoji_character",
  "color": "#hex_color",
  "reasoning": "brief explanation"
}

Choose from common Ionicons names like: rocket, brush, code, analytics, document-text, image, videocam, musical-notes, cash, fitness, airplane, restaurant, school, cart, people, partly-sunny, calendar, map, lock-closed, settings, sparkles, etc.`;

        const result = await this.geminiService.generateResponse({
          message: prompt,
          type: 'reference',
        });

        if (result.success && result.content) {
          try {
            const jsonMatch = result.content.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              const parsed = JSON.parse(jsonMatch[0]);
              return {
                success: true,
                icon: parsed.icon || 'sparkles',
                emoji: parsed.emoji || '✨',
                color: parsed.color || '#6366F1',
              };
            }
          } catch {
            // JSON parsing failed, fall through to default
          }
        }
      }

      // Fallback to Claude if Gemini fails
      if (this.claudeService.isAvailable()) {
        const prompt = `Based on this prompt, suggest an appropriate icon name (Ionicons), emoji, and color:
"${promptText}"

Respond with JSON: {"icon": "name", "emoji": "emoji", "color": "#hex"}`;

        const result = await this.claudeService.generateResponse({
          message: prompt,
          type: 'reference',
        });

        if (result.success && result.content) {
          try {
            const jsonMatch = result.content.match(/\{[\s\S]*\}/);
            if (jsonMatch) {
              const parsed = JSON.parse(jsonMatch[0]);
              return {
                success: true,
                icon: parsed.icon || 'sparkles',
                emoji: parsed.emoji || '✨',
                color: parsed.color || '#6366F1',
              };
            }
          } catch {
            // JSON parsing failed
          }
        }
      }
    } catch (error) {
      console.error('Error generating icon with AI:', error);
    }

    return {
      success: false,
      error: 'AI generation failed',
    };
  }

  /**
   * Clear icon cache
   */
  public clearCache(): void {
    this.iconCache.clear();
  }

  /**
   * Get cached icon
   */
  public getCachedIcon(promptText: string): IconGenerationResult | null {
    const cacheKey = promptText.toLowerCase().trim();
    return this.iconCache.get(cacheKey) || null;
  }
}

export default PromptIconGenerator;

