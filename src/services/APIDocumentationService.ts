/**
 * API Documentation Service
 * Comprehensive documentation for all integrated APIs in the app
 */

export interface APIDocumentation {
  id: string;
  name: string;
  provider: string;
  category: 'oauth' | 'payment' | 'cloud' | 'messaging' | 'storage' | 'ai' | 'gaming' | 'ecommerce' | 'development';
  description: string;
  icon: string;
  color: string;
  baseUrl: string;
  documentationUrl: string;
  oauthSupported: boolean;
  oauthScopes: string[];
  rateLimits: {
    requests: number;
    period: string;
    burst?: number;
  };
  pricing: {
    free: boolean;
    freeTier?: string;
    paidTiers?: Array<{
      name: string;
      price: string;
      features: string[];
    }>;
  };
  endpoints: Array<{
    method: string;
    path: string;
    description: string;
    parameters?: Array<{
      name: string;
      type: string;
      required: boolean;
      description: string;
    }>;
    response?: {
      status: number;
      body: any;
    };
  }>;
  examples: Array<{
    title: string;
    description: string;
    code: string;
    language: string;
  }>;
  sdkAvailable: boolean;
  sdkLanguages?: string[];
  communitySupport: boolean;
  lastUpdated: string;
}

export default class APIDocumentationService {
  private static instance: APIDocumentationService;
  private documentation: Map<string, APIDocumentation> = new Map();

  public static getInstance(): APIDocumentationService {
    if (!APIDocumentationService.instance) {
      APIDocumentationService.instance = new APIDocumentationService();
    }
    return APIDocumentationService.instance;
  }

  private constructor() {
    this.initializeDocumentation();
  }

