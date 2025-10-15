import AsyncStorage from '@react-native-async-storage/async-storage';

interface ContentControls {
  // Feed Controls
  canViewFeed: boolean;
  canPostFeed: boolean;
  canCommentFeed: boolean;
  canLikeFeed: boolean;
  canShareFeed: boolean;
  feedContentFilter: 'all' | 'educational' | 'family_friendly';
  
  // AI Content Controls
  canGenerateAIContent: boolean;
  canUseAITools: boolean;
  canAccessAITutor: boolean;
  canUseAITradingBot: boolean;
  canCreateAIImages: boolean;
  canCreateAIVideos: boolean;
  canCreateAIAudio: boolean;
  
  // Watch Controls
  canWatchVideos: boolean;
  canUploadVideos: boolean;
  canLiveStream: boolean;
  canWatchYouTube: boolean;
  canWatchFilms: boolean;
  watchContentFilter: 'all' | 'educational' | 'family_friendly';
  
  // Listen Controls
  canListenMusic: boolean;
  canListenPodcasts: boolean;
  canUploadAudio: boolean;
  canAccessSpotify: boolean;
  canAccessSoundCloud: boolean;
  listenContentFilter: 'all' | 'educational' | 'family_friendly';
  
  // Social Controls
  canChat: boolean;
  canJoinGroups: boolean;
  canCreateGroups: boolean;
  canAddFriends: boolean;
  canReceiveMessages: boolean;
  
  // Learning Controls
  canAccessEducation: boolean;
  canTakeQuests: boolean;
  canEarnRewards: boolean;
  canViewLeaderboards: boolean;
}

interface ChildAccount {
  id: string;
  name: string;
  age: number;
  parentId: string;
  contentControls: ContentControls;
  createdAt: Date;
  lastActive: Date;
}

interface ParentAccount {
  id: string;
  name: string;
  children: ChildAccount[];
  defaultControls: ContentControls;
}

class ParentalControlsService {
  private static instance: ParentalControlsService;
  private readonly STORAGE_KEY = 'parental_controls_data';
  private readonly CHILD_ACCOUNTS_KEY = 'child_accounts';

  private constructor() {}

  public static getInstance(): ParentalControlsService {
    if (!ParentalControlsService.instance) {
      ParentalControlsService.instance = new ParentalControlsService();
    }
    return ParentalControlsService.instance;
  }

