import AsyncStorage from '@react-native-async-storage/async-storage';

export interface ChatPoll {
  id: string;
  chatId: string;
  createdBy: string;
  question: string;
  options: string[];
  votes: Map<string, string>; // userId -> option index
  createdAt: Date;
  expiresAt: Date;
  requiresNFT?: boolean;
  requiresCoins?: number;
  isDiscordFree?: boolean;
}

class ChatPollService {
  private static instance: ChatPollService;
  private polls: Map<string, ChatPoll> = new Map();
  private readonly POLLS_KEY = 'chat_polls';

  private constructor() {
    this.loadPolls();
  }

  public static getInstance(): ChatPollService {
    if (!ChatPollService.instance) {
      ChatPollService.instance = new ChatPollService();
    }
    return ChatPollService.instance;
  }

  async createPoll(params: {
    chatId: string;
    createdBy: string;
    question: string;
    options: string[];
    duration?: number; // hours
    requiresNFT?: boolean;
    requiresCoins?: number;
    isDiscordFree?: boolean;
  }): Promise<ChatPoll> {
    const poll: ChatPoll = {
      id: `poll_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      chatId: params.chatId,
      createdBy: params.createdBy,
      question: params.question,
      options: params.options,
      votes: new Map(),
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + (params.duration || 24) * 60 * 60 * 1000),
      requiresNFT: params.requiresNFT,
      requiresCoins: params.requiresCoins,
      isDiscordFree: params.isDiscordFree,
    };

    this.polls.set(poll.id, poll);
    await this.savePolls();
    return poll;
  }

  async voteOnPoll(pollId: string, userId: string, optionIndex: number): Promise<{ success: boolean; error?: string }> {
    const poll = this.polls.get(pollId);
    if (!poll) {
      return { success: false, error: 'Poll not found' };
    }

    if (new Date() > poll.expiresAt) {
      return { success: false, error: 'Poll has expired' };
    }

    // Check if already voted
    if (poll.votes.has(userId)) {
      return { success: false, error: 'You have already voted on this poll' };
    }

    // Check requirements
    if (poll.requiresNFT && !poll.isDiscordFree) {
      // Check NFT ownership
      // Implementation depends on your NFT service
      // For now, we'll skip the check
    }

    if (poll.requiresCoins && poll.requiresCoins > 0 && !poll.isDiscordFree) {
      // Check coin balance
      // Implementation depends on your wallet service
      // For now, we'll skip the check
    }

    poll.votes.set(userId, optionIndex.toString());
    await this.savePolls();
    return { success: true };
  }

  async getPollResults(pollId: string): Promise<{ option: string; votes: number }[]> {
    const poll = this.polls.get(pollId);
    if (!poll) return [];

    const results = poll.options.map((option, index) => ({
      option,
      votes: Array.from(poll.votes.values()).filter(v => v === index.toString()).length,
    }));

    return results;
  }

  async getChatPolls(chatId: string): Promise<ChatPoll[]> {
    return Array.from(this.polls.values())
      .filter(p => p.chatId === chatId && new Date() < p.expiresAt)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  }

  async getPoll(pollId: string): Promise<ChatPoll | null> {
    return this.polls.get(pollId) || null;
  }

  private async loadPolls(): Promise<void> {
    try {
      const stored = await AsyncStorage.getItem(this.POLLS_KEY);
      if (stored) {
        const pollsArray: any[] = JSON.parse(stored);
        pollsArray.forEach(poll => {
          const votesMap = new Map<string, string>();
          Object.entries(poll.votes || {}).forEach(([key, value]) => {
            votesMap.set(key, value as string);
          });
          this.polls.set(poll.id, {
            ...poll,
            votes: votesMap,
            createdAt: new Date(poll.createdAt),
            expiresAt: new Date(poll.expiresAt),
          });
        });
      }
    } catch (error) {
      console.error('Error loading polls:', error);
    }
  }

  private async savePolls(): Promise<void> {
    try {
      const pollsArray = Array.from(this.polls.values()).map(poll => ({
        ...poll,
        votes: Object.fromEntries(poll.votes),
      }));
      await AsyncStorage.setItem(this.POLLS_KEY, JSON.stringify(pollsArray));
    } catch (error) {
      console.error('Error saving polls:', error);
    }
  }
}

export default ChatPollService;










