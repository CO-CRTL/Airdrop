import AsyncStorage from '@react-native-async-storage/async-storage';
import { AITutorSession, AITutorMessage } from '../types/educationSystem';
import EducationSystemService from './EducationSystemService';

class AITutorService {
  private static instance: AITutorService;
  private readonly AI_SESSIONS_KEY = 'ai_tutor_sessions';
  private readonly AI_MESSAGES_KEY = 'ai_tutor_messages';

  public static getInstance(): AITutorService {
    if (!AITutorService.instance) {
      AITutorService.instance = new AITutorService();
    }
    return AITutorService.instance;
  }

  /**
   * Create a new AI tutor session
   */
  public async createSession(
    userId: string,
    type: AITutorSession['type'],
    courseId?: string,
    lessonId?: string
  ): Promise<{ success: boolean; sessionId?: string; error?: string }> {
    try {
      const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const session: AITutorSession = {
        id: sessionId,
        userId,
        courseId,
        lessonId,
        type,
        messages: [],
        isActive: true,
        startedAt: new Date(),
        lastMessageAt: new Date(),
      };

      // Save session
      const existingSessions = await this.getSessions(userId);
      const updatedSessions = [...existingSessions, session];
      await AsyncStorage.setItem(
        `${this.AI_SESSIONS_KEY}_${userId}`,
        JSON.stringify(updatedSessions)
      );

      // Add welcome message
      const welcomeMessage = await this.generateWelcomeMessage(type, courseId, lessonId);
      await this.addMessage(sessionId, 'assistant', welcomeMessage);

      return { success: true, sessionId };
    } catch (error) {
      console.error('Error creating AI tutor session:', error);
      return { success: false, error: 'Failed to create AI tutor session' };
    }
  }

