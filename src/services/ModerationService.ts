import { User, Message, ChatGroup } from '../types/chat';

export interface BlockedUser {
  userId: string;
  username: string;
  blockedAt: Date;
  reason?: string;
}

export interface MutedUser {
  userId: string;
  username: string;
  mutedUntil: Date;
  reason?: string;
  mutedBy: string;
}

export interface ModerationAction {
  id: string;
  type: 'block' | 'unblock' | 'mute' | 'unmute' | 'remove_message' | 'ban' | 'unban';
  targetUserId: string;
  moderatorId: string;
  reason?: string;
  timestamp: Date;
  chatId?: string;
  messageId?: string;
}

export class ModerationService {
  private static instance: ModerationService;
  private blockedUsers: Map<string, BlockedUser> = new Map();
  private mutedUsers: Map<string, MutedUser> = new Map();
  private moderationActions: ModerationAction[] = [];
  private bannedWords: Set<string> = new Set([
    'spam', 'scam', 'hate', 'abuse', 'harassment', 'threat', 'violence'
  ]);

  private constructor() {}

  public static getInstance(): ModerationService {
    if (!ModerationService.instance) {
      ModerationService.instance = new ModerationService();
    }
    return ModerationService.instance;
  }

  public blockUser(userId: string, username: string, reason?: string): void {
    const blockedUser: BlockedUser = {
      userId,
      username,
      blockedAt: new Date(),
      reason,
    };

    this.blockedUsers.set(userId, blockedUser);
    this.addModerationAction({
      id: Date.now().toString(),
      type: 'block',
      targetUserId: userId,
      moderatorId: 'current-user', // In real app, get from auth context
      reason,
      timestamp: new Date(),
    });

    console.log(`User ${username} has been blocked`);
  }

  public unblockUser(userId: string): void {
    this.blockedUsers.delete(userId);
    this.addModerationAction({
      id: Date.now().toString(),
      type: 'unblock',
      targetUserId: userId,
      moderatorId: 'current-user',
      timestamp: new Date(),
    });

    console.log(`User ${userId} has been unblocked`);
  }

  public muteUser(userId: string, username: string, durationMinutes: number, reason?: string): void {
    const mutedUntil = new Date();
    mutedUntil.setMinutes(mutedUntil.getMinutes() + durationMinutes);

    const mutedUser: MutedUser = {
      userId,
      username,
      mutedUntil,
      reason,
      mutedBy: 'current-user', // In real app, get from auth context
    };

    this.mutedUsers.set(userId, mutedUser);
    this.addModerationAction({
      id: Date.now().toString(),
      type: 'mute',
      targetUserId: userId,
      moderatorId: 'current-user',
      reason,
      timestamp: new Date(),
    });

    console.log(`User ${username} has been muted for ${durationMinutes} minutes`);
  }

  public unmuteUser(userId: string): void {
    this.mutedUsers.delete(userId);
    this.addModerationAction({
      id: Date.now().toString(),
      type: 'unmute',
      targetUserId: userId,
      moderatorId: 'current-user',
      timestamp: new Date(),
    });

    console.log(`User ${userId} has been unmuted`);
  }

  public banUser(userId: string, username: string, reason?: string): void {
    // Ban is similar to block but more permanent
    this.blockUser(userId, username, reason);
    this.addModerationAction({
      id: Date.now().toString(),
      type: 'ban',
      targetUserId: userId,
      moderatorId: 'current-user',
      reason,
      timestamp: new Date(),
    });

    console.log(`User ${username} has been banned`);
  }

  public unbanUser(userId: string): void {
    this.unblockUser(userId);
    this.addModerationAction({
      id: Date.now().toString(),
      type: 'unban',
      targetUserId: userId,
      moderatorId: 'current-user',
      timestamp: new Date(),
    });

    console.log(`User ${userId} has been unbanned`);
  }

  public removeMessage(messageId: string, chatId: string, reason?: string): void {
    this.addModerationAction({
      id: Date.now().toString(),
      type: 'remove_message',
      targetUserId: 'unknown', // Message doesn't have a specific user target
      moderatorId: 'current-user',
      reason,
      timestamp: new Date(),
      chatId,
      messageId,
    });

    console.log(`Message ${messageId} has been removed from chat ${chatId}`);
  }

  public isUserBlocked(userId: string): boolean {
    return this.blockedUsers.has(userId);
  }

  public isUserMuted(userId: string): boolean {
    const mutedUser = this.mutedUsers.get(userId);
    if (!mutedUser) return false;

    // Check if mute has expired
    if (mutedUser.mutedUntil < new Date()) {
      this.mutedUsers.delete(userId);
      return false;
    }

    return true;
  }

  public isUserBanned(userId: string): boolean {
    return this.isUserBlocked(userId);
  }