  /**
   * Get default content controls for different age groups
   */
  public getDefaultControls(age: number): ContentControls {
    if (age < 13) {
      // Very restrictive for young children
      return {
        canViewFeed: true,
        canPostFeed: false,
        canCommentFeed: false,
        canLikeFeed: true,
        canShareFeed: false,
        feedContentFilter: 'family_friendly',
        
        canGenerateAIContent: false,
        canUseAITools: false,
        canAccessAITutor: true,
        canUseAITradingBot: false,
        canCreateAIImages: false,
        canCreateAIVideos: false,
        canCreateAIAudio: false,
        
        canWatchVideos: true,
        canUploadVideos: false,
        canLiveStream: false,
        canWatchYouTube: false,
        canWatchFilms: true,
        watchContentFilter: 'family_friendly',
        
        canListenMusic: true,
        canListenPodcasts: true,
        canUploadAudio: false,
        canAccessSpotify: false,
        canAccessSoundCloud: false,
        listenContentFilter: 'family_friendly',
        
        canChat: false,
        canJoinGroups: false,
        canCreateGroups: false,
        canAddFriends: false,
        canReceiveMessages: false,
        
        canAccessEducation: true,
        canTakeQuests: true,
        canEarnRewards: true,
        canViewLeaderboards: true,
      };
    } else if (age < 16) {
      // Moderate restrictions for teenagers
      return {
        canViewFeed: true,
        canPostFeed: false,
        canCommentFeed: true,
        canLikeFeed: true,
        canShareFeed: false,
        feedContentFilter: 'family_friendly',
        
        canGenerateAIContent: false,
        canUseAITools: false,
        canAccessAITutor: true,
        canUseAITradingBot: false,
        canCreateAIImages: false,
        canCreateAIVideos: false,
        canCreateAIAudio: false,
        
        canWatchVideos: true,
        canUploadVideos: false,
        canLiveStream: false,
        canWatchYouTube: true,
        canWatchFilms: true,
        watchContentFilter: 'family_friendly',
        
        canListenMusic: true,
        canListenPodcasts: true,
        canUploadAudio: false,
        canAccessSpotify: true,
        canAccessSoundCloud: false,
        listenContentFilter: 'family_friendly',
        
        canChat: true,
        canJoinGroups: true,
        canCreateGroups: false,
        canAddFriends: true,
        canReceiveMessages: true,
        
        canAccessEducation: true,
        canTakeQuests: true,
        canEarnRewards: true,
        canViewLeaderboards: true,
      };
    } else {
      // More freedom for older teenagers
      return {
        canViewFeed: true,
        canPostFeed: true,
        canCommentFeed: true,
        canLikeFeed: true,
        canShareFeed: true,
        feedContentFilter: 'all',
        
        canGenerateAIContent: true,
        canUseAITools: true,
        canAccessAITutor: true,
        canUseAITradingBot: false,
        canCreateAIImages: true,
        canCreateAIVideos: true,
        canCreateAIAudio: true,
        
        canWatchVideos: true,
        canUploadVideos: true,
        canLiveStream: true,
        canWatchYouTube: true,
        canWatchFilms: true,
        watchContentFilter: 'all',
        
        canListenMusic: true,
        canListenPodcasts: true,
        canUploadAudio: true,
        canAccessSpotify: true,
        canAccessSoundCloud: true,
        listenContentFilter: 'all',
        
        canChat: true,
        canJoinGroups: true,
        canCreateGroups: true,
        canAddFriends: true,
        canReceiveMessages: true,
        
        canAccessEducation: true,
        canTakeQuests: true,
        canEarnRewards: true,
        canViewLeaderboards: true,
      };
    }
  }

  /**
   * Create a child account
   */
  public async createChildAccount(
    parentId: string,
    childName: string,
    birthDate: Date,
    customControls?: Partial<ContentControls>
  ): Promise<ChildAccount> {
    const today = new Date();
    const age = today.getFullYear() - birthDate.getFullYear();
    const monthDiff = today.getMonth() - birthDate.getMonth();
    const actualAge = monthDiff < 0 || (monthDiff === 0 && today.getDate() < birthDate.getDate()) ? age - 1 : age;

    const defaultControls = this.getDefaultControls(actualAge);
    const contentControls = { ...defaultControls, ...customControls };

    const childAccount: ChildAccount = {
      id: `child_${Date.now()}`,
      name: childName,
      age: actualAge,
      parentId,
      contentControls,
      createdAt: new Date(),
      lastActive: new Date(),
    };

    // Store child account
    const existingChildren = await this.getChildAccounts(parentId);
    const updatedChildren = [...existingChildren, childAccount];
    await AsyncStorage.setItem(`${this.CHILD_ACCOUNTS_KEY}_${parentId}`, JSON.stringify(updatedChildren));

    return childAccount;
  }

  /**
   * Get child accounts for a parent
   */
  public async getChildAccounts(parentId: string): Promise<ChildAccount[]> {
    try {
      const data = await AsyncStorage.getItem(`${this.CHILD_ACCOUNTS_KEY}_${parentId}`);
      if (!data) {
        return [];
      }

      const children: ChildAccount[] = JSON.parse(data);
      return children.map(child => ({
        ...child,
        createdAt: new Date(child.createdAt),
        lastActive: new Date(child.lastActive),
      }));
    } catch (error) {
      console.error('Error getting child accounts:', error);
      return [];
    }
  }

