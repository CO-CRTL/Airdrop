/**
 * Medium Service
 * Integration with Medium API for publishing and reading articles
 */

export interface MediumUser {
  id: string;
  username: string;
  name: string;
  imageUrl: string;
  authorId: string;
  accessToken: string;
}

export interface MediumPost {
  id: string;
  title: string;
  content: string;
  publishStatus: 'draft' | 'public' | 'unlisted';
  publishedAt?: string;
  url?: string;
  tags: string[];
  canonicalUrl?: string;
  license?: string;
}

export interface MediumPublication {
  id: string;
  name: string;
  description: string;
  url: string;
  logo?: string;
}

class MediumService {
  private static instance: MediumService;
  private accessToken?: string;
  private user?: MediumUser;
  private publications: Map<string, MediumPublication>;

  private constructor() {
    this.publications = new Map();
  }

  public static getInstance(): MediumService {
    if (!MediumService.instance) {
      MediumService.instance = new MediumService();
    }
    return MediumService.instance;
  }

  /**
   * Initialize Medium service with access token
   */
  public initialize(accessToken: string, user: MediumUser): void {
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
  public getUser(): MediumUser | undefined {
    return this.user;
  }

  /**
   * Create a new post on Medium
   */
  public async createPost(
    title: string,
    content: string,
    tags: string[] = [],
    publishStatus: 'draft' | 'public' | 'unlisted' = 'draft',
    canonicalUrl?: string,
    publicationId?: string
  ): Promise<{ success: boolean; post?: MediumPost; error?: string }> {
    if (!this.accessToken || !this.user) {
      return { success: false, error: 'Medium not authenticated' };
    }

    try {
      const postUrl = publicationId 
        ? `https://api.medium.com/v1/publications/${publicationId}/posts`
        : `https://api.medium.com/v1/users/${this.user.authorId}/posts`;

      const postData = {
        title,
        contentFormat: 'html',
        content,
        tags,
        publishStatus,
        ...(canonicalUrl && { canonicalUrl })
      };

      const response = await fetch(postUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(postData)
      });

      if (!response.ok) {
        throw new Error(`Failed to create post: ${response.statusText}`);
      }

      const result = await response.json();

      // Update counters and trophies/quests
      try {
        const words = content.replace(/<[^>]*>/g, ' ').trim().split(/\s+/).length;
        const { generateClient } = await import('aws-amplify/data');
        const client = generateClient<any>();
        const userId = this.user.id;
        await client.models.UserCounter.upsert({ key: 'medium_posts_published', userId, value: { incrementBy: 1 } } as any);
        await client.models.UserCounter.upsert({ key: 'medium_words_written', userId, value: { incrementBy: words } } as any);
        const TrophyService = (await import('./TrophyService')).default;
        const QuestSystemService = (await import('./QuestSystemService')).default;
        await TrophyService.getInstance().checkAndAwardTrophies(userId);
        await QuestSystemService.getInstance().generateDailyQuests(userId); // ensure quests exist
      } catch {}

      return {
        success: true,
        post: {
          id: result.data.id,
          title: result.data.title,
          content: content,
          publishStatus: result.data.publishStatus,
          publishedAt: result.data.publishedAt,
          url: result.data.url,
          tags: result.data.tags || tags,
          canonicalUrl: result.data.canonicalUrl,
          license: result.data.license
        }
      };
    } catch (error) {
      console.error('Error creating Medium post:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create Medium post'
      };
    }
  }

  /**
   * Get user's posts
   */
  public async getPosts(limit: number = 20): Promise<MediumPost[]> {
    if (!this.accessToken || !this.user) {
      return [];
    }

    try {
      const response = await fetch(`https://api.medium.com/v1/users/${this.user.authorId}/posts`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch Medium posts');
      }

      const result = await response.json();
      
      return result.data.map((post: any) => ({
        id: post.id,
        title: post.title,
        content: post.content,
        publishStatus: post.publishStatus,
        publishedAt: post.firstPublishedAt || post.latestPublishedAt,
        url: post.url,
        tags: post.tags || [],
        canonicalUrl: post.canonicalUrl,
        license: post.license
      })).slice(0, limit);
    } catch (error) {
      console.error('Error fetching Medium posts:', error);
      return [];
    }
  }

  /**
   * Update a post
   */
  public async updatePost(
    postId: string,
    updates: Partial<Pick<MediumPost, 'title' | 'content' | 'publishStatus' | 'tags'>>
  ): Promise<{ success: boolean; error?: string }> {
    if (!this.accessToken) {
      return { success: false, error: 'Medium not authenticated' };
    }

    try {
      const response = await fetch(`https://api.medium.com/v1/posts/${postId}`, {
        method: 'PUT',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(updates)
      });

      if (!response.ok) {
        throw new Error('Failed to update Medium post');
      }

      return { success: true };
    } catch (error) {
      console.error('Error updating Medium post:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to update Medium post'
      };
    }
  }

  /**
   * Delete a post
   */
  public async deletePost(postId: string): Promise<{ success: boolean; error?: string }> {
    if (!this.accessToken) {
      return { success: false, error: 'Medium not authenticated' };
    }

    try {
      const response = await fetch(`https://api.medium.com/v1/posts/${postId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to delete Medium post');
      }

      return { success: true };
    } catch (error) {
      console.error('Error deleting Medium post:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to delete Medium post'
      };
    }
  }

  /**
   * Get user's publications
   */
  public async getPublications(): Promise<MediumPublication[]> {
    if (!this.accessToken || !this.user) {
      return [];
    }

    try {
      const response = await fetch(`https://api.medium.com/v1/users/${this.user.authorId}/publications`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`
        }
      });

      if (!response.ok) {
        throw new Error('Failed to fetch Medium publications');
      }

      const result = await response.json();
      
      const publications: MediumPublication[] = result.data.map((pub: any) => ({
        id: pub.id,
        name: pub.name,
        description: pub.description,
        url: pub.url,
        logo: pub.imageUrl
      }));

      // Cache publications
      publications.forEach(pub => {
        this.publications.set(pub.id, pub);
      });

      return publications;
    } catch (error) {
      console.error('Error fetching Medium publications:', error);
      return [];
    }
  }

  /**
   * Publish to a publication
   */
  public async publishToPublication(
    publicationId: string,
    title: string,
    content: string,
    tags: string[] = []
  ): Promise<{ success: boolean; post?: MediumPost; error?: string }> {
    return this.createPost(title, content, tags, 'public', undefined, publicationId);
  }
}

export default MediumService;