  public canUserSendMessage(userId: string): boolean {
    return !this.isUserBlocked(userId) && !this.isUserMuted(userId);
  }

  public canUserJoinChat(userId: string): boolean {
    return !this.isUserBanned(userId);
  }

  public getBlockedUsers(): BlockedUser[] {
    return Array.from(this.blockedUsers.values());
  }

  public getMutedUsers(): MutedUser[] {
    // Filter out expired mutes
    const activeMutes: MutedUser[] = [];
    for (const [userId, mutedUser] of this.mutedUsers.entries()) {
      if (mutedUser.mutedUntil >= new Date()) {
        activeMutes.push(mutedUser);
      } else {
        this.mutedUsers.delete(userId);
      }
    }
    return activeMutes;
  }

  public getModerationActions(limit?: number): ModerationAction[] {
    const actions = this.moderationActions.sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime());
    return limit ? actions.slice(0, limit) : actions;
  }

  public getModerationActionsForUser(userId: string): ModerationAction[] {
    return this.moderationActions.filter(action => action.targetUserId === userId);
  }

  public addBannedWord(word: string): void {
    this.bannedWords.add(word.toLowerCase());
  }

  public removeBannedWord(word: string): void {
    this.bannedWords.delete(word.toLowerCase());
  }

  public getBannedWords(): string[] {
    return Array.from(this.bannedWords);
  }

  public checkMessageContent(message: Message): {
    isClean: boolean;
    violations: string[];
    suggestedAction: 'none' | 'warn' | 'remove' | 'block';
  } {
    const violations: string[] = [];
    const messageText = message.text.toLowerCase();

    // Check for banned words
    for (const bannedWord of this.bannedWords) {
      if (messageText.includes(bannedWord)) {
        violations.push(`Contains banned word: ${bannedWord}`);
      }
    }

    // Check for spam patterns
    if (this.isSpam(message)) {
      violations.push('Message appears to be spam');
    }

    // Check for excessive caps
    const capsRatio = (message.text.match(/[A-Z]/g) || []).length / message.text.length;
    if (capsRatio > 0.7 && message.text.length > 10) {
      violations.push('Excessive use of capital letters');
    }

    // Check for repeated characters
    if (this.hasRepeatedCharacters(message.text)) {
      violations.push('Excessive repeated characters');
    }

    // Determine suggested action based on violations
    let suggestedAction: 'none' | 'warn' | 'remove' | 'block' = 'none';
    
    if (violations.length > 0) {
      if (violations.some(v => v.includes('banned word'))) {
        suggestedAction = 'remove';
      } else if (violations.some(v => v.includes('spam'))) {
        suggestedAction = 'block';
      } else {
        suggestedAction = 'warn';
      }
    }

    return {
      isClean: violations.length === 0,
      violations,
      suggestedAction,
    };
  }

  public autoModerateMessage(message: Message): boolean {
    const contentCheck = this.checkMessageContent(message);
    
    if (contentCheck.suggestedAction === 'remove') {
      this.removeMessage(message.id, 'unknown', 'Automated removal due to content policy violation');
      return true;
    }
    
    if (contentCheck.suggestedAction === 'block') {
      this.blockUser(message.sender.id, message.sender.username, 'Automated block due to spam');
      return true;
    }
    
    return false;
  }

  private isSpam(message: Message): boolean {
    const text = message.text;
    
    // Check for repeated phrases
    const words = text.split(' ');
    const wordCounts = new Map<string, number>();
    
    for (const word of words) {
      const normalizedWord = word.toLowerCase().replace(/[^\w]/g, '');
      if (normalizedWord.length > 3) {
        wordCounts.set(normalizedWord, (wordCounts.get(normalizedWord) || 0) + 1);
      }
    }
    
    // If any word appears more than 3 times in a short message, it's likely spam
    for (const count of wordCounts.values()) {
      if (count > 3 && text.length < 100) {
        return true;
      }
    }
    
    // Check for excessive links
    const linkCount = (text.match(/https?:\/\/[^\s]+/g) || []).length;
    if (linkCount > 2) {
      return true;
    }
    
    return false;
  }

  private hasRepeatedCharacters(text: string): boolean {
    // Check for 4 or more consecutive identical characters
    const repeatedCharRegex = /(.)\1{3,}/;
    return repeatedCharRegex.test(text);
  }

  private addModerationAction(action: ModerationAction): void {
    this.moderationActions.push(action);
    
    // Keep only last 1000 actions to prevent memory issues
    if (this.moderationActions.length > 1000) {
      this.moderationActions = this.moderationActions.slice(-1000);
    }
  }

  public clearAllData(): void {
    this.blockedUsers.clear();
    this.mutedUsers.clear();
    this.moderationActions = [];
    this.bannedWords.clear();
  }
}

export default ModerationService;
