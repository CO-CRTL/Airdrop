/**
 * AI Todo Service
 * Detects natural language todo requests from chat messages and creates todos automatically
 * Great for Chat collaboration or solo exploring
 * 
 * Features:
 * - Natural language detection (e.g., "I need to remember to...", "Add a todo to...")
 * - Pattern matching for common todo phrases
 * - Optional AI-powered intent detection
 * - Integration with RemindersService
 */

import RemindersService from './RemindersService';
import GeminiFlashService from './GeminiFlashService';
import type { Reminder } from '../types/reminders';

export interface TodoDetectionResult {
  isTodoRequest: boolean;
  title?: string;
  notes?: string;
  dueAt?: string;
  confidence: number;
}

export interface CreateTodoResult {
  success: boolean;
  reminder?: Reminder;
  error?: string;
}

class AITodoService {
  private static instance: AITodoService;
  private remindersService: RemindersService;
  private geminiService: GeminiFlashService;

  // Common patterns that indicate todo intent
  private readonly TODO_PATTERNS = [
    // Direct requests
    /^(add|create|make|set)\s+(a\s+)?(todo|reminder|task|note)\s+(?:to\s+)?(?:remember\s+to\s+)?(.+)/i,
    /^(todo|reminder|task):\s*(.+)/i,
    /^remember\s+to\s+(.+)/i,
    /^don't\s+forget\s+to\s+(.+)/i,
    /^i\s+need\s+to\s+(.+)/i,
    /^i\s+should\s+(.+)/i,
    /^i\s+must\s+(.+)/i,
    /^i\s+have\s+to\s+(.+)/i,
    /^i\s+got\s+to\s+(.+)/i,
    /^i\s+gotta\s+(.+)/i,
    
    // Future tense indicators
    /^i'?ll\s+(.+)/i,
    /^i'm\s+going\s+to\s+(.+)/i,
    /^i\s+will\s+(.+)/i,
    
    // Suggestions
    /^(suggest|propose|recommend)\s+(?:a\s+)?(?:todo|reminder|task)\s+(?:to\s+)?(.+)/i,
    
    // Time-based
    /^(?:at|by|before|after)\s+([^,]+?),\s+(.+)/i,
    /^(.+?)\s+(?:at|by|before|after)\s+([^,]+)/i,
    
    // Lists
    /^add\s+(.+?)\s+to\s+(?:my\s+)?(?:todo|reminder|task)\s+list/i,
  ];

  // Phrases that explicitly want AI to create todos
  private readonly AI_TODO_PATTERNS = [
    /^(?:ai|assistant|bot|hey|okay|sure),?\s+(?:add|create|make|set)\s+(?:a\s+)?(?:todo|reminder|task)\s+(?:for|to|about)\s+(.+)/i,
    /^(?:ai|assistant|bot),?\s+(?:can\s+you\s+)?(?:add|create|make|set)\s+(?:a\s+)?(?:todo|reminder|task)\s+(?:for|to|about)?\s*(.+)/i,
    /^(?:please\s+)?(?:add|create|make|set)\s+(?:a\s+)?(?:todo|reminder|task)\s+(?:for|to|about)\s+(.+)/i,
  ];

  private constructor() {
    this.remindersService = RemindersService.getInstance();
    this.geminiService = GeminiFlashService.getInstance();
  }

  public static getInstance(): AITodoService {
    if (!AITodoService.instance) {
      AITodoService.instance = new AITodoService();
    }
    return AITodoService.instance;
  }

  /**
   * Detect if a message contains a todo request
   */
  public async detectTodoRequest(message: string): Promise<TodoDetectionResult> {
    const trimmed = message.trim();
    
    // Check explicit AI todo patterns first (highest confidence)
    for (const pattern of this.AI_TODO_PATTERNS) {
      const match = trimmed.match(pattern);
      if (match) {
        const title = this.extractTitle(match[match.length - 1] || trimmed);
        return {
          isTodoRequest: true,
          title,
          confidence: 0.95,
        };
      }
    }

    // Check general todo patterns
    for (const pattern of this.TODO_PATTERNS) {
      const match = trimmed.match(pattern);
      if (match) {
        const title = this.extractTitle(match[match.length - 1] || trimmed);
        const { notes, dueAt } = this.extractMetadata(trimmed);
        
        return {
          isTodoRequest: true,
          title,
          notes,
          dueAt,
          confidence: 0.8,
        };
      }
    }

    // Use AI for ambiguous cases (lower confidence threshold)
    if (trimmed.length > 10 && trimmed.length < 200) {
      const aiResult = await this.detectWithAI(trimmed);
      if (aiResult.isTodoRequest && aiResult.confidence > 0.6) {
        return aiResult;
      }
    }

    return {
      isTodoRequest: false,
      confidence: 0,
    };
  }

  /**
   * Extract title from matched text
   */
  private extractTitle(text: string): string {
    // Remove common prefixes
    let title = text
      .replace(/^(?:to|that|about)\s+/i, '')
      .replace(/^(?:i\s+need\s+to|i\s+should|i\s+must|i\s+have\s+to|i\s+got\s+to|i\s+gotta)\s+/i, '')
      .trim();

    // Capitalize first letter
    if (title.length > 0) {
      title = title.charAt(0).toUpperCase() + title.slice(1);
    }

    // Limit length
    if (title.length > 100) {
      title = title.substring(0, 97) + '...';
    }

    return title;
  }

