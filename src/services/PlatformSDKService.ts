/**
 * Platform SDK Service
 * Showcases all APIs within the platform
 * Similar to Postman - provides API documentation and testing
 */

export interface APIEndpoint {
  id: string;
  name: string;
  description: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  path: string;
  category: string;
  requiresAuth: boolean;
  parameters?: APIParameter[];
  requestBody?: any;
  responseExample?: any;
  tags: string[];
}

export interface APIParameter {
  name: string;
  type: string;
  required: boolean;
  description: string;
  example?: any;
}

export interface APICategory {
  id: string;
  name: string;
  description: string;
  icon: string;
  endpoints: APIEndpoint[];
}

export interface SDKInfo {
  name: string;
  version: string;
  description: string;
  documentationUrl?: string;
  downloadUrl?: string;
  installationInstructions: string;
  exampleCode: string;
}

class PlatformSDKService {
  private static instance: PlatformSDKService;
  private categories: Map<string, APICategory> = new Map();
  private sdks: Map<string, SDKInfo> = new Map();

  private constructor() {
    this.initializeAPIs();
    this.initializeSDKs();
  }

  public static getInstance(): PlatformSDKService {
    if (!PlatformSDKService.instance) {
      PlatformSDKService.instance = new PlatformSDKService();
    }
    return PlatformSDKService.instance;
  }

  /**
   * Initialize API endpoints
   */
  private initializeAPIs(): void {
    // Validator APIs
    this.addCategory({
      id: 'validator',
      name: 'Validator APIs',
      description: 'APIs for validator management and network operations',
      icon: '🔐',
      endpoints: [
        {
          id: 'register-validator',
          name: 'Register Validator',
          description: 'Register as a cross-chain validator',
          method: 'POST',
          path: '/api/validators/register',
          category: 'validator',
          requiresAuth: true,
          parameters: [
            { name: 'cardanoAddress', type: 'string', required: true, description: 'Cardano wallet address' },
            { name: 'stakeAmount', type: 'number', required: true, description: 'Amount to stake' },
            { name: 'chainsToValidate', type: 'string[]', required: true, description: 'Chains to validate' },
          ],
          requestBody: {
            cardanoAddress: 'addr1...',
            stakeAmount: 10000,
            chainsToValidate: ['creative', 'cardano'],
            babelFeeToken: 'IAG',
          },
        },
        {
          id: 'get-validators',
          name: 'Get All Validators',
          description: 'Get list of all registered validators',
          method: 'GET',
          path: '/api/validators',
          category: 'validator',
          requiresAuth: false,
        },
        {
          id: 'vote-hardfork',
          name: 'Vote on Hardfork',
          description: 'Vote on a hardfork proposal',
          method: 'POST',
          path: '/api/validators/hardfork/vote',
          category: 'validator',
          requiresAuth: true,
          parameters: [
            { name: 'proposalId', type: 'string', required: true, description: 'Hardfork proposal ID' },
            { name: 'vote', type: 'string', required: true, description: 'Vote: "for" or "against"' },
          ],
        },
      ],
    });

    // Network Security APIs
    this.addCategory({
      id: 'security',
      name: 'Network Security APIs',
      description: 'APIs for network security and attack detection',
      icon: '🛡️',
      endpoints: [
        {
          id: 'get-attack-alerts',
          name: 'Get Attack Alerts',
          description: 'Get recent network attack alerts',
          method: 'GET',
          path: '/api/security/alerts',
          category: 'security',
          requiresAuth: true,
          parameters: [
            { name: 'network', type: 'string', required: false, description: 'Filter by network' },
            { name: 'limit', type: 'number', required: false, description: 'Number of alerts to return' },
          ],
        },
        {
          id: 'get-block-analysis',
          name: 'Get Block Analysis',
          description: 'Get AI analysis of a specific block',
          method: 'GET',
          path: '/api/security/blocks/:blockHeight',
          category: 'security',
          requiresAuth: true,
        },
      ],
    });

    // Daedalus APIs
    this.addCategory({
      id: 'daedalus',
      name: 'Daedalus Integration APIs',
      description: 'APIs for Daedalus wallet integration',
      icon: '💼',
      endpoints: [
        {
          id: 'connect-daedalus',
          name: 'Connect Daedalus Wallet',
          description: 'Connect Daedalus wallet to the app',
          method: 'POST',
          path: '/api/daedalus/connect',
          category: 'daedalus',
          requiresAuth: true,
          parameters: [
            { name: 'walletId', type: 'string', required: true, description: 'Daedalus wallet ID' },
            { name: 'walletName', type: 'string', required: true, description: 'Wallet name' },
            { name: 'cardanoAddress', type: 'string', required: true, description: 'Cardano address' },
          ],
        },
        {
          id: 'register-daedalus-validator',
          name: 'Register Daedalus as Validator',
          description: 'Register Daedalus wallet as validator',
          method: 'POST',
          path: '/api/daedalus/register-validator',
          category: 'daedalus',
          requiresAuth: true,
        },
      ],
    });

    // Creative AI APIs
    this.addCategory({
      id: 'creative',
      name: 'Creative AI APIs',
      description: 'APIs for Creative AI and block analysis',
      icon: '🎨',
      endpoints: [
        {
          id: 'analyze-block',
          name: 'Analyze Block with AI',
          description: 'Use AI to analyze a blockchain block',
          method: 'POST',
          path: '/api/creative/analyze-block',
          category: 'creative',
          requiresAuth: true,
          parameters: [
            { name: 'blockHeight', type: 'number', required: true, description: 'Block height to analyze' },
            { name: 'network', type: 'string', required: true, description: 'Network name' },
          ],
        },
      ],
    });
  }

