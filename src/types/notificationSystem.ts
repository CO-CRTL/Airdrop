export interface Notification {
  id: string;
  userId: string;
  type: 'quest_completion' | 'achievement_unlock' | 'course_completion' | 'ai_token_earned' | 'staking_reward' | 'bridge_completion' | 'class_invitation' | 'daily_reset' | 'education_rank_up' | 'general';
  title: string;
  message: string;
  data?: any;
  isRead: boolean;
  createdAt: Date;
}

export interface NotificationSettings {
  userId: string;
  questNotifications: boolean;
  achievementNotifications: boolean;
  courseNotifications: boolean;
  aiTokenNotifications: boolean;
  stakingNotifications: boolean;
  bridgeNotifications: boolean;
  classNotifications: boolean;
  dailyResetNotifications: boolean;
  educationRankNotifications: boolean;
  generalNotifications: boolean;
  pushNotifications: boolean;
  emailNotifications: boolean;
  lastUpdated: Date;
}

export interface NotificationBadge {
  userId: string;
  unreadCount: number;
  lastUpdated: Date;
}

