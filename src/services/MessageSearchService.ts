import { Message, ChatGroup } from '../types/chat';

export interface SearchResult {
  message: Message;
  chat: ChatGroup;
  relevanceScore: number;
  matchedText: string;
  contextBefore: string;
  contextAfter: string;
}

export interface SearchFilters {
  chatIds?: string[];
  senderIds?: string[];
  messageTypes?: ('text' | 'image' | 'voice' | 'file')[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  hasAttachments?: boolean;
  hasReactions?: boolean;
}

export class MessageSearchService {
  private static instance: MessageSearchService;
  private searchIndex: Map<string, Message[]> = new Map();
  private chatIndex: Map<string, ChatGroup> = new Map();

  private constructor() {}

  public static getInstance(): MessageSearchService {
    if (!MessageSearchService.instance) {
      MessageSearchService.instance = new MessageSearchService();
    }
    return MessageSearchService.instance;
  }

  public indexMessages(chatId: string, messages: Message[]): void {
    this.searchIndex.set(chatId, messages);
  }

  public indexChat(chat: ChatGroup): void {
    this.chatIndex.set(chat.id, chat);
  }

  public searchMessages(
    query: string,
    filters?: SearchFilters
  ): SearchResult[] {
    if (!query.trim()) {
      return [];
    }

    const searchTerm = query.toLowerCase().trim();
    const results: SearchResult[] = [];

    // Search through all indexed messages
    for (const [chatId, messages] of this.searchIndex.entries()) {
      // Apply chat filter
      if (filters?.chatIds && !filters.chatIds.includes(chatId)) {
        continue;
      }

      const chat = this.chatIndex.get(chatId);
      if (!chat) continue;

      for (const message of messages) {
        // Apply sender filter
        if (filters?.senderIds && !filters.senderIds.includes(message.sender.id)) {
          continue;
        }

        // Apply message type filter
        if (filters?.messageTypes && !filters.messageTypes.includes(message.messageType || 'text')) {
          continue;
        }

        // Apply date range filter
        if (filters?.dateRange) {
          const messageDate = message.timestamp;
          if (messageDate < filters.dateRange.start || messageDate > filters.dateRange.end) {
            continue;
          }
        }

        // Apply attachment filter
        if (filters?.hasAttachments !== undefined) {
          const hasAttachment = !!(message.attachmentUrl || message.messageType !== 'text');
          if (hasAttachment !== filters.hasAttachments) {
            continue;
          }
        }

        // Apply reactions filter
        if (filters?.hasReactions !== undefined) {
          const hasReactions = !!(message.reactions && message.reactions.length > 0);
          if (hasReactions !== filters.hasReactions) {
            continue;
          }
        }

        // Search in message text
        const messageText = message.text.toLowerCase();
        if (messageText.includes(searchTerm)) {
          const relevanceScore = this.calculateRelevanceScore(messageText, searchTerm);
          const matchedText = this.extractMatchedText(message.text, searchTerm);
          const context = this.extractContext(messages, message, searchTerm);

          results.push({
            message,
            chat,
            relevanceScore,
            matchedText,
            contextBefore: context.before,
            contextAfter: context.after,
          });
        }
      }
    }

    // Sort by relevance score (highest first)
    return results.sort((a, b) => b.relevanceScore - a.relevanceScore);
  }

  public searchInChat(chatId: string, query: string): SearchResult[] {
    return this.searchMessages(query, { chatIds: [chatId] });
  }

  public searchBySender(senderId: string, query: string): SearchResult[] {
    return this.searchMessages(query, { senderIds: [senderId] });
  }

  public searchByDateRange(
    startDate: Date,
    endDate: Date,
    query: string
  ): SearchResult[] {
    return this.searchMessages(query, {
      dateRange: { start: startDate, end: endDate },
    });
  }

  public searchWithAttachments(query: string): SearchResult[] {
    return this.searchMessages(query, { hasAttachments: true });
  }

  public searchWithReactions(query: string): SearchResult[] {
    return this.searchMessages(query, { hasReactions: true });
  }