  /**
   * Update content controls for a child
   */
  public async updateChildControls(
    parentId: string,
    childId: string,
    controls: Partial<ContentControls>
  ): Promise<boolean> {
    try {
      const children = await this.getChildAccounts(parentId);
      const childIndex = children.findIndex(child => child.id === childId);
      
      if (childIndex === -1) {
        return false;
      }

      children[childIndex].contentControls = {
        ...children[childIndex].contentControls,
        ...controls,
      };

      await AsyncStorage.setItem(`${this.CHILD_ACCOUNTS_KEY}_${parentId}`, JSON.stringify(children));
      return true;
    } catch (error) {
      console.error('Error updating child controls:', error);
      return false;
    }
  }

  /**
   * Check if a child can perform a specific action
   */
  public async canChildPerformAction(
    parentId: string,
    childId: string,
    action: keyof ContentControls
  ): Promise<boolean> {
    try {
      const children = await this.getChildAccounts(parentId);
      const child = children.find(child => child.id === childId);
      
      if (!child) {
        return false;
      }

      return child.contentControls[action] as boolean;
    } catch (error) {
      console.error('Error checking child action permission:', error);
      return false;
    }
  }

  /**
   * Get content filter for a child
   */
  public async getChildContentFilter(
    parentId: string,
    childId: string,
    contentType: 'feed' | 'watch' | 'listen'
  ): Promise<'all' | 'educational' | 'family_friendly'> {
    try {
      const children = await this.getChildAccounts(parentId);
      const child = children.find(child => child.id === childId);
      
      if (!child) {
        return 'family_friendly';
      }

      switch (contentType) {
        case 'feed':
          return child.contentControls.feedContentFilter;
        case 'watch':
          return child.contentControls.watchContentFilter;
        case 'listen':
          return child.contentControls.listenContentFilter;
        default:
          return 'family_friendly';
      }
    } catch (error) {
      console.error('Error getting child content filter:', error);
      return 'family_friendly';
    }
  }

  /**
   * Update child's last active time
   */
  public async updateChildActivity(parentId: string, childId: string): Promise<void> {
    try {
      const children = await this.getChildAccounts(parentId);
      const childIndex = children.findIndex(child => child.id === childId);
      
      if (childIndex !== -1) {
        children[childIndex].lastActive = new Date();
        await AsyncStorage.setItem(`${this.CHILD_ACCOUNTS_KEY}_${parentId}`, JSON.stringify(children));
      }
    } catch (error) {
      console.error('Error updating child activity:', error);
    }
  }

  /**
   * Delete a child account
   */
  public async deleteChildAccount(parentId: string, childId: string): Promise<boolean> {
    try {
      const children = await this.getChildAccounts(parentId);
      const updatedChildren = children.filter(child => child.id !== childId);
      
      await AsyncStorage.setItem(`${this.CHILD_ACCOUNTS_KEY}_${parentId}`, JSON.stringify(updatedChildren));
      return true;
    } catch (error) {
      console.error('Error deleting child account:', error);
      return false;
    }
  }

  /**
   * Get parental control summary for a parent
   */
  public async getParentalSummary(parentId: string): Promise<{
    totalChildren: number;
    activeChildren: number;
    restrictedChildren: number;
    recentActivity: ChildAccount[];
  }> {
    try {
      const children = await this.getChildAccounts(parentId);
      const now = new Date();
      const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000);

      const activeChildren = children.filter(child => child.lastActive > oneDayAgo);
      const restrictedChildren = children.filter(child => 
        !child.contentControls.canPostFeed || 
        !child.contentControls.canGenerateAIContent ||
        child.contentControls.feedContentFilter !== 'all'
      );

      return {
        totalChildren: children.length,
        activeChildren: activeChildren.length,
        restrictedChildren: restrictedChildren.length,
        recentActivity: children
          .sort((a, b) => b.lastActive.getTime() - a.lastActive.getTime())
          .slice(0, 5),
      };
    } catch (error) {
      console.error('Error getting parental summary:', error);
      return {
        totalChildren: 0,
        activeChildren: 0,
        restrictedChildren: 0,
        recentActivity: [],
      };
    }
  }
}

export default ParentalControlsService;
