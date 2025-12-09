export type UserRole = 'core-co' | 'user';

export interface User {
  id: string;
  username: string;
  avatar?: string;
  role: UserRole;
  isOnline: boolean;
  lastActive?: Date;
}

export interface Message {
  id: string;
  text: string;
  timestamp: Date;
  sender: User;
  reactions?: Array<{
    emoji: string;
    count: number;
    userReacted: boolean;
  }>;
  isDelivered?: boolean;
  isRead?: boolean;
  isFailed?: boolean;
  isRetrying?: boolean;
  replyTo?: {
    id: string;
    username: string;
    message: string;
  };
  messageType?: 'text' | 'image' | 'voice' | 'file' | 'game' | 'terminal' | 'ai_prompt' | 'chart' | 'chat_title';
  attachmentUrl?: string;
  gameInvite?: {
    gameId: string;
    gameName: string;
    inviteCode: string;
    deepLink: string;
    maxPlayers?: number;
    isPublic: boolean;
    playersJoined?: number;
  };
  terminalCommand?: {
    command: string;
    output?: string;
  };
  aiPrompt?: {
    prompt: string;
    response?: string;
  };
  chartShare?: {
    kind: 'coin' | 'prediction' | 'poll';
    id: string;
    title: string;
    timeframe?: '24h' | '7d' | '30d' | '1M' | 'ALL';
    imageUrl?: string; // Static chart snapshot if available
    deepLink?: string; // Deep link to view the chart (e.g., cohw://coin/BTC or https://...)
  };
  chatTitle?: {
    chatId: string;
    chatName: string;
    sharedBy: string;
    timestamp: Date;
  };
}

export interface ChatGroup {
  id: string;
  name: string;
  description: string;
  memberCount: number;
  image?: string;
  lastMessage?: {
    text: string;
    sender: string;
    timestamp: Date;
  };
  isAnnouncement: boolean;
  isPrivate?: boolean;
  coreCoIds: string[]; // Array of core-co user IDs, first one is the creator (top core-co)
  members?: GroupMember[];
  settings?: {
    allowMemberInvites: boolean;
    requireApprovalToJoin: boolean;
    mutedUntil?: Date;
  };
  createdBy: string; // User ID of the creator (always the first core-co)
  createdAt: Date;
}

export interface GroupMember {
  id: string;
  username: string;
  avatar?: string;
  role: 'admin' | 'moderator' | 'member';
  joinedAt: Date;
  isOnline: boolean;
}

export type ChatType = 'direct' | 'announcements' | 'ai_chat';

export interface ChatPermissions {
  canPost: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canManageMembers: boolean;
  canAssignCoreCo: boolean;
}