  /**
   * Get AI tutor sessions for a user
   */
  public async getSessions(userId: string): Promise<AITutorSession[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.AI_SESSIONS_KEY}_${userId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting AI tutor sessions:', error);
      return [];
    }
  }

  /**
   * Get active session for a user
   */
  public async getActiveSession(userId: string): Promise<AITutorSession | null> {
    try {
      const sessions = await this.getSessions(userId);
      return sessions.find(session => session.isActive) || null;
    } catch (error) {
      console.error('Error getting active AI tutor session:', error);
      return null;
    }
  }

  /**
   * Add a message to a session
   */
  public async addMessage(
    sessionId: string,
    role: 'user' | 'assistant',
    content: string,
    metadata?: AITutorMessage['metadata']
  ): Promise<{ success: boolean; messageId?: string; error?: string }> {
    try {
      const messageId = `msg_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      const message: AITutorMessage = {
        id: messageId,
        sessionId,
        role,
        content,
        timestamp: new Date(),
        metadata,
      };

      // Save message
      const existingMessages = await this.getMessages(sessionId);
      const updatedMessages = [...existingMessages, message];
      await AsyncStorage.setItem(
        `${this.AI_MESSAGES_KEY}_${sessionId}`,
        JSON.stringify(updatedMessages)
      );

      // Update session
      const sessions = await this.getSessions(message.userId || '');
      const updatedSessions = sessions.map(session => {
        if (session.id === sessionId) {
          session.messages.push(message);
          session.lastMessageAt = new Date();
        }
        return session;
      });
      await AsyncStorage.setItem(
        `${this.AI_SESSIONS_KEY}_${message.userId || ''}`,
        JSON.stringify(updatedSessions)
      );

      return { success: true, messageId };
    } catch (error) {
      console.error('Error adding AI tutor message:', error);
      return { success: false, error: 'Failed to add message' };
    }
  }

  /**
   * Get messages for a session
   */
  public async getMessages(sessionId: string): Promise<AITutorMessage[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.AI_MESSAGES_KEY}_${sessionId}`);
      if (!data) return [];
      return JSON.parse(data);
    } catch (error) {
      console.error('Error getting AI tutor messages:', error);
      return [];
    }
  }

  /**
   * Send a message to the AI tutor
   */
  public async sendMessage(
    sessionId: string,
    content: string,
    userId: string
  ): Promise<{ success: boolean; response?: string; error?: string }> {
    try {
      // Add user message
      await this.addMessage(sessionId, 'user', content);

      // Get session context
      const sessions = await this.getSessions(userId);
      const session = sessions.find(s => s.id === sessionId);
      
      if (!session) {
        return { success: false, error: 'Session not found' };
      }

      // Generate AI response
      const response = await this.generateAIResponse(content, session);
      
      // Add AI response
      await this.addMessage(sessionId, 'assistant', response);

      return { success: true, response };
    } catch (error) {
      console.error('Error sending message to AI tutor:', error);
      return { success: false, error: 'Failed to send message' };
    }
  }

  /**
   * Generate AI response (simulated)
   */
  private async generateAIResponse(userMessage: string, session: AITutorSession): Promise<string> {
    // In production, this would use actual AI/LLM integration
    // For now, providing contextual responses based on session type
    
    const lowerMessage = userMessage.toLowerCase();
    
    if (session.type === 'course_specific' && session.courseId) {
      const educationService = EducationSystemService.getInstance();
      const course = await educationService.getCourse(session.courseId);
      
      if (course) {
        if (lowerMessage.includes('help') || lowerMessage.includes('explain')) {
          return `I'd be happy to help you with ${course.title}! Based on your question, here's what I can explain about the course content...`;
        }
        
        if (lowerMessage.includes('question') || lowerMessage.includes('problem')) {
          return `Let me help you solve this problem step by step. First, let's break down what you're asking about in ${course.title}...`;
        }
      }
    }
    
    if (session.type === 'homework_help') {
      if (lowerMessage.includes('math') || lowerMessage.includes('calculate')) {
        return `I can help you with math problems! Let's work through this step by step. What specific math concept are you working on?`;
      }
      
      if (lowerMessage.includes('essay') || lowerMessage.includes('writing')) {
        return `I'd be happy to help you with your writing! Let's start by organizing your ideas and creating a strong structure for your essay.`;
      }
    }
    
    // General responses
    if (lowerMessage.includes('hello') || lowerMessage.includes('hi')) {
      return `Hello! I'm your AI tutor. I'm here to help you learn and understand various subjects. What would you like to work on today?`;
    }
    
    if (lowerMessage.includes('thank')) {
      return `You're welcome! I'm always here to help you learn. Is there anything else you'd like to explore or understand better?`;
    }
    
    // Default response
    return `That's an interesting question! Let me help you understand this better. Could you provide a bit more context about what specific aspect you'd like to explore?`;
  }

  /**
   * Generate welcome message
   */
  private async generateWelcomeMessage(
    type: AITutorSession['type'],
    courseId?: string,
    lessonId?: string
  ): Promise<string> {
    const educationService = EducationSystemService.getInstance();
    
    if (type === 'course_specific' && courseId) {
      const course = await educationService.getCourse(courseId);
      if (course) {
        return `Hello! I'm your AI tutor for ${course.title}. I'm here to help you understand the course material, answer questions, and guide you through your learning journey. What would you like to explore first?`;
      }
    }
    
    if (type === 'homework_help') {
      return `Hi there! I'm your AI homework assistant. I can help you with various subjects including math, science, writing, and more. What homework or assignment are you working on today?`;
    }
    
    return `Hello! I'm your AI tutor. I'm here to help you learn and understand various subjects. Whether you need help with homework, want to explore new topics, or have questions about your courses, I'm here to assist you. What would you like to work on?`;
  }

  /**
   * End a session
   */
  public async endSession(sessionId: string, userId: string): Promise<{ success: boolean; error?: string }> {
    try {
      const sessions = await this.getSessions(userId);
      const updatedSessions = sessions.map(session => {
        if (session.id === sessionId) {
          session.isActive = false;
        }
        return session;
      });
      
      await AsyncStorage.setItem(
        `${this.AI_SESSIONS_KEY}_${userId}`,
        JSON.stringify(updatedSessions)
      );

      return { success: true };
    } catch (error) {
      console.error('Error ending AI tutor session:', error);
      return { success: false, error: 'Failed to end session' };
    }
  }

  /**
   * Get session history for a user
   */
  public async getSessionHistory(userId: string, limit: number = 10): Promise<AITutorSession[]> {
    try {
      const sessions = await this.getSessions(userId);
      return sessions
        .sort((a, b) => b.startedAt.getTime() - a.startedAt.getTime())
        .slice(0, limit);
    } catch (error) {
      console.error('Error getting AI tutor session history:', error);
      return [];
    }
  }

  /**
   * Calculate teacher profit share
   */
  public async calculateTeacherProfitShare(
    teacherId: string,
    courseId: string,
    studentCompletions: number
  ): Promise<{ profitShare: number; totalEarnings: number }> {
    try {
      // In production, this would calculate actual profit sharing
      // For now, using a simple formula
      const baseProfitPerCompletion = 0.1; // $0.10 per completion
      const teacherSharePercentage = 0.3; // 30% of AI tutor profit
      
      const totalProfit = studentCompletions * baseProfitPerCompletion;
      const teacherProfit = totalProfit * teacherSharePercentage;
      
      return {
        profitShare: teacherProfit,
        totalEarnings: teacherProfit,
      };
    } catch (error) {
      console.error('Error calculating teacher profit share:', error);
      return { profitShare: 0, totalEarnings: 0 };
    }
  }

  /**
   * Get AI tutor usage statistics
   */
  public async getUsageStatistics(userId: string): Promise<{
    totalSessions: number;
    totalMessages: number;
    averageSessionDuration: number;
    mostUsedType: string;
    coursesHelped: string[];
  }> {
    try {
      const sessions = await this.getSessions(userId);
      const totalSessions = sessions.length;
      
      let totalMessages = 0;
      let totalDuration = 0;
      const typeCounts: { [key: string]: number } = {};
      const courseIds = new Set<string>();
      
      for (const session of sessions) {
        const messages = await this.getMessages(session.id);
        totalMessages += messages.length;
        
        if (session.completedAt) {
          totalDuration += session.completedAt.getTime() - session.startedAt.getTime();
        }
        
        typeCounts[session.type] = (typeCounts[session.type] || 0) + 1;
        
        if (session.courseId) {
          courseIds.add(session.courseId);
        }
      }
      
      const averageSessionDuration = totalSessions > 0 ? totalDuration / totalSessions : 0;
      const mostUsedType = Object.keys(typeCounts).reduce((a, b) => 
        typeCounts[a] > typeCounts[b] ? a : b, 'general'
      );
      
      return {
        totalSessions,
        totalMessages,
        averageSessionDuration,
        mostUsedType,
        coursesHelped: Array.from(courseIds),
      };
    } catch (error) {
      console.error('Error getting AI tutor usage statistics:', error);
      return {
        totalSessions: 0,
        totalMessages: 0,
        averageSessionDuration: 0,
        mostUsedType: 'general',
        coursesHelped: [],
      };
    }
  }
}

export default AITutorService;