  private initializeDocumentation(): void {
    // GitHub API Documentation
    this.documentation.set('github', {
      id: 'github',
      name: 'GitHub API',
      provider: 'GitHub',
      category: 'development',
      description: 'GitHub REST API for repository management, user authentication, and development tools',
      icon: 'logo-github',
      color: '#333333',
      baseUrl: 'https://api.github.com',
      documentationUrl: 'https://docs.github.com/en/rest',
      oauthSupported: true,
      oauthScopes: ['user:email', 'read:user', 'repo', 'read:org', 'write:org'],
      rateLimits: {
        requests: 5000,
        period: '1h',
        burst: 100
      },
      pricing: {
        free: true,
        freeTier: '5000 requests/hour',
        paidTiers: [
          {
            name: 'GitHub Pro',
            price: '$4/month',
            features: ['Advanced security', 'Code scanning', 'Dependabot alerts']
          }
        ]
      },
      endpoints: [
        {
          method: 'GET',
          path: '/user',
          description: 'Get authenticated user information',
          response: {
            status: 200,
            body: {
              id: 'number',
              login: 'string',
              name: 'string',
              email: 'string',
              avatar_url: 'string'
            }
          }
        },
        {
          method: 'GET',
          path: '/user/repos',
          description: 'List repositories for the authenticated user',
          parameters: [
            {
              name: 'type',
              type: 'string',
              required: false,
              description: 'Can be one of: all, owner, public, private, member'
            }
          ],
          response: {
            status: 200,
            body: {
              id: 'number',
              name: 'string',
              full_name: 'string',
              description: 'string',
              html_url: 'string'
            }
          }
        },
        {
          method: 'POST',
          path: '/user/repos',
          description: 'Create a new repository',
          parameters: [
            {
              name: 'name',
              type: 'string',
              required: true,
              description: 'Repository name'
            },
            {
              name: 'description',
              type: 'string',
              required: false,
              description: 'Repository description'
            }
          ],
          response: {
            status: 201,
            body: {
              id: 'number',
              name: 'string',
              full_name: 'string',
              html_url: 'string'
            }
          }
        }
      ],
      examples: [
        {
          title: 'GitHub OAuth Setup',
          description: 'Configure GitHub OAuth 2.0 authentication',
          code: `const githubAuth = {
  clientId: 'YOUR_CLIENT_ID',
  clientSecret: 'YOUR_CLIENT_SECRET',
  redirectUri: 'YOUR_REDIRECT_URI',
  scopes: ['user:email', 'read:user', 'repo']
};

// OAuth URL
const authUrl = \`https://github.com/login/oauth/authorize?\` +
  \`client_id=\${githubAuth.clientId}&\` +
  \`redirect_uri=\${encodeURIComponent(githubAuth.redirectUri)}&\` +
  \`scope=\${encodeURIComponent(githubAuth.scopes.join(' '))}\`;`,
          language: 'javascript'
        },
        {
          title: 'Get User Repositories',
          description: 'Fetch user repositories using GitHub API',
          code: `const response = await fetch('https://api.github.com/user/repos', {
  headers: {
    'Authorization': \`Bearer \${accessToken}\`,
    'Accept': 'application/vnd.github.v3+json'
  }
});

const repos = await response.json();
console.log('User repositories:', repos);`,
          language: 'javascript'
        }
      ],
      sdkAvailable: true,
      sdkLanguages: ['javascript', 'python', 'java', 'csharp', 'go', 'ruby', 'php'],
      communitySupport: true,
      lastUpdated: '2024-01-15'
    });

    // GitLab API Documentation
    this.documentation.set('gitlab', {
      id: 'gitlab',
      name: 'GitLab API',
      provider: 'GitLab',
      category: 'development',
      description: 'GitLab REST API for repository management, CI/CD, and DevOps tools',
      icon: 'git-branch',
      color: '#FC6D26',
      baseUrl: 'https://gitlab.com/api/v4',
      documentationUrl: 'https://docs.gitlab.com/ee/api/',
      oauthSupported: true,
      oauthScopes: ['read_user', 'read_api', 'read_repository', 'write_repository', 'api'],
      rateLimits: {
        requests: 1000,
        period: '1h'
      },
      pricing: {
        free: true,
        freeTier: '1000 requests/hour',
        paidTiers: [
          {
            name: 'GitLab Premium',
            price: '$19/month',
            features: ['Advanced CI/CD', 'Security scanning', 'Code quality']
          }
        ]
      },
      endpoints: [
        {
          method: 'GET',
          path: '/user',
          description: 'Get current user information',
          response: {
            status: 200,
            body: {
              id: 'number',
              username: 'string',
              name: 'string',
              email: 'string',
              avatar_url: 'string'
            }
          }
        },
        {
          method: 'GET',
          path: '/projects',
          description: 'List projects accessible to the authenticated user',
          parameters: [
            {
              name: 'membership',
              type: 'boolean',
              required: false,
              description: 'Limit by projects that the current user is a member of'
            }
          ],
          response: {
            status: 200,
            body: {
              id: 'number',
              name: 'string',
              description: 'string',
              web_url: 'string'
            }
          }
        },
        {
          method: 'POST',
          path: '/projects',
          description: 'Create a new project',
          parameters: [
            {
              name: 'name',
              type: 'string',
              required: true,
              description: 'Project name'
            },
            {
              name: 'description',
              type: 'string',
              required: false,
              description: 'Project description'
            }
          ],
          response: {
            status: 201,
            body: {
              id: 'number',
              name: 'string',
              description: 'string',
              web_url: 'string'
            }
          }
        }
      ],
      examples: [
        {
          title: 'GitLab OAuth Setup',
          description: 'Configure GitLab OAuth 2.0 authentication',
          code: `const gitlabAuth = {
  clientId: 'YOUR_CLIENT_ID',
  clientSecret: 'YOUR_CLIENT_SECRET',
  redirectUri: 'YOUR_REDIRECT_URI',
  scopes: ['read_user', 'read_api', 'read_repository']
};

// OAuth URL
const authUrl = \`https://gitlab.com/oauth/authorize?\` +
  \`client_id=\${gitlabAuth.clientId}&\` +
  \`redirect_uri=\${encodeURIComponent(gitlabAuth.redirectUri)}&\` +
  \`response_type=code&\` +
  \`scope=\${encodeURIComponent(gitlabAuth.scopes.join(' '))}\`;`,
          language: 'javascript'
        },
        {
          title: 'Get User Projects',
          description: 'Fetch user projects using GitLab API',
          code: `const response = await fetch('https://gitlab.com/api/v4/projects?membership=true', {
  headers: {
    'Authorization': \`Bearer \${accessToken}\`
  }
});

const projects = await response.json();
console.log('User projects:', projects);`,
          language: 'javascript'
        }
      ],
      sdkAvailable: true,
      sdkLanguages: ['javascript', 'python', 'java', 'csharp', 'go', 'ruby', 'php'],
      communitySupport: true,
      lastUpdated: '2024-01-15'
    });

    // Discord API Documentation
    this.documentation.set('discord', {
      id: 'discord',
      name: 'Discord API',
      provider: 'Discord',
      category: 'oauth',
      description: 'Discord bot and user authentication API for gaming communities',
      icon: 'logo-discord',
      color: '#5865F2',
      baseUrl: 'https://discord.com/api/v10',
      documentationUrl: 'https://discord.com/developers/docs',
      oauthSupported: true,
      oauthScopes: ['identify', 'email', 'guilds', 'guilds.join', 'guilds.members.read', 'bot'],
      rateLimits: {
        requests: 50,
        period: '1s',
        burst: 100
      },
      pricing: {
        free: true,
        freeTier: 'Unlimited for personal use'
      },
      endpoints: [
        {
          method: 'GET',
          path: '/users/@me',
          description: 'Get current user information',
          response: {
            status: 200,
            body: {
              id: 'string',
              username: 'string',
              email: 'string',
              avatar: 'string'
            }
          }
        },
        {
          method: 'GET',
          path: '/users/@me/guilds',
          description: 'Get guilds the user is a member of',
          response: {
            status: 200,
            body: {
              id: 'string',
              name: 'string',
              icon: 'string',
              owner: 'boolean'
            }
          }
        }
      ],
      examples: [
        {
          title: 'Discord OAuth Login',
          description: 'Authenticate user with Discord',
          code: `const response = await fetch('https://discord.com/api/oauth2/authorize?client_id=YOUR_CLIENT_ID&redirect_uri=YOUR_REDIRECT_URI&response_type=code&scope=identify%20email');`,
          language: 'javascript'
        }
      ],
      sdkAvailable: true,
      sdkLanguages: ['javascript', 'python', 'java', 'csharp', 'go'],
      communitySupport: true,
      lastUpdated: '2024-01-15'
    });

    // Google APIs Documentation
    this.documentation.set('google', {
      id: 'google',
      name: 'Google APIs',
      provider: 'Google',
      category: 'oauth',
      description: 'Google OAuth 2.0 and various Google services (Drive, Gmail, Calendar)',
      icon: 'logo-google',
      color: '#4285F4',
      baseUrl: 'https://www.googleapis.com',
      documentationUrl: 'https://developers.google.com/identity/protocols/oauth2',
      oauthSupported: true,
      oauthScopes: ['openid', 'profile', 'email', 'https://www.googleapis.com/auth/drive', 'https://www.googleapis.com/auth/gmail.readonly'],
      rateLimits: {
        requests: 100,
        period: '100s'
      },
      pricing: {
        free: true,
        freeTier: '100 requests/100 seconds'
      },
      endpoints: [
        {
          method: 'GET',
          path: '/oauth2/v2/userinfo',
          description: 'Get user profile information',
          response: {
            status: 200,
            body: {
              id: 'string',
              email: 'string',
              name: 'string',
              picture: 'string'
            }
          }
        }
      ],
      examples: [
        {
          title: 'Google OAuth 2.0',
          description: 'Authenticate with Google',
          code: `const { GoogleAuth } = require('google-auth-library');
const auth = new GoogleAuth();
const client = await auth.getClient();`,
          language: 'javascript'
        }
      ],
      sdkAvailable: true,
      sdkLanguages: ['javascript', 'python', 'java', 'csharp', 'php', 'go'],
      communitySupport: true,
      lastUpdated: '2024-01-15'
    });

    // itch.io API Documentation
    this.documentation.set('itch', {
      id: 'itch',
      name: 'itch.io API',
      provider: 'itch.io',
      category: 'gaming',
      description: 'itch.io OAuth 2.0 for indie games, game development community, and game distribution',
      icon: 'game-controller',
      color: '#FA5C5C',
      baseUrl: 'https://itch.io/api/1',
      documentationUrl: 'https://itch.io/docs/api',
      oauthSupported: true,
      oauthScopes: ['profile:me'],
      rateLimits: {
        requests: 30,
        period: '1m',
        burst: 60
      },
      pricing: {
        free: true,
        freeTier: '30 requests/minute',
        paidTiers: [
          {
            name: 'itch.io Pro',
            price: '$5/month',
            features: ['Higher rate limits', 'Advanced analytics', 'Custom domains']
          }
        ]
      },
      endpoints: [
        {
          method: 'GET',
          path: '/profile/me',
          description: 'Get current user profile information',
          response: {
            status: 200,
            body: {
              user: {
                id: 'number',
                username: 'string',
                display_name: 'string',
                email: 'string',
                avatar_url: 'string'
              }
            }
          }
        },
        {
          method: 'GET',
          path: '/my-games',
          description: 'Get user\'s games',
          response: {
            status: 200,
            body: {
              games: [
                {
                  id: 'number',
                  title: 'string',
                  url: 'string',
                  short_text: 'string'
                }
              ]
            }
          }
        },
        {
          method: 'GET',
          path: '/my-sales',
          description: 'Get user\'s sales data',
          response: {
            status: 200,
            body: {
              sales: [
                {
                  id: 'number',
                  game_id: 'number',
                  amount: 'number',
                  currency: 'string'
                }
              ]
            }
          }
        }
      ],
      examples: [
        {
          title: 'itch.io OAuth Setup',
          description: 'Configure itch.io OAuth 2.0 authentication',
          code: `const itchAuth = {
  clientId: 'YOUR_CLIENT_ID',
  clientSecret: 'YOUR_CLIENT_SECRET',
  redirectUri: 'YOUR_REDIRECT_URI',
  scopes: ['profile:me']
};

// OAuth URL
const authUrl = \`https://itch.io/user/oauth?\` +
  \`client_id=\${itchAuth.clientId}&\` +
  \`redirect_uri=\${encodeURIComponent(itchAuth.redirectUri)}&\` +
  \`response_type=code&\` +
  \`scope=\${encodeURIComponent(itchAuth.scopes.join(' '))}\`;`,
          language: 'javascript'
        },
        {
          title: 'Get User Profile',
          description: 'Fetch user profile using itch.io API',
          code: `const response = await fetch('https://itch.io/api/1/profile/me', {
  headers: {
    'Authorization': \`Bearer \${accessToken}\`
  }
});

const profile = await response.json();
console.log('User profile:', profile.user);`,
          language: 'javascript'
        }
      ],
      sdkAvailable: false,
      sdkLanguages: ['javascript', 'python', 'curl'],
      communitySupport: true,
      lastUpdated: '2024-01-15'
    });

    // Add more APIs as needed...
  }

  public getAllDocumentation(): APIDocumentation[] {
    return Array.from(this.documentation.values());
  }

  public getDocumentationByCategory(category: string): APIDocumentation[] {
    return Array.from(this.documentation.values()).filter(doc => doc.category === category);
  }

  public getOAuthProviders(): APIDocumentation[] {
    return Array.from(this.documentation.values()).filter(doc => doc.oauthSupported);
  }

  public getDocumentationById(id: string): APIDocumentation | undefined {
    return this.documentation.get(id);
  }

  public getDevelopmentAPIs(): APIDocumentation[] {
    return this.getDocumentationByCategory('development');
  }

  public getOAuthAPIs(): APIDocumentation[] {
    return this.getDocumentationByCategory('oauth');
  }
}

