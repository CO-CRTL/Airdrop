import { client } from '../aws-config';

export interface CopyrightExpiredContent {
  id: string;
  title: string;
  description: string;
  type: 'film' | 'music' | 'documentary' | 'animation';
  year: number;
  originalCopyrightYear: number;
  duration: number; // in seconds
  fileSize: number; // in bytes
  fileUrl: string;
  thumbnailUrl?: string;
  uploaderId: string;
  uploaderName: string;
  uploadDate: string;
  isVerified: boolean;
  revenue: {
    totalEarnings: number;
    monthlyEarnings: number;
    viewCount: number;
    likeCount: number;
    shareCount: number;
  };
  metadata: {
    director?: string;
    composer?: string;
    genre?: string[];
    language?: string;
    country?: string;
    rating?: string;
    tags: string[];
  };
  copyrightStatus: {
    isExpired: boolean;
    expirationYear: number;
    jurisdiction: string;
    verificationDate: string;
    verifiedBy: string;
  };
}

export interface ContentUpload {
  title: string;
  description: string;
  type: 'film' | 'music' | 'documentary' | 'animation';
  year: number;
  originalCopyrightYear: number;
  duration: number;
  fileSize: number;
  fileUrl: string;
  thumbnailUrl?: string;
  metadata: {
    director?: string;
    composer?: string;
    genre?: string[];
    language?: string;
    country?: string;
    rating?: string;
    tags: string[];
  };
}

export interface RevenueShare {
  uploaderId: string;
  contentId: string;
  totalRevenue: number;
  platformShare: number;
  uploaderShare: number;
  lastPayout: string;
  nextPayout: string;
}

export interface CopyrightVerification {
  contentId: string;
  isExpired: boolean;
  expirationYear: number;
  jurisdiction: string;
  verificationMethod: 'automatic' | 'manual' | 'legal_review';
  verifiedBy: string;
  verificationDate: string;
  notes?: string;
}

class CopyrightExpiredContentService {
  private static instance: CopyrightExpiredContentService;
  private readonly PLATFORM_REVENUE_SHARE = 0.3; // 30% to platform
  private readonly UPLOADER_REVENUE_SHARE = 0.7; // 70% to uploader
  private readonly COPYRIGHT_DURATION = 70; // years after creator's death
  private readonly CURRENT_YEAR = new Date().getFullYear();

  private constructor() {}

  public static getInstance(): CopyrightExpiredContentService {
    if (!CopyrightExpiredContentService.instance) {
      CopyrightExpiredContentService.instance = new CopyrightExpiredContentService();
    }
    return CopyrightExpiredContentService.instance;
  }

