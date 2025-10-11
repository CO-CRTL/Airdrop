import { Platform } from 'react-native';
import Constants from 'expo-constants';
import * as WebBrowser from 'expo-web-browser';

export interface LinkedInUser {
  id: string;
  firstName: {
    localized: { [key: string]: string };
    preferredLocale: { country: string; language: string };
  };
  lastName: {
    localized: { [key: string]: string };
    preferredLocale: { country: string; language: string };
  };
  profilePicture: {
    displayImage: string;
  };
  vanityName: string;
  emailAddress?: string;
}

export interface LinkedInCompany {
  id: string;
  name: string;
  url: string;
  logoV2: {
    original: string;
  };
  description: string;
  industry: string;
  companySize: string;
  headquarters: {
    country: string;
    geographicArea: string;
    city: string;
    postalCode: string;
    line1: string;
  };
  website: string;
  foundedOn: {
    year: number;
    month: number;
    day: number;
  };
  staffCount: number;
  staffCountRange: {
    start: number;
    end: number;
  };
}

export interface LinkedInPost {
  id: string;
  author: string;
  lifecycleState: string;
  specificContent: {
    'com.linkedin.ugc.ShareContent': {
      shareCommentary: {
        text: string;
      };
      shareMediaCategory: string;
      media?: Array<{
        status: string;
        description: {
          text: string;
        };
        media: string;
        title: {
          text: string;
        };
      }>;
    };
  };
  visibility: {
    'com.linkedin.ugc.MemberNetworkVisibility': string;
  };
  created: {
    time: number;
  };
  lastModified: {
    time: number;
  };
  versionTag: string;
  ugcPostUrn: string;
}

export interface LinkedInConnection {
  id: string;
  firstName: string;
  lastName: string;
  headline: string;
  profilePicture: string;
  publicProfileUrl: string;
  location: string;
  industry: string;
  summary: string;
  experience: Array<{
    companyName: string;
    title: string;
    location: string;
    startDate: { year: number; month: number };
    endDate?: { year: number; month: number };
    description: string;
  }>;
  education: Array<{
    schoolName: string;
    degree: string;
    fieldOfStudy: string;
    startDate: { year: number };
    endDate?: { year: number };
  }>;
}

export interface LinkedInAppConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  scopes: string[];
}

class LinkedInAppService {
  private static instance: LinkedInAppService;
  private accessToken: string | null = null;
  private user: LinkedInUser | null = null;
  private isConnected: boolean = false;

  // LinkedIn OAuth configuration
  private readonly CLIENT_ID = Constants.expoConfig?.extra?.LINKEDIN_CLIENT_ID;
  private readonly CLIENT_SECRET = Constants.expoConfig?.extra?.LINKEDIN_CLIENT_SECRET;
  private readonly REDIRECT_URI = Constants.expoConfig?.extra?.LINKEDIN_REDIRECT_URI || 'https://yourapp.com/auth/linkedin/callback';
  private readonly SCOPE = 'r_liteprofile,r_emailaddress,w_member_social,r_organization_social,r_organization_admin,r_ads,r_ads_reporting,r_ads_leadgen_automation,r_organization_admin_media_upload,r_organization_admin_media_upload_media_upload,r_organization_admin_media_upload_media_upload_media_upload';

  private constructor() {}

  public static getInstance(): LinkedInAppService {
    if (!LinkedInAppService.instance) {
      LinkedInAppService.instance = new LinkedInAppService();
    }
    return LinkedInAppService.instance;
  }

  /**
   * Get LinkedIn OAuth URL for authentication
   */
  public getOAuthUrl(): string {
    const params = new URLSearchParams({
      response_type: 'code',
      client_id: this.CLIENT_ID || '',
      redirect_uri: this.REDIRECT_URI,
      state: this.generateState(),
      scope: this.SCOPE,
    });

    return `https://www.linkedin.com/oauth/v2/authorization?${params.toString()}`;
  }

