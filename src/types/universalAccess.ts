/**
 * Universal Access Types
 * On-chain, user-owned access control system with 0 fees
 * Supports: EV, Door, Safe, TV, Watch, Card, and any custom access type
 */

export type AccessDeviceType = 'phone' | 'ring' | 'glasses' | 'card' | 'watch';
export type AccessType = 'ev_charging' | 'door' | 'safe' | 'tv' | 'watch' | 'custom';
export type OAuthProvider = 'google' | 'apple' | 'microsoft' | 'discord' | 'github' | string;

export interface UniversalAccessCard {
  // On-Chain NFT
  // ADA+IAG is first for security, ERG+IAG is speed
  nftId: string;
  policyId: string;
  walletAddress: string;
  chain: 'ergo' | 'cardano'; // Cardano (ADA+IAG) for security, ERGO (ERG+IAG) for speed
  
  // Physical Device Support
  deviceType: AccessDeviceType;
  deviceId: string; // Unique device identifier
  
  // Device Capabilities
  capabilities: {
    nfc: boolean;
    rfid: boolean;
    qr: boolean;
    bluetooth: boolean;
    biometric: boolean;
  };
  
  // Access Rights (User-Deployed)
  accessLevel: {
    deployedBy: string; // User ID who deployed
    deployedAt: Date;
    accessTypes: AccessType[];
    permissions: AccessPermissions;
    expiry?: Date;
    maxUses?: number;
    currentUses: number;
  };
  
  // OAuth Multi-Provider Consensus
  // OAuth is tied to the product most of the time, but people can make their own with the device
  // Similar to storing your seedphrase on the device
  oauthRequirement: {
    providers: OAuthProvider[];
    requiredCount: number; // e.g., 2 out of 3
    consensusMethod: 'majority' | 'all' | 'any';
    fallbackEnabled: boolean;
    deviceBased?: boolean; // Device-based OAuth (like seedphrase storage)
    deviceOAuthData?: string; // Encrypted OAuth data stored on device
  };
  
  // Mobile Wallet Integration
  mobileWallet: {
    applePay?: {
      added: boolean;
      passId?: string;
      addedAt?: Date;
    };
    googlePay?: {
      added: boolean;
      passId?: string;
      addedAt?: Date;
    };
  };
  
  // Metadata
  metadata: {
    name: string;
    description?: string;
    imageUrl?: string;
    customData?: Record<string, any>;
  };
  
  // On-Chain Proof
  transactionHash: string;
  backupTxHash?: string; // Cardano backup
  mintedAt: Date;
}

export interface AccessPermissions {
  // Allowed Users (by wallet address or user ID)
  allowedUsers: string[];
  
  // Access Type Specific Permissions
  evCharging?: {
    allowedPorts: string[];
    maxKwh?: number;
    pricePerKwh?: number;
  };
  
  doorAccess?: {
    timeRestrictions?: {
      start: string; // HH:mm
      end: string; // HH:mm
      days: number[]; // 0-6 (Sunday-Saturday)
    };
    biometricRequired?: boolean;
  };
  
  safeAccess?: {
    timeRestrictions?: {
      start: string;
      end: string;
      days: number[];
    };
    maxValue?: number; // Maximum value that can be accessed
  };
  
  tvAccess?: {
    contentRestrictions?: string[];
    timeRestrictions?: {
      start: string;
      end: string;
    };
  };
  
  watchAccess?: {
    features: string[];
    syncData: boolean;
  };
  
  custom?: Record<string, any>;
}

export interface AccessDeployment {
  accessCardId: string;
  accessType: AccessType;
  deployedBy: string;
  permissions: AccessPermissions;
  oauthRequirement: {
    providers: OAuthProvider[];
    requiredCount: number;
  };
  transactionHash: string;
  deployedAt: Date;
}

export interface AccessVerification {
  verified: boolean;
  accessCard: UniversalAccessCard;
  oauthConsensus: {
    verified: boolean;
    providers: Array<{
      provider: OAuthProvider;
      verified: boolean;
      timestamp: Date;
    }>;
    consensusReached: boolean;
  };
  permissions: {
    allowed: boolean;
    reason?: string;
    restrictions?: string[];
  };
  qpReward?: {
    amount: number;
    reason: string;
  };
  timestamp: Date;
}

export interface QPReward {
  userId: string;
  accessType: AccessType;
  action: 'used' | 'provided' | 'deployed';
  amount: number;
  reason: string;
  timestamp: Date;
  transactionHash?: string;
}

export interface AccessUsage {
  id: string;
  accessCardId: string;
  userId: string;
  accessType: AccessType;
  deviceType: AccessDeviceType;
  verified: boolean;
  oauthProviders: OAuthProvider[];
  qpEarned: number;
  timestamp: Date;
  metadata?: Record<string, any>;
}