  public getRecentMessages(limit: number = 50): SearchResult[] {
    const allResults: SearchResult[] = [];

    for (const [chatId, messages] of this.searchIndex.entries()) {
      const chat = this.chatIndex.get(chatId);
      if (!chat) continue;

      for (const message of messages) {
        allResults.push({
          message,
          chat,
          relevanceScore: 1, // All recent messages have same relevance
          matchedText: message.text,
          contextBefore: '',
          contextAfter: '',
        });
      }
    }

    // Sort by timestamp (newest first) and limit results
    return allResults
      .sort((a, b) => b.message.timestamp.getTime() - a.message.timestamp.getTime())
      .slice(0, limit);
  }

  public getPopularMessages(limit: number = 20): SearchResult[] {
    const allResults: SearchResult[] = [];

    for (const [chatId, messages] of this.searchIndex.entries()) {
      const chat = this.chatIndex.get(chatId);
      if (!chat) continue;

      for (const message of messages) {
        if (message.reactions && message.reactions.length > 0) {
          const totalReactions = message.reactions.reduce((sum, reaction) => sum + reaction.count, 0);
          
          allResults.push({
            message,
            chat,
            relevanceScore: totalReactions,
            matchedText: message.text,
            contextBefore: '',
            contextAfter: '',
          });
        }
      }
    }

    // Sort by reaction count (most popular first) and limit results
    return allResults
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, limit);
  }

  public clearIndex(): void {
    this.searchIndex.clear();
    this.chatIndex.clear();
  }

  public removeChatFromIndex(chatId: string): void {
    this.searchIndex.delete(chatId);
    this.chatIndex.delete(chatId);
  }

  public updateMessage(chatId: string, messageId: string, updatedMessage: Message): void {
    const messages = this.searchIndex.get(chatId);
    if (messages) {
      const index = messages.findIndex(msg => msg.id === messageId);
      if (index !== -1) {
        messages[index] = updatedMessage;
      }
    }
  }

  public removeMessage(chatId: string, messageId: string): void {
    const messages = this.searchIndex.get(chatId);
    if (messages) {
      const filteredMessages = messages.filter(msg => msg.id !== messageId);
      this.searchIndex.set(chatId, filteredMessages);
    }
  }

  private calculateRelevanceScore(messageText: string, searchTerm: string): number {
    let score = 0;
    
    // Exact match gets highest score
    if (messageText === searchTerm) {
      score += 100;
    }
    
    // Starts with search term
    if (messageText.startsWith(searchTerm)) {
      score += 50;
    }
    
    // Contains search term
    if (messageText.includes(searchTerm)) {
      score += 25;
    }
    
    // Word boundary matches
    const wordBoundaryRegex = new RegExp(`\\b${searchTerm}\\b`, 'gi');
    const wordMatches = messageText.match(wordBoundaryRegex);
    if (wordMatches) {
      score += wordMatches.length * 10;
    }
    
    // Length penalty (shorter messages get slightly higher score)
    const lengthPenalty = Math.min(messageText.length / 1000, 0.1);
    score -= lengthPenalty;
    
    return Math.max(score, 0);
  }

  private extractMatchedText(messageText: string, searchTerm: string): string {
    const index = messageText.toLowerCase().indexOf(searchTerm.toLowerCase());
    if (index === -1) return messageText;
    
    const start = Math.max(0, index - 20);
    const end = Math.min(messageText.length, index + searchTerm.length + 20);
    
    let extracted = messageText.substring(start, end);
    
    if (start > 0) {
      extracted = '...' + extracted;
    }
    if (end < messageText.length) {
      extracted = extracted + '...';
    }
    
    return extracted;
  }

  private extractContext(messages: Message[], targetMessage: Message, searchTerm: string): {
    before: string;
    after: string;
  } {
    const targetIndex = messages.findIndex(msg => msg.id === targetMessage.id);
    if (targetIndex === -1) {
      return { before: '', after: '' };
    }
    
    const beforeMessages = messages.slice(Math.max(0, targetIndex - 2), targetIndex);
    const afterMessages = messages.slice(targetIndex + 1, targetIndex + 3);
    
    const before = beforeMessages
      .map(msg => msg.text)
      .join(' ')
      .substring(0, 100);
    
    const after = afterMessages
      .map(msg => msg.text)
      .join(' ')
      .substring(0, 100);
    
    return { before, after };
  }
}

export default MessageSearchService;
