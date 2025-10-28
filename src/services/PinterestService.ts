/**
 * Pinterest Service
 * Integration with Pinterest API for boards, pins, and content discovery
 */

export interface PinterestUser {
  id: string;
  username: string;
  accountType: 'BUSINESS' | 'INDIVIDUAL';
  profileImage: string;
  websiteUrl?: string;
  bio?: string;
  pinCount?: number;
  boardCount?: number;
  followerCount?: number;
  accessToken: string;
}

export interface PinterestBoard {
  id: string;
  name: string;
  description?: string;
  privacy: 'PUBLIC' | 'PROTECTED';
  pinCount?: number;
  media?: {
    coverImageUrl?: string;
    image1xUrl?: string;
    image2xUrl?: string;
  };
  owner?: {
    username: string;
  };
}

export interface PinterestPin {
  id: string;
  link?: string;
  title?: string;
  description?: string;
  media: {
    images: {
      originals: {
        url: string;
        width: number;
        height: number;
      };
      [key: string]: any;
    };
  };
  boardId?: string;
  boardOwner?: string;
  createdBy?: {
    username: string;
    first_name?: string;
    last_name?: string;
  };
  stats?: {
    saves: number;
    comments: number;
    done: number;
  };
}

class PinterestService {
  private static instance: PinterestService;
  private accessToken?: string;
  private user?: PinterestUser;
  private boards: Map<string, PinterestBoard>;

  private constructor() {
    this.boards = new Map();
  }

  public static getInstance(): PinterestService {
    if (!PinterestService.instance) {
      PinterestService.instance = new PinterestService();
    }
    return PinterestService.instance;
  }

  /**
   * Initialize Pinterest service with access token
   */
  public initialize(accessToken: string, user: PinterestUser): void {
    this.accessToken = accessToken;
    this.user = user;
  }

  /**
   * Check if service is authenticated
   */
  public isAuthenticated(): boolean {
    return !!this.accessToken;
  }

  /**
   * Get current user
   */
  public getUser(): PinterestUser | undefined {
    return this.user;
  }

