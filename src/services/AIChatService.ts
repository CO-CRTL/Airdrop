/**
 * AI Chat Service
 * Manages AI chat sessions integrated into the multi-chat system
 * Allows users to have multiple AI conversations as separate chats
 */

import AsyncStorage from '@react-native-async-storage/async-storage';
import ClaudeAIService from './ClaudeAIService';
import GeminiFlashService from './GeminiFlashService';
import type { ChatGroup } from '../types/chat';

export interface AIChatSession {
  id: string;
  userId: string;
  chatId: string; // Links to ChatGroup
  name: string;
  provider: 'claude' | 'gemini' | 'auto';
  model?: string;
  systemPrompt?: string;
  createdAt: Date;
  lastActivity: Date;
  messageCount: number;
  metadata?: {
    context?: string;
    specialization?: string;
    tags?: string[];
  };
}

export interface AIChatMessage {
  id: string;
  sessionId: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: Date;
  provider?: 'claude' | 'gemini';
  tokensUsed?: number;
}

class AIChatService {
  private static instance: AIChatService;
  private readonly KEY_PREFIX = 'ai_chat_sessions_v1';
  private readonly MESSAGES_PREFIX = 'ai_chat_messages_v1';
  private readonly MAX_SESSIONS = 50; // Limit to prevent storage bloat
  private claudeService: ClaudeAIService;
  private geminiService: GeminiFlashService;

  private constructor() {
    this.claudeService = ClaudeAIService.getInstance();
    this.geminiService = GeminiFlashService.getInstance();
  }

  public static getInstance(): AIChatService {
    if (!AIChatService.instance) {
      AIChatService.instance = new AIChatService();
    }
    return AIChatService.instance;
  }

  private sessionsKey(userId: string): string {
    return `${this.KEY_PREFIX}_${userId}`;
  }

  private messagesKey(sessionId: string): string {
    return `${this.MESSAGES_PREFIX}_${sessionId}`;
  }