  /**
   * Extract metadata (notes, due date) from text
   */
  private extractMetadata(text: string): { notes?: string; dueAt?: string } {
    const result: { notes?: string; dueAt?: string } = {};

    // Try to extract date/time
    const datePatterns = [
      /(?:at|by|before|after)\s+(\d{1,2}\/\d{1,2}\/\d{2,4})/i,
      /(?:at|by|before|after)\s+(\d{1,2}:\d{2})/i,
      /(?:at|by|before|after)\s+(tomorrow|today|next\s+week|next\s+month)/i,
      /(?:at|by|before|after)\s+(\w+\s+\d{1,2})/i,
    ];

    for (const pattern of datePatterns) {
      const match = text.match(pattern);
      if (match) {
        // Simple date parsing (could be enhanced)
        const dateStr = match[1];
        try {
          const parsedDate = this.parseRelativeDate(dateStr);
          if (parsedDate) {
            result.dueAt = parsedDate.toISOString();
          }
        } catch {
          // Ignore parsing errors
        }
        break;
      }
    }

    // Extract notes (text after "note:" or "description:")
    const notesMatch = text.match(/(?:note|description|details):\s*(.+)/i);
    if (notesMatch) {
      result.notes = notesMatch[1].trim();
    }

    return result;
  }

  /**
   * Parse relative date strings
   */
  private parseRelativeDate(dateStr: string): Date | null {
    const lower = dateStr.toLowerCase().trim();
    const now = new Date();
    
    if (lower === 'today') {
      return new Date(now.setHours(23, 59, 59, 999));
    }
    
    if (lower === 'tomorrow') {
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);
      tomorrow.setHours(23, 59, 59, 999);
      return tomorrow;
    }
    
    if (lower.includes('next week')) {
      const nextWeek = new Date(now);
      nextWeek.setDate(nextWeek.getDate() + 7);
      return nextWeek;
    }
    
    if (lower.includes('next month')) {
      const nextMonth = new Date(now);
      nextMonth.setMonth(nextMonth.getMonth() + 1);
      return nextMonth;
    }

    // Try parsing as date
    const parsed = new Date(dateStr);
    if (!isNaN(parsed.getTime())) {
      return parsed;
    }

    return null;
  }

  /**
   * Use AI to detect todo intent for ambiguous messages
   */
  private async detectWithAI(message: string): Promise<TodoDetectionResult> {
    try {
      // Use Gemini Flash for fast, free detection
      if (!this.geminiService.isAvailable()) {
        return { isTodoRequest: false, confidence: 0 };
      }

      const prompt = `Analyze this message and determine if the user wants to create a todo/reminder/task.

Message: "${message}"

Respond with JSON only:
{
  "isTodoRequest": true/false,
  "title": "extracted title if it's a todo request",
  "notes": "optional notes",
  "confidence": 0.0-1.0
}

If it's clearly a todo request, set isTodoRequest to true and extract a clear title. Otherwise, set isTodoRequest to false.`;

      const result = await this.geminiService.generateResponse({
        message: prompt,
        type: 'reference',
      });

      if (result.success && result.content) {
        try {
          // Try to extract JSON from response
          const jsonMatch = result.content.match(/\{[\s\S]*\}/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[0]);
            return {
              isTodoRequest: parsed.isTodoRequest || false,
              title: parsed.title,
              notes: parsed.notes,
              confidence: parsed.confidence || 0.5,
            };
          }
        } catch {
          // If JSON parsing fails, check if response indicates todo
          const lower = result.content.toLowerCase();
          if (lower.includes('todo') || lower.includes('reminder') || lower.includes('task')) {
            return {
              isTodoRequest: true,
              title: this.extractTitle(message),
              confidence: 0.6,
            };
          }
        }
      }
    } catch (error) {
      console.error('Error detecting todo with AI:', error);
    }

    return { isTodoRequest: false, confidence: 0 };
  }

  /**
   * Create a todo from a detected request
   */
  public async createTodoFromRequest(
    userId: string,
    detection: TodoDetectionResult
  ): Promise<CreateTodoResult> {
    if (!detection.isTodoRequest || !detection.title) {
      return {
        success: false,
        error: 'Invalid todo request',
      };
    }

    try {
      const reminder = await this.remindersService.create(userId, {
        title: detection.title,
        notes: detection.notes,
        dueAt: detection.dueAt,
      });

      return {
        success: true,
        reminder,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create todo',
      };
    }
  }

  /**
   * Process a chat message and create todo if detected
   */
  public async processMessage(
    userId: string,
    message: string
  ): Promise<CreateTodoResult | null> {
    const detection = await this.detectTodoRequest(message);
    
    if (detection.isTodoRequest && detection.confidence > 0.7) {
      return await this.createTodoFromRequest(userId, detection);
    }

    return null;
  }
}

export default AITodoService.getInstance();