  /**
   * Create a new pin on Pinterest
   */
  public async createPin(
    boardId: string,
    media: {
      imageUrl: string;
      link?: string;
      title?: string;
      description?: string;
    }
  ): Promise<{ success: boolean; pin?: PinterestPin; error?: string }> {
    if (!this.accessToken || !this.user) {
      return { success: false, error: 'Pinterest not authenticated' };
    }

    try {
      const pinData = {
        board_id: boardId,
        media_source: {
          source_type: 'image_url',
          url: media.imageUrl
        },
        link: media.link,
        title: media.title,
        description: media.description
      };

      const response = await fetch('https://api.pinterest.com/v5/pins', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(pinData)
      });

      if (!response.ok) {
        throw new Error(`Failed to create pin: ${response.statusText}`);
      }

      const result = await response.json();

      // Update counters and trophies/quests
      try {
        const { generateClient } = await import('aws-amplify/data');
        const client = generateClient<any>();
        const userId = this.user.id;
        await client.models.UserCounter.upsert({ key: 'pinterest_pins_created', userId, value: { incrementBy: 1 } } as any);
        const TrophyService = (await import('./TrophyService')).default;
        const QuestSystemService = (await import('./QuestSystemService')).default;
        await TrophyService.getInstance().checkAndAwardTrophies(userId);
        await QuestSystemService.getInstance().generateDailyQuests(userId);
      } catch {}

      return {
        success: true,
        pin: {
          id: result.id,
          link: result.link,
          title: result.title,
          description: result.description,
          media: result.media,
          boardId: result.board_id
        }
      };
    } catch (error) {
      console.error('Error creating Pinterest pin:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create Pinterest pin'
      };
    }
  }

  /**
   * Get user's boards
   */
  public async getBoards(limit: number = 25): Promise<PinterestBoard[]> {
    if (!this.accessToken || !this.user) {
      return [];
    }

    try {
      const response = await fetch(`https://api.pinterest.com/v5/boards?page_size=${limit}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch Pinterest boards');
      }

      const result = await response.json();
      
      const boards: PinterestBoard[] = result.items.map((board: any) => ({
        id: board.id,
        name: board.name,
        description: board.description,
        privacy: board.privacy,
        pinCount: board.pin_count,
        media: board.media,
        owner: board.owner
      }));

      // Cache boards
      boards.forEach(board => {
        this.boards.set(board.id, board);
      });

      return boards;
    } catch (error) {
      console.error('Error fetching Pinterest boards:', error);
      return [];
    }
  }

  /**
   * Create a new board
   */
  public async createBoard(
    name: string,
    description?: string,
    privacy: 'PUBLIC' | 'PROTECTED' = 'PUBLIC'
  ): Promise<{ success: boolean; board?: PinterestBoard; error?: string }> {
    if (!this.accessToken || !this.user) {
      return { success: false, error: 'Pinterest not authenticated' };
    }

    try {
      const boardData = {
        name,
        description,
        privacy
      };

      const response = await fetch('https://api.pinterest.com/v5/boards', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(boardData)
      });

      if (!response.ok) {
        throw new Error('Failed to create Pinterest board');
      }

      const result = await response.json();
      
      const board: PinterestBoard = {
        id: result.id,
        name: result.name,
        description: result.description,
        privacy: result.privacy,
        pinCount: result.pin_count,
        media: result.media,
        owner: result.owner
      };

      // Cache board
      this.boards.set(board.id, board);

      // Update counters and trophies/quests
      try {
        const { generateClient } = await import('aws-amplify/data');
        const client = generateClient<any>();
        const userId = this.user!.id;
        await client.models.UserCounter.upsert({ key: 'pinterest_boards_created', userId, value: { incrementBy: 1 } } as any);
        const TrophyService = (await import('./TrophyService')).default;
        const QuestSystemService = (await import('./QuestSystemService')).default;
        await TrophyService.getInstance().checkAndAwardTrophies(userId);
        await QuestSystemService.getInstance().generateDailyQuests(userId);
      } catch {}

      return { success: true, board };
    } catch (error) {
      console.error('Error creating Pinterest board:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create Pinterest board'
      };
    }
  }

  /**
   * Update a board
   */
  public async updateBoard(
    boardId: string,
    updates: Partial<Pick<PinterestBoard, 'name' | 'description' | 'privacy'>>
  ): Promise<{ success: boolean; error?: string }> {
    if (!this.accessToken) {
      return { success: false, error: 'Pinterest not authenticated' };
    }

    try {
      const response = await fetch(`https://api.pinterest.com/v5/boards/${boardId}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updates)
      });

      if (!response.ok) {
        throw new Error('Failed to update Pinterest board');
      }

      return { success: true };
    } catch (error) {
      console.error('Error updating Pinterest board:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update Pinterest board'
      };
    }
  }

  /**
   * Get board's pins
   */
  public async getBoardPins(boardId: string, limit: number = 25): Promise<PinterestPin[]> {
    if (!this.accessToken) {
      return [];
    }

    try {
      const response = await fetch(`https://api.pinterest.com/v5/boards/${boardId}/pins?page_size=${limit}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch Pinterest pins');
      }

      const result = await response.json();
      
      return result.items.map((pin: any) => ({
        id: pin.id,
        link: pin.link,
        title: pin.title,
        description: pin.description,
        media: pin.media,
        boardId: pin.board_id,
        boardOwner: pin.board_owner,
        createdBy: pin.created_by,
        stats: pin.stats
      }));
    } catch (error) {
      console.error('Error fetching Pinterest pins:', error);
      return [];
    }
  }

  /**
   * Search pins
   */
  public async searchPins(query: string, limit: number = 25): Promise<PinterestPin[]> {
    if (!this.accessToken) {
      return [];
    }

    try {
      const response = await fetch(`https://api.pinterest.com/v5/search/pins?query=${encodeURIComponent(query)}&page_size=${limit}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        }
      });

      if (!response.ok) {
        throw new Error('Failed to search Pinterest pins');
      }

      const result = await response.json();
      
      return result.items.map((pin: any) => ({
        id: pin.id,
        link: pin.link,
        title: pin.title,
        description: pin.description,
        media: pin.media,
        boardId: pin.board_id,
        boardOwner: pin.board_owner,
        createdBy: pin.created_by,
        stats: pin.stats
      }));
    } catch (error) {
      console.error('Error searching Pinterest pins:', error);
      return [];
    }
  }

  /**
   * Delete a pin
   */
  public async deletePin(pinId: string): Promise<{ success: boolean; error?: string }> {
    if (!this.accessToken) {
      return { success: false, error: 'Pinterest not authenticated' };
    }

    try {
      const response = await fetch(`https://api.pinterest.com/v5/pins/${pinId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete Pinterest pin');
      }

      return { success: true };
    } catch (error) {
      console.error('Error deleting Pinterest pin:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete Pinterest pin'
      };
    }
  }

  /**
   * Delete a board
   */
  public async deleteBoard(boardId: string): Promise<{ success: boolean; error?: string }> {
    if (!this.accessToken) {
      return { success: false, error: 'Pinterest not authenticated' };
    }

    try {
      const response = await fetch(`https://api.pinterest.com/v5/boards/${boardId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete Pinterest board');
      }

      // Remove from cache
      this.boards.delete(boardId);

      return { success: true };
    } catch (error) {
      console.error('Error deleting Pinterest board:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete Pinterest board'
      };
    }
  }
}

export default PinterestService;