  /**
   * Create a new AI chat session
   */
  public async createSession(
    userId: string,
    options: {
      name?: string;
      provider?: 'claude' | 'gemini' | 'auto';
      systemPrompt?: string;
      context?: string;
      specialization?: string;
    } = {}
  ): Promise<{ success: boolean; session?: AIChatSession; error?: string }> {
    try {
      const sessions = await this.getSessions(userId);
      
      // Clean up old sessions if we're at the limit
      if (sessions.length >= this.MAX_SESSIONS) {
        const sorted = sessions.sort((a, b) => 
          b.lastActivity.getTime() - a.lastActivity.getTime()
        );
        // Remove oldest sessions, keep most recent
        const toRemove = sorted.slice(this.MAX_SESSIONS - 1);
        for (const session of toRemove) {
          await this.deleteSession(userId, session.id);
        }
      }

      const sessionId = `ai_chat_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
      const chatId = `chat_${sessionId}`;
      
      // Generate name if not provided
      const name = options.name || this.generateSessionName(options.specialization);

      const session: AIChatSession = {
        id: sessionId,
        userId,
        chatId,
        name,
        provider: options.provider || 'auto',
        systemPrompt: options.systemPrompt,
        createdAt: new Date(),
        lastActivity: new Date(),
        messageCount: 0,
        metadata: {
          context: options.context,
          specialization: options.specialization,
          tags: options.specialization ? [options.specialization] : [],
        },
      };

      sessions.push(session);
      await AsyncStorage.setItem(
        this.sessionsKey(userId),
        JSON.stringify(sessions)
      );

      return { success: true, session };
    } catch (error) {
      console.error('Error creating AI chat session:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create session',
      };
    }
  }

  /**
   * Generate a session name based on context
   */
  private generateSessionName(specialization?: string): string {
    const now = new Date();
    const timeStr = now.toLocaleTimeString('en-US', { 
      hour: 'numeric', 
      minute: '2-digit',
      hour12: true 
    });

    if (specialization) {
      const specialNames: Record<string, string> = {
        'coding': 'Code Assistant',
        'tutor': 'AI Tutor',
        'creative': 'Creative Assistant',
        'research': 'Research Assistant',
        'writing': 'Writing Assistant',
        'math': 'Math Tutor',
      };
      return `${specialNames[specialization] || specialization} - ${timeStr}`;
    }

    return `AI Chat - ${timeStr}`;
  }

  /**
   * Get all AI chat sessions for a user
   */
  public async getSessions(userId: string): Promise<AIChatSession[]> {
    try {
      const raw = await AsyncStorage.getItem(this.sessionsKey(userId));
      if (!raw) return [];
      
      const sessions: AIChatSession[] = JSON.parse(raw);
      // Convert date strings back to Date objects
      return sessions.map(s => ({
        ...s,
        createdAt: new Date(s.createdAt),
        lastActivity: new Date(s.lastActivity),
      }));
    } catch {
      return [];
    }
  }

  /**
   * Get a specific session
   */
  public async getSession(userId: string, sessionId: string): Promise<AIChatSession | null> {
    const sessions = await this.getSessions(userId);
    return sessions.find(s => s.id === sessionId) || null;
  }

  /**
   * Get session by chat ID
   */
  public async getSessionByChatId(userId: string, chatId: string): Promise<AIChatSession | null> {
    const sessions = await this.getSessions(userId);
    return sessions.find(s => s.chatId === chatId) || null;
  }

  /**
   * Get messages for a session
   */
  public async getMessages(sessionId: string): Promise<AIChatMessage[]> {
    try {
      const raw = await AsyncStorage.getItem(this.messagesKey(sessionId));
      if (!raw) return [];
      
      const messages: AIChatMessage[] = JSON.parse(raw);
      return messages.map(m => ({
        ...m,
        timestamp: new Date(m.timestamp),
      }));
    } catch {
      return [];
    }
  }

  /**
   * Send a message to an AI chat
   */
  public async sendMessage(
    userId: string,
    sessionId: string,
    content: string
  ): Promise<{ success: boolean; response?: string; error?: string }> {
    try {
      const session = await this.getSession(userId, sessionId);
      if (!session) {
        return { success: false, error: 'Session not found' };
      }

      // Add user message
      const userMessage: AIChatMessage = {
        id: `msg_${Date.now()}_user`,
        sessionId,
        role: 'user',
        content,
        timestamp: new Date(),
      };

      await this.addMessage(sessionId, userMessage);

      // Get conversation history
      const messages = await this.getMessages(sessionId);
      const recentMessages = messages.slice(-10); // Last 10 messages for context

      // Determine provider
      const provider = session.provider === 'auto' 
        ? (this.geminiService.isAvailable() ? 'gemini' : 'claude')
        : session.provider;

      // Generate AI response
      let aiResponse: string;
      let tokensUsed = 0;

      if (provider === 'gemini' && this.geminiService.isAvailable()) {
        const geminiResult = await this.geminiService.generateResponse({
          message: this.buildPrompt(content, recentMessages, session),
          type: 'reference',
        });
        
        if (geminiResult.success) {
          aiResponse = geminiResult.content;
          tokensUsed = geminiResult.tokensUsed?.totalTokens || 0;
        } else {
          // Fallback to Claude
          const claudeResult = await this.claudeService.processQuery({
            message: content,
            userId,
            context: session.metadata?.context,
          });
          aiResponse = claudeResult?.content || 'Sorry, I encountered an error.';
          tokensUsed = claudeResult?.usage.totalTokens || 0;
        }
      } else {
        // Use Claude
        const claudeResult = await this.claudeService.processQuery({
          message: this.buildPrompt(content, recentMessages, session),
          userId,
          context: session.metadata?.context,
        });
        aiResponse = claudeResult?.content || 'Sorry, I encountered an error.';
        tokensUsed = claudeResult?.usage.totalTokens || 0;
      }

      // Add AI response
      const aiMessage: AIChatMessage = {
        id: `msg_${Date.now()}_ai`,
        sessionId,
        role: 'assistant',
        content: aiResponse,
        timestamp: new Date(),
        provider: provider as 'claude' | 'gemini',
        tokensUsed,
      };

      await this.addMessage(sessionId, aiMessage);

      // Update session
      session.lastActivity = new Date();
      session.messageCount += 2; // User + AI message
      await this.updateSession(userId, session);

      return { success: true, response: aiResponse };
    } catch (error) {
      console.error('Error sending message to AI chat:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to send message',
      };
    }
  }

  /**
   * Build prompt with context
   */
  private buildPrompt(
    currentMessage: string,
    recentMessages: AIChatMessage[],
    session: AIChatSession
  ): string {
    let prompt = '';

    // Add system prompt if available
    if (session.systemPrompt) {
      prompt += `System: ${session.systemPrompt}\n\n`;
    }

    // Add context if available
    if (session.metadata?.context) {
      prompt += `Context: ${session.metadata.context}\n\n`;
    }

    // Add recent conversation history
    if (recentMessages.length > 0) {
      prompt += 'Recent conversation:\n';
      for (const msg of recentMessages) {
        prompt += `${msg.role === 'user' ? 'User' : 'Assistant'}: ${msg.content}\n`;
      }
      prompt += '\n';
    }

    // Add current message
    prompt += `User: ${currentMessage}\nAssistant:`;

    return prompt;
  }

  /**
   * Add a message to a session
   */
  private async addMessage(sessionId: string, message: AIChatMessage): Promise<void> {
    const messages = await this.getMessages(sessionId);
    messages.push(message);
    
    // Keep only last 100 messages per session
    const trimmed = messages.slice(-100);
    
    await AsyncStorage.setItem(
      this.messagesKey(sessionId),
      JSON.stringify(trimmed)
    );
  }

  /**
   * Update a session
   */
  private async updateSession(userId: string, session: AIChatSession): Promise<void> {
    const sessions = await this.getSessions(userId);
    const index = sessions.findIndex(s => s.id === session.id);
    
    if (index !== -1) {
      sessions[index] = session;
      await AsyncStorage.setItem(
        this.sessionsKey(userId),
        JSON.stringify(sessions)
      );
    }
  }

  /**
   * Delete a session
   */
  public async deleteSession(userId: string, sessionId: string): Promise<void> {
    try {
      const sessions = await this.getSessions(userId);
      const filtered = sessions.filter(s => s.id !== sessionId);
      await AsyncStorage.setItem(
        this.sessionsKey(userId),
        JSON.stringify(filtered)
      );
      
      // Also delete messages
      await AsyncStorage.removeItem(this.messagesKey(sessionId));
    } catch (error) {
      console.error('Error deleting AI chat session:', error);
    }
  }

  /**
   * Rename a session
   */
  public async renameSession(
    userId: string,
    sessionId: string,
    newName: string
  ): Promise<boolean> {
    try {
      const session = await this.getSession(userId, sessionId);
      if (!session) return false;

      session.name = newName;
      await this.updateSession(userId, session);
      return true;
    } catch {
      return false;
    }
  }

  /**
   * Convert AI chat session to ChatGroup
   */
  public async toChatGroup(session: AIChatSession): Promise<ChatGroup> {
    const messages = await this.getMessages(session.id);
    const lastMessage = messages[messages.length - 1];

    return {
      id: session.chatId,
      name: session.name,
      description: `AI Chat (${session.provider})`,
      memberCount: 1,
      image: undefined,
      lastMessage: lastMessage ? {
        text: lastMessage.content.substring(0, 100),
        sender: lastMessage.role === 'user' ? 'You' : 'AI',
        timestamp: lastMessage.timestamp,
      } : undefined,
      isAnnouncement: false,
      isPrivate: true,
      coreCoIds: [],
      createdBy: session.userId,
      createdAt: session.createdAt,
    };
  }
}

export default AIChatService.getInstance();