  /**
   * Upload copyright-expired content
   */
  public async uploadContent(
    uploaderId: string,
    uploaderName: string,
    contentData: ContentUpload
  ): Promise<{ success: boolean; contentId?: string; error?: string }> {
    try {
      // Verify copyright status
      const copyrightStatus = await this.verifyCopyrightStatus(contentData);
      if (!copyrightStatus.isExpired) {
        return {
          success: false,
          error: 'Content is not in the public domain. Copyright has not expired.'
        };
      }

      // Generate content ID
      const contentId = `content_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Create content record
      const content: CopyrightExpiredContent = {
        id: contentId,
        title: contentData.title,
        description: contentData.description,
        type: contentData.type,
        year: contentData.year,
        originalCopyrightYear: contentData.originalCopyrightYear,
        duration: contentData.duration,
        fileSize: contentData.fileSize,
        fileUrl: contentData.fileUrl,
        thumbnailUrl: contentData.thumbnailUrl,
        uploaderId,
        uploaderName,
        uploadDate: new Date().toISOString(),
        isVerified: false,
        revenue: {
          totalEarnings: 0,
          monthlyEarnings: 0,
          viewCount: 0,
          likeCount: 0,
          shareCount: 0
        },
        metadata: contentData.metadata,
        copyrightStatus: {
          isExpired: copyrightStatus.isExpired,
          expirationYear: copyrightStatus.expirationYear,
          jurisdiction: copyrightStatus.jurisdiction,
          verificationDate: new Date().toISOString(),
          verifiedBy: 'system'
        }
      };

      // Store content
      await client.models.CopyrightExpiredContent.create(content);

      // Queue for manual verification
      await this.queueForVerification(contentId);

      return {
        success: true,
        contentId
      };
    } catch (error) {
      console.error('Error uploading content:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Upload failed'
      };
    }
  }

  /**
   * Verify copyright status of content
   */
  private async verifyCopyrightStatus(contentData: ContentUpload): Promise<{
    isExpired: boolean;
    expirationYear: number;
    jurisdiction: string;
  }> {
    const { originalCopyrightYear, year, metadata } = contentData;
    
    // Calculate copyright expiration
    const copyrightExpirationYear = originalCopyrightYear + this.COPYRIGHT_DURATION;
    const isExpired = this.CURRENT_YEAR > copyrightExpirationYear;
    
    return {
      isExpired,
      expirationYear: copyrightExpirationYear,
      jurisdiction: metadata.country || 'US'
    };
  }

  /**
   * Queue content for manual verification
   */
  private async queueForVerification(contentId: string): Promise<void> {
    try {
      await client.models.CopyrightVerificationQueue.create({
        id: `verification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        contentId,
        status: 'pending',
        priority: 'normal',
        createdAt: new Date().toISOString()
      });
    } catch (error) {
      console.error('Error queuing for verification:', error);
    }
  }

  /**
   * Get all copyright-expired content
   */
  public async getAllContent(limit: number = 50): Promise<CopyrightExpiredContent[]> {
    try {
      const { data: content } = await client.models.CopyrightExpiredContent.list({
        limit,
        sort: { uploadDate: 'DESC' }
      });
      return content || [];
    } catch (error) {
      console.error('Error fetching content:', error);
      return [];
    }
  }

  /**
   * Get content by type
   */
  public async getContentByType(type: 'film' | 'music' | 'documentary' | 'animation'): Promise<CopyrightExpiredContent[]> {
    try {
      const { data: content } = await client.models.CopyrightExpiredContent.list({
        filter: { type: { eq: type } },
        sort: { uploadDate: 'DESC' }
      });
      return content || [];
    } catch (error) {
      console.error('Error fetching content by type:', error);
      return [];
    }
  }

  /**
   * Search content
   */
  public async searchContent(query: string): Promise<CopyrightExpiredContent[]> {
    try {
      const { data: content } = await client.models.CopyrightExpiredContent.list({
        filter: {
          or: [
            { title: { contains: query } },
            { description: { contains: query } },
            { 'metadata.director': { contains: query } },
            { 'metadata.composer': { contains: query } }
          ]
        },
        sort: { uploadDate: 'DESC' }
      });
      return content || [];
    } catch (error) {
      console.error('Error searching content:', error);
      return [];
    }
  }

  /**
   * Get content by ID
   */
  public async getContentById(contentId: string): Promise<CopyrightExpiredContent | null> {
    try {
      const { data: content } = await client.models.CopyrightExpiredContent.get({ id: contentId });
      return content || null;
    } catch (error) {
      console.error('Error fetching content by ID:', error);
      return null;
    }
  }

  /**
   * Track content view
   */
  public async trackContentView(contentId: string, userId: string): Promise<void> {
    try {
      const content = await this.getContentById(contentId);
      if (!content) return;

      // Update view count
      await client.models.CopyrightExpiredContent.update({
        id: contentId,
        revenue: {
          ...content.revenue,
          viewCount: content.revenue.viewCount + 1
        }
      });

      // Record view event
      await client.models.ContentViewEvent.create({
        id: `view_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        contentId,
        userId,
        timestamp: new Date().toISOString(),
        type: 'view'
      });
    } catch (error) {
      console.error('Error tracking content view:', error);
    }
  }

  /**
   * Track content like
   */
  public async trackContentLike(contentId: string, userId: string): Promise<void> {
    try {
      const content = await this.getContentById(contentId);
      if (!content) return;

      // Update like count
      await client.models.CopyrightExpiredContent.update({
        id: contentId,
        revenue: {
          ...content.revenue,
          likeCount: content.revenue.likeCount + 1
        }
      });

      // Record like event
      await client.models.ContentViewEvent.create({
        id: `like_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        contentId,
        userId,
        timestamp: new Date().toISOString(),
        type: 'like'
      });
    } catch (error) {
      console.error('Error tracking content like:', error);
    }
  }

  /**
   * Calculate revenue share
   */
  public async calculateRevenueShare(contentId: string, totalRevenue: number): Promise<RevenueShare> {
    try {
      const content = await this.getContentById(contentId);
      if (!content) {
        throw new Error('Content not found');
      }

      const platformShare = totalRevenue * this.PLATFORM_REVENUE_SHARE;
      const uploaderShare = totalRevenue * this.UPLOADER_REVENUE_SHARE;

      const revenueShare: RevenueShare = {
        uploaderId: content.uploaderId,
        contentId,
        totalRevenue,
        platformShare,
        uploaderShare,
        lastPayout: new Date().toISOString(),
        nextPayout: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString() // 30 days from now
      };

      // Update content revenue
      await client.models.CopyrightExpiredContent.update({
        id: contentId,
        revenue: {
          ...content.revenue,
          totalEarnings: content.revenue.totalEarnings + totalRevenue,
          monthlyEarnings: content.revenue.monthlyEarnings + totalRevenue
        }
      });

      // Store revenue share record
      await client.models.RevenueShare.create(revenueShare);

      return revenueShare;
    } catch (error) {
      console.error('Error calculating revenue share:', error);
      throw error;
    }
  }

  /**
   * Get uploader's revenue
   */
  public async getUploaderRevenue(uploaderId: string): Promise<{
    totalEarnings: number;
    monthlyEarnings: number;
    contentCount: number;
    topContent: CopyrightExpiredContent[];
  }> {
    try {
      const { data: content } = await client.models.CopyrightExpiredContent.list({
        filter: { uploaderId: { eq: uploaderId } }
      });

      if (!content) {
        return {
          totalEarnings: 0,
          monthlyEarnings: 0,
          contentCount: 0,
          topContent: []
        };
      }

      const totalEarnings = content.reduce((sum, c) => sum + c.revenue.totalEarnings, 0);
      const monthlyEarnings = content.reduce((sum, c) => sum + c.revenue.monthlyEarnings, 0);
      
      const topContent = content
        .sort((a, b) => b.revenue.totalEarnings - a.revenue.totalEarnings)
        .slice(0, 5);

      return {
        totalEarnings,
        monthlyEarnings,
        contentCount: content.length,
        topContent
      };
    } catch (error) {
      console.error('Error getting uploader revenue:', error);
      return {
        totalEarnings: 0,
        monthlyEarnings: 0,
        contentCount: 0,
        topContent: []
      };
    }
  }

  /**
   * Get popular content
   */
  public async getPopularContent(limit: number = 20): Promise<CopyrightExpiredContent[]> {
    try {
      const { data: content } = await client.models.CopyrightExpiredContent.list({
        limit,
        sort: { 'revenue.viewCount': 'DESC' }
      });
      return content || [];
    } catch (error) {
      console.error('Error fetching popular content:', error);
      return [];
    }
  }

  /**
   * Get content by decade
   */
  public async getContentByDecade(decade: number): Promise<CopyrightExpiredContent[]> {
    try {
      const startYear = decade;
      const endYear = decade + 9;

      const { data: content } = await client.models.CopyrightExpiredContent.list({
        filter: {
          and: [
            { year: { ge: startYear } },
            { year: { le: endYear } }
          ]
        },
        sort: { uploadDate: 'DESC' }
      });
      return content || [];
    } catch (error) {
      console.error('Error fetching content by decade:', error);
      return [];
    }
  }

  /**
   * Verify content manually
   */
  public async verifyContent(
    contentId: string,
    verifiedBy: string,
    isApproved: boolean,
    notes?: string
  ): Promise<void> {
    try {
      await client.models.CopyrightExpiredContent.update({
        id: contentId,
        isVerified: isApproved
      });

      // Create verification record
      await client.models.CopyrightVerification.create({
        id: `verification_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
        contentId,
        isExpired: isApproved,
        expirationYear: 0, // Will be calculated
        jurisdiction: 'US',
        verificationMethod: 'manual',
        verifiedBy,
        verificationDate: new Date().toISOString(),
        notes
      });
    } catch (error) {
      console.error('Error verifying content:', error);
      throw error;
    }
  }

  /**
   * Get copyright guidelines for users
   */
  public getCopyrightGuidelines(): string[] {
    return [
      'Only upload content where copyright has expired (typically 70+ years after creator\'s death)',
      'Verify the content is in the public domain in your jurisdiction',
      'Include accurate metadata (year, director, composer, etc.)',
      'Do not upload content that is still under copyright protection',
      'Be careful with derivative works - they may have separate copyright protection',
      'When in doubt, consult with a legal professional',
      'Platform reserves the right to remove content if copyright status is disputed',
      'Uploaders are responsible for ensuring content is legally in the public domain'
    ];
  }
}

export default CopyrightExpiredContentService;