  /**
   * Exchange authorization code for access token
   */
  public async exchangeCodeForToken(code: string, state: string): Promise<boolean> {
    try {
      if (!this.CLIENT_ID || !this.CLIENT_SECRET) {
        throw new Error('LinkedIn credentials not configured');
      }

      // Verify state parameter (CSRF protection)
      if (!this.verifyState(state)) {
        throw new Error('Invalid state parameter');
      }

      const response = await fetch('https://www.linkedin.com/oauth/v2/accessToken', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code: code,
          redirect_uri: this.REDIRECT_URI,
          client_id: this.CLIENT_ID,
          client_secret: this.CLIENT_SECRET,
        }),
      });

      if (!response.ok) {
        throw new Error(`Token exchange failed: ${response.statusText}`);
      }

      const data = await response.json();
      
      if (data.error) {
        throw new Error(data.error_description || data.error);
      }

      this.accessToken = data.access_token;

      // Load user data
      await this.loadUserData();

      this.isConnected = true;
      return true;
    } catch (error) {
      console.error('Error exchanging code for token:', error);
      return false;
    }
  }

  /**
   * Load LinkedIn user data
   */
  private async loadUserData(): Promise<void> {
    if (!this.accessToken) return;

    try {
      const response = await fetch('https://api.linkedin.com/v2/people/~:(id,firstName,lastName,profilePicture(displayImage~:playableStreams),vanityName,emailAddress)', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to load user data: ${response.statusText}`);
      }

      const data = await response.json();
      this.user = data;
    } catch (error) {
      console.error('Error loading LinkedIn user data:', error);
    }
  }

  /**
   * Get user's LinkedIn profile
   */
  public async getProfile(): Promise<LinkedInUser | null> {
    if (!this.accessToken) {
      throw new Error('Access token not available');
    }

    try {
      const response = await fetch('https://api.linkedin.com/v2/people/~:(id,firstName,lastName,profilePicture(displayImage~:playableStreams),vanityName,emailAddress,headline,summary,location,industry)', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get profile: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting LinkedIn profile:', error);
      return null;
    }
  }

  /**
   * Get user's connections
   */
  public async getConnections(): Promise<LinkedInConnection[]> {
    if (!this.accessToken) {
      throw new Error('Access token not available');
    }

    try {
      const response = await fetch('https://api.linkedin.com/v2/people/~/connections', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get connections: ${response.statusText}`);
      }

      const data = await response.json();
      return data.values || [];
    } catch (error) {
      console.error('Error getting LinkedIn connections:', error);
      return [];
    }
  }

  /**
   * Get user's companies
   */
  public async getCompanies(): Promise<LinkedInCompany[]> {
    if (!this.accessToken) {
      throw new Error('Access token not available');
    }

    try {
      const response = await fetch('https://api.linkedin.com/v2/organizationalEntityAcls?q=roleAssignee&role=ADMINISTRATOR&state=APPROVED&projection=(elements*(organizationalTarget~(id,name,logoV2,description,industry,companySize,headquarters,website,foundedOn,staffCount,staffCountRange)))', {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get companies: ${response.statusText}`);
      }

      const data = await response.json();
      return data.elements?.map((element: any) => element.organizationalTarget) || [];
    } catch (error) {
      console.error('Error getting LinkedIn companies:', error);
      return [];
    }
  }

  /**
   * Create a LinkedIn post
   */
  public async createPost(text: string, visibility: 'PUBLIC' | 'CONNECTIONS' = 'PUBLIC'): Promise<boolean> {
    if (!this.accessToken) {
      throw new Error('Access token not available');
    }

    try {
      const postData = {
        author: `urn:li:person:${this.user?.id}`,
        lifecycleState: 'PUBLISHED',
        specificContent: {
          'com.linkedin.ugc.ShareContent': {
            shareCommentary: {
              text: text,
            },
            shareMediaCategory: 'NONE',
          },
        },
        visibility: {
          'com.linkedin.ugc.MemberNetworkVisibility': visibility,
        },
      };

      const response = await fetch('https://api.linkedin.com/v2/ugcPosts', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
          'X-Restli-Protocol-Version': '2.0.0',
        },
        body: JSON.stringify(postData),
      });

      if (!response.ok) {
        throw new Error(`Failed to create post: ${response.statusText}`);
      }

      return true;
    } catch (error) {
      console.error('Error creating LinkedIn post:', error);
      return false;
    }
  }

  /**
   * Get user's posts
   */
  public async getPosts(limit: number = 10): Promise<LinkedInPost[]> {
    if (!this.accessToken) {
      throw new Error('Access token not available');
    }

    try {
      const response = await fetch(`https://api.linkedin.com/v2/ugcPosts?q=authors&authors=List(${this.user?.id})&count=${limit}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get posts: ${response.statusText}`);
      }

      const data = await response.json();
      return data.elements || [];
    } catch (error) {
      console.error('Error getting LinkedIn posts:', error);
      return [];
    }
  }

  /**
   * Search for people on LinkedIn
   */
  public async searchPeople(query: string, limit: number = 10): Promise<LinkedInConnection[]> {
    if (!this.accessToken) {
      throw new Error('Access token not available');
    }

    try {
      const response = await fetch(`https://api.linkedin.com/v2/people?q=peopleSearch&keywords=${encodeURIComponent(query)}&count=${limit}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to search people: ${response.statusText}`);
      }

      const data = await response.json();
      return data.elements || [];
    } catch (error) {
      console.error('Error searching LinkedIn people:', error);
      return [];
    }
  }

  /**
   * Send a connection request
   */
  public async sendConnectionRequest(userId: string, message?: string): Promise<boolean> {
    if (!this.accessToken) {
      throw new Error('Access token not available');
    }

    try {
      const requestData = {
        recipients: [`urn:li:person:${userId}`],
        subject: message || 'I would like to connect with you on LinkedIn.',
      };

      const response = await fetch('https://api.linkedin.com/v2/invitation/invitations', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestData),
      });

      if (!response.ok) {
        throw new Error(`Failed to send connection request: ${response.statusText}`);
      }

      return true;
    } catch (error) {
      console.error('Error sending LinkedIn connection request:', error);
      return false;
    }
  }

  /**
   * Get company insights and analytics
   */
  public async getCompanyInsights(companyId: string): Promise<any> {
    if (!this.accessToken) {
      throw new Error('Access token not available');
    }

    try {
      const response = await fetch(`https://api.linkedin.com/v2/organizationalEntityShareStatistics?q=organizationalEntity&organizationalEntity=${companyId}`, {
        headers: {
          'Authorization': `Bearer ${this.accessToken}`,
        },
      });

      if (!response.ok) {
        throw new Error(`Failed to get company insights: ${response.statusText}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting LinkedIn company insights:', error);
      return null;
    }
  }

  /**
   * Get user's network statistics
   */
  public async getNetworkStats(): Promise<any> {
    if (!this.accessToken) {
      throw new Error('Access token not available');
    }

    try {
      const [profile, connections, companies] = await Promise.all([
        this.getProfile(),
        this.getConnections(),
        this.getCompanies()
      ]);

      return {
        profile,
        connectionCount: connections.length,
        companyCount: companies.length,
        isConnected: this.isConnected
      };
    } catch (error) {
      console.error('Error getting LinkedIn network stats:', error);
      return null;
    }
  }

  /**
   * Check if user is authenticated
   */
  public isAuthenticated(): boolean {
    return this.isConnected && this.accessToken !== null && this.user !== null;
  }

  /**
   * Get current LinkedIn user
   */
  public getCurrentUser(): LinkedInUser | null {
    return this.user;
  }

  /**
   * Disconnect from LinkedIn
   */
  public async disconnect(): Promise<void> {
    this.accessToken = null;
    this.user = null;
    this.isConnected = false;
  }

  /**
   * Generate random state for CSRF protection
   */
  private generateState(): string {
    return Math.random().toString(36).substring(2, 15) + 
           Math.random().toString(36).substring(2, 15);
  }

  /**
   * Verify state parameter (simplified - in production, store in secure storage)
   */
  private verifyState(state: string): boolean {
    // In production, you would store the state in secure storage
    // and verify it matches what was sent
    return state.length > 0;
  }

  /**
   * Get app configuration
   */
  public getAppConfig(): LinkedInAppConfig | null {
    if (!this.CLIENT_ID || !this.CLIENT_SECRET) {
      return null;
    }

    return {
      clientId: this.CLIENT_ID,
      clientSecret: this.CLIENT_SECRET,
      redirectUri: this.REDIRECT_URI,
      scopes: this.SCOPE.split(','),
    };
  }
}

export default LinkedInAppService.getInstance();