  /**
   * Initialize SDKs
   */
  private initializeSDKs(): void {
    // Daedalus SDK
    this.sdks.set('daedalus', {
      name: 'Daedalus SDK',
      version: '1.0.0',
      description: 'SDK for integrating Daedalus wallet with validator functionality. Allows running wallet with your computer and having a node in the process.',
      documentationUrl: 'https://docs.example.com/daedalus-sdk',
      downloadUrl: 'https://github.com/example/daedalus-sdk',
      installationInstructions: 'npm install @platform/daedalus-sdk',
      exampleCode: `
import { DaedalusSDK } from '@platform/daedalus-sdk';

const sdk = new DaedalusSDK({
  apiKey: 'your-api-key',
  network: 'cardano'
});

// Connect wallet
const wallet = await sdk.connectWallet({
  walletId: 'wallet-id',
  walletName: 'My Wallet'
});

// Register as validator
await sdk.registerValidator({
  stakeAmount: 10000,
  chainsToValidate: ['creative', 'cardano']
});
      `.trim(),
    });

    // Validator SDK
    this.sdks.set('validator', {
      name: 'Validator SDK',
      version: '1.0.0',
      description: 'SDK for validator operations and network management',
      documentationUrl: 'https://docs.example.com/validator-sdk',
      downloadUrl: 'https://github.com/example/validator-sdk',
      installationInstructions: 'npm install @platform/validator-sdk',
      exampleCode: `
import { ValidatorSDK } from '@platform/validator-sdk';

const sdk = new ValidatorSDK({
  apiKey: 'your-api-key'
});

// Register as validator
await sdk.register({
  cardanoAddress: 'addr1...',
  stakeAmount: 10000,
  chainsToValidate: ['creative']
});

// Vote on hardfork
await sdk.voteOnHardfork({
  proposalId: 'hardfork-123',
  vote: 'for'
});
      `.trim(),
    });
  }

  /**
   * Add API category
   */
  private addCategory(category: APICategory): void {
    this.categories.set(category.id, category);
  }

  /**
   * Get all API categories
   */
  getAllCategories(): APICategory[] {
    return Array.from(this.categories.values());
  }

  /**
   * Get category by ID
   */
  getCategory(categoryId: string): APICategory | null {
    return this.categories.get(categoryId) || null;
  }

  /**
   * Get all SDKs
   */
  getAllSDKs(): SDKInfo[] {
    return Array.from(this.sdks.values());
  }

  /**
   * Get SDK by name
   */
  getSDK(name: string): SDKInfo | null {
    return this.sdks.get(name.toLowerCase()) || null;
  }

  /**
   * Search APIs
   */
  searchAPIs(query: string): APIEndpoint[] {
    const results: APIEndpoint[] = [];
    const lowerQuery = query.toLowerCase();

    this.categories.forEach(category => {
      category.endpoints.forEach(endpoint => {
        if (
          endpoint.name.toLowerCase().includes(lowerQuery) ||
          endpoint.description.toLowerCase().includes(lowerQuery) ||
          endpoint.path.toLowerCase().includes(lowerQuery) ||
          endpoint.tags.some(tag => tag.toLowerCase().includes(lowerQuery))
        ) {
          results.push(endpoint);
        }
      });
    });

    return results;
  }
}

export default PlatformSDKService.getInstance();


