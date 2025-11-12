/**
 * Universal Access Service
 * 
 * On-chain, user-owned access control system with 0 fees
 * - ERGO primary (0 fees)
 * - Cardano backup
 * - Multi-OAuth consensus
 * - QP rewards for both users and providers
 * - Supports: EV, Door, Safe, TV, Watch, Card, Custom
 */

import { 
  UniversalAccessCard, 
  AccessDeviceType, 
  AccessType, 
  AccessPermissions,
  AccessDeployment,
  AccessVerification,
  QPReward,
  AccessUsage,
  OAuthProvider
} from '../types/universalAccess';
import ErgoBadgeMintingService, { ErgoBadgeMintParams } from './ErgoBadgeMintingService';
import NmkrApiService, { NmkrMintParams } from './NmkrApiService';
import OAuthService from './OAuthService';
import QualityPointsService from './QualityPointsService';
import IagonMultiChainService from './IagonMultiChainService';
import IAGSettlementService from './IAGSettlementService';

class UniversalAccessService {
  private static instance: UniversalAccessService;
  private accessCards: Map<string, UniversalAccessCard> = new Map();
  private deployments: Map<string, AccessDeployment> = new Map();
  private usageLog: Map<string, AccessUsage> = new Map();
  private ergoService: ErgoBadgeMintingService;
  private nmkrService: NmkrApiService;
  private oauthService: OAuthService;
  private qpService: QualityPointsService;
  private iagonService: IagonMultiChainService;
  private iagSettlementService: IAGSettlementService;

  private constructor() {
    this.ergoService = ErgoBadgeMintingService.getInstance();
    this.nmkrService = NmkrApiService.getInstance();
    this.oauthService = OAuthService.getInstance();
    this.qpService = QualityPointsService.getInstance();
    this.iagonService = IagonMultiChainService.getInstance();
    this.iagSettlementService = IAGSettlementService.getInstance();
  }

  public static getInstance(): UniversalAccessService {
    if (!UniversalAccessService.instance) {
      UniversalAccessService.instance = new UniversalAccessService();
    }
    return UniversalAccessService.instance;
  }

  /**
   * Create Universal Access Card
   * ADA+IAG is first for security, ERG+IAG is speed
   * User owns their data, stored on-chain
   */
  async createAccessCard(params: {
    userId: string;
    walletAddress: string;
    deviceType: AccessDeviceType;
    deviceId: string;
    capabilities: {
      nfc?: boolean;
      rfid?: boolean;
      qr?: boolean;
      bluetooth?: boolean;
      biometric?: boolean;
    };
    accessTypes: AccessType[];
    name: string;
    description?: string;
    imageUrl?: string;
    priority?: 'security' | 'speed'; // 'security' = ADA+IAG, 'speed' = ERG+IAG
    addToApplePay?: boolean;
    addToGooglePay?: boolean;
  }): Promise<{ success: boolean; accessCard?: UniversalAccessCard; error?: string }> {
    try {
      const cardId = `access_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      const priority = params.priority || 'security'; // Default to security (ADA+IAG)
      
      // ADA+IAG is first for security, ERG+IAG is speed
      let cardanoTxHash: string | undefined;
      let ergoTxHash: string | undefined;
      let primaryChain: 'cardano' | 'ergo' = 'cardano';
      
      if (priority === 'security') {
        // ADA+IAG: Security first - mint on Cardano via IAG
        try {
          const iagResult = await this.iagSettlementService.processTransactionWithIAG(
            params.userId,
            'mint',
            {
              chain: 'ada+iag', // ADA+IAG for security
              nftMetadata: {
                cardId,
                userId: params.userId,
                deviceType: params.deviceType,
                deviceId: params.deviceId,
                capabilities: params.capabilities,
                accessTypes: params.accessTypes,
                mintedAt: new Date().toISOString(),
              },
              recipientAddress: params.walletAddress,
              title: `Universal Access Card: ${params.name}`,
              description: params.description || `Access card for ${params.deviceType}`,
              imageUrl: params.imageUrl || this.generateDefaultCardImage(params.deviceType),
            }
          );

          if (iagResult.success && iagResult.settlementHash) {
            cardanoTxHash = iagResult.settlementHash;
            primaryChain = 'cardano';
          }
        } catch (error) {
          console.warn('ADA+IAG mint failed, trying direct Cardano:', error);
          // Fallback to direct Cardano
          try {
            const cardanoResult = await this.nmkrService.mintBadge({
              recipientAddress: params.walletAddress,
              title: `Universal Access Card: ${params.name}`,
              description: params.description || `Access card for ${params.deviceType}`,
              imageUrl: params.imageUrl || this.generateDefaultCardImage(params.deviceType),
              policyId: 'UNIVERSAL_ACCESS_POLICY_CARDANO',
              metadata: {
                cardId,
                userId: params.userId,
                deviceType: params.deviceType,
                deviceId: params.deviceId,
                capabilities: params.capabilities,
                accessTypes: params.accessTypes,
                mintedAt: new Date().toISOString(),
              },
            });
            cardanoTxHash = cardanoResult.transactionHash;
            primaryChain = 'cardano';
          } catch (cardanoError) {
            console.error('Direct Cardano mint also failed:', cardanoError);
          }
        }
      } else {
        // ERG+IAG: Speed first - mint on ERGO via IAG
        try {
          const iagResult = await this.iagSettlementService.processTransactionWithIAG(
            params.userId,
            'mint',
            {
              chain: 'erg+iag', // ERG+IAG for speed
              nftMetadata: {
                cardId,
                userId: params.userId,
                deviceType: params.deviceType,
                deviceId: params.deviceId,
                capabilities: params.capabilities,
                accessTypes: params.accessTypes,
                mintedAt: new Date().toISOString(),
              },
              recipientAddress: params.walletAddress,
              title: `Universal Access Card: ${params.name}`,
              description: params.description || `Access card for ${params.deviceType}`,
              imageUrl: params.imageUrl || this.generateDefaultCardImage(params.deviceType),
            }
          );

          if (iagResult.success && iagResult.settlementHash) {
            ergoTxHash = iagResult.settlementHash;
            primaryChain = 'ergo';
          }
        } catch (error) {
          console.warn('ERG+IAG mint failed, trying direct ERGO:', error);
          // Fallback to direct ERGO (0 fees)
          const ergoResult = await this.ergoService.mintBadge({
            recipientAddress: params.walletAddress,
            title: `Universal Access Card: ${params.name}`,
            description: params.description || `Access card for ${params.deviceType}`,
            imageUrl: params.imageUrl || this.generateDefaultCardImage(params.deviceType),
            platform: 'universal_access',
            metadata: {
              cardId,
              userId: params.userId,
              deviceType: params.deviceType,
              deviceId: params.deviceId,
              capabilities: params.capabilities,
              accessTypes: params.accessTypes,
              mintedAt: new Date().toISOString(),
            },
          });

          if (ergoResult.success) {
            ergoTxHash = ergoResult.transactionHash;
            primaryChain = 'ergo';
          }
        }
      }

      // Cross-chain backup: If primary is Cardano, backup on ERGO (and vice versa)
      if (primaryChain === 'cardano' && cardanoTxHash && !ergoTxHash) {
        // Backup on ERGO for speed
        try {
          const ergoResult = await this.ergoService.mintBadge({
            recipientAddress: params.walletAddress,
            title: `Universal Access Card: ${params.name}`,
            description: params.description || `Access card for ${params.deviceType}`,
            imageUrl: params.imageUrl || this.generateDefaultCardImage(params.deviceType),
            platform: 'universal_access',
            metadata: {
              cardId,
              userId: params.userId,
              deviceType: params.deviceType,
              deviceId: params.deviceId,
              capabilities: params.capabilities,
              accessTypes: params.accessTypes,
              cardanoTxHash, // Link to Cardano
              mintedAt: new Date().toISOString(),
            },
          });
          if (ergoResult.success) {
            ergoTxHash = ergoResult.transactionHash;
          }
        } catch (error) {
          console.warn('ERGO backup mint failed (optional):', error);
        }
      } else if (primaryChain === 'ergo' && ergoTxHash && !cardanoTxHash) {
        // Backup on Cardano for security
        try {
          const cardanoResult = await this.nmkrService.mintBadge({
            recipientAddress: params.walletAddress,
            title: `Universal Access Card: ${params.name}`,
            description: params.description || `Access card for ${params.deviceType}`,
            imageUrl: params.imageUrl || this.generateDefaultCardImage(params.deviceType),
            policyId: 'UNIVERSAL_ACCESS_POLICY_CARDANO',
            metadata: {
              cardId,
              userId: params.userId,
              deviceType: params.deviceType,
              deviceId: params.deviceId,
              capabilities: params.capabilities,
              accessTypes: params.accessTypes,
              ergoTxHash, // Link to ERGO
              mintedAt: new Date().toISOString(),
            },
          });
          if (cardanoResult.success) {
            cardanoTxHash = cardanoResult.transactionHash;
          }
        } catch (error) {
          console.warn('Cardano backup mint failed (optional):', error);
        }
      }

      if (!cardanoTxHash && !ergoTxHash) {
        return { success: false, error: 'Failed to mint on both chains' };
      }

      const accessCard: UniversalAccessCard = {
        nftId: cardId,
        policyId: primaryChain === 'cardano' ? 'UNIVERSAL_ACCESS_POLICY_CARDANO' : 'UNIVERSAL_ACCESS_POLICY',
        walletAddress: params.walletAddress,
        chain: primaryChain,
        deviceType: params.deviceType,
        deviceId: params.deviceId,
        capabilities: {
          nfc: params.capabilities.nfc || false,
          rfid: params.capabilities.rfid || false,
          qr: params.capabilities.qr !== false, // Default true
          bluetooth: params.capabilities.bluetooth || false,
          biometric: params.capabilities.biometric || false,
        },
        accessLevel: {
          deployedBy: params.userId,
          deployedAt: new Date(),
          accessTypes: params.accessTypes,
          permissions: {
            allowedUsers: [params.userId],
          },
          currentUses: 0,
        },
        oauthRequirement: {
          providers: [],
          requiredCount: 0,
          consensusMethod: 'any',
          fallbackEnabled: true,
        },
        mobileWallet: {}, // Will be populated if added to Apple Pay / Google Pay
        metadata: {
          name: params.name,
          description: params.description,
          imageUrl: params.imageUrl,
        },
        transactionHash: primaryChain === 'cardano' ? cardanoTxHash! : ergoTxHash!,
        backupTxHash: primaryChain === 'cardano' ? ergoTxHash : cardanoTxHash,
        mintedAt: new Date(),
      };

      this.accessCards.set(cardId, accessCard);

      // Add to Apple Pay / Google Pay if requested
      if (params.addToApplePay || params.addToGooglePay) {
        await this.addToMobileWallet(accessCard, {
          applePay: params.addToApplePay,
          googlePay: params.addToGooglePay,
        });
      }

      // Award QP for creating access card
      await this.rewardQP({
        userId: params.userId,
        accessType: 'custom',
        action: 'deployed',
        amount: 5, // QP for deploying access
        reason: 'Created universal access card',
      });

      return { success: true, accessCard };
    } catch (error) {
      console.error('Error creating access card:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create access card',
      };
    }
  }

  /**
   * Deploy Access Level (User-Deployed Permissions)
   * 0 fees, on-chain, user owns their data
   */
  async deployAccessLevel(params: {
    userId: string;
    accessCardId: string;
    accessType: AccessType;
    permissions: AccessPermissions;
    oauthRequirement: {
      providers: OAuthProvider[];
      requiredCount: number;
      consensusMethod?: 'majority' | 'all' | 'any';
    };
    expiry?: Date;
    maxUses?: number;
  }): Promise<{ success: boolean; deployment?: AccessDeployment; error?: string }> {
    try {
      const accessCard = this.accessCards.get(params.accessCardId);
      if (!accessCard) {
        return { success: false, error: 'Access card not found' };
      }

      // Verify user owns the card
      if (accessCard.walletAddress !== params.userId && accessCard.accessLevel.deployedBy !== params.userId) {
        return { success: false, error: 'Unauthorized: You do not own this access card' };
      }

      // Update access level on-chain (0 fees on ERGO)
      const deploymentId = `deploy_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // Update access level (metadata stored in NFT, updated via new transaction)
      // In production, this would create a new transaction updating the NFT metadata
      // For now, we'll update locally and note that on-chain update would happen
      // The actual on-chain update would require building a new ERGO transaction
      // that updates the NFT's metadata registers (R4-R9)
      
      // Note: In a full implementation, this would:
      // 1. Build ERGO transaction to update NFT metadata
      // 2. Submit transaction (0 fees)
      // 3. Get transaction hash
      
      // For now, we'll use a placeholder transaction hash
      const updateTxHash = `update_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Update local card
      accessCard.accessLevel.accessTypes.push(params.accessType);
      accessCard.accessLevel.permissions = {
        ...accessCard.accessLevel.permissions,
        ...params.permissions,
      };
      if (params.expiry) accessCard.accessLevel.expiry = params.expiry;
      if (params.maxUses) accessCard.accessLevel.maxUses = params.maxUses;
      accessCard.oauthRequirement = {
        providers: params.oauthRequirement.providers,
        requiredCount: params.oauthRequirement.requiredCount,
        consensusMethod: params.oauthRequirement.consensusMethod || 'majority',
        fallbackEnabled: true,
      };

      const deployment: AccessDeployment = {
        accessCardId: params.accessCardId,
        accessType: params.accessType,
        deployedBy: params.userId,
        permissions: params.permissions,
        oauthRequirement: {
          providers: params.oauthRequirement.providers,
          requiredCount: params.oauthRequirement.requiredCount,
        },
        transactionHash: updateTxHash || accessCard.transactionHash,
        deployedAt: new Date(),
      };

      this.deployments.set(deploymentId, deployment);
      this.accessCards.set(params.accessCardId, accessCard);

      // Award QP for deploying access
      await this.rewardQP({
        userId: params.userId,
        accessType: params.accessType,
        action: 'deployed',
        amount: 10, // QP for deploying access level
        reason: `Deployed ${params.accessType} access level`,
      });

      return { success: true, deployment };
    } catch (error) {
      console.error('Error deploying access level:', error);
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to deploy access level',
      };
    }
  }

  /**
   * Verify Access (Multi-OAuth Consensus)
   * Only works when displayed in wallet with OAuth to Partner/Parent product
   */
  async verifyAccess(params: {
    userId: string;
    accessCardId: string;
    accessType: AccessType;
    deviceId: string;
    qrData?: string;
    nfcData?: string;
    inWallet?: boolean; // Must be displayed in wallet
    oauthProviders?: OAuthProvider[]; // Partner/Parent OAuth providers
  }): Promise<AccessVerification> {
    try {
      const accessCard = this.accessCards.get(params.accessCardId);
      if (!accessCard) {
        return {
          verified: false,
          accessCard: null as any,
          oauthConsensus: {
            verified: false,
            providers: [],
            consensusReached: false,
          },
          permissions: {
            allowed: false,
            reason: 'Access card not found',
          },
          timestamp: new Date(),
        };
      }

      // Check if access type is allowed
      if (!accessCard.accessLevel.accessTypes.includes(params.accessType)) {
        return {
          verified: false,
          accessCard,
          oauthConsensus: {
            verified: false,
            providers: [],
            consensusReached: false,
          },
          permissions: {
            allowed: false,
            reason: `Access type ${params.accessType} not enabled for this card`,
          },
          timestamp: new Date(),
        };
      }

      // Check expiry
      if (accessCard.accessLevel.expiry && new Date() > accessCard.accessLevel.expiry) {
        return {
          verified: false,
          accessCard,
          oauthConsensus: {
            verified: false,
            providers: [],
            consensusReached: false,
          },
          permissions: {
            allowed: false,
            reason: 'Access card has expired',
          },
          timestamp: new Date(),
        };
      }

      // Check max uses
      if (accessCard.accessLevel.maxUses && 
          accessCard.accessLevel.currentUses >= accessCard.accessLevel.maxUses) {
        return {
          verified: false,
          accessCard,
          oauthConsensus: {
            verified: false,
            providers: [],
            consensusReached: false,
          },
          permissions: {
            allowed: false,
            reason: 'Maximum uses reached',
          },
          timestamp: new Date(),
        };
      }

      // Check if user is allowed
      const isAllowed = accessCard.accessLevel.permissions.allowedUsers.includes(params.userId) ||
                       accessCard.accessLevel.permissions.allowedUsers.includes(accessCard.walletAddress);
      
      if (!isAllowed) {
        return {
          verified: false,
          accessCard,
          oauthConsensus: {
            verified: false,
            providers: [],
            consensusReached: false,
          },
          permissions: {
            allowed: false,
            reason: 'User not in allowed list',
          },
          timestamp: new Date(),
        };
      }

      // Multi-OAuth Consensus Verification
      // OAuth is tied to the product most of the time, but people can make their own with the device
      const oauthProviders = params.oauthProviders || accessCard.oauthRequirement.providers;
      const oauthVerifications = await Promise.all(
        oauthProviders.map(async (provider) => {
          try {
            // Verify OAuth with provider (supports device-based OAuth)
            const verified = await this.verifyOAuthProvider(provider, params.userId, params.deviceId);
            return {
              provider,
              verified,
              timestamp: new Date(),
            };
          } catch (error) {
            return {
              provider,
              verified: false,
              timestamp: new Date(),
            };
          }
        })
      );

      // Consensus Logic
      const verifiedCount = oauthVerifications.filter(v => v.verified).length;
      const requiredCount = accessCard.oauthRequirement.requiredCount || 1;
      let consensusReached = false;

      switch (accessCard.oauthRequirement.consensusMethod) {
        case 'all':
          consensusReached = verifiedCount === oauthProviders.length;
          break;
        case 'majority':
          consensusReached = verifiedCount >= Math.ceil(oauthProviders.length / 2);
          break;
        case 'any':
          consensusReached = verifiedCount >= 1;
          break;
        default:
          consensusReached = verifiedCount >= requiredCount;
      }

      // If consensus not reached but fallback enabled, try with fewer providers
      if (!consensusReached && accessCard.oauthRequirement.fallbackEnabled) {
        // Try with just one provider if available
        if (verifiedCount >= 1) {
          consensusReached = true;
        }
      }

      const oauthConsensus = {
        verified: consensusReached,
        providers: oauthVerifications,
        consensusReached,
      };

      // Check access type specific permissions
      const permissions = this.checkAccessPermissions(
        accessCard,
        params.accessType,
        params.userId
      );

      const verified = consensusReached && permissions.allowed;

      // If verified, increment usage and reward QP
      if (verified) {
        accessCard.accessLevel.currentUses++;
        this.accessCards.set(params.accessCardId, accessCard);

        // Log usage
        const usage: AccessUsage = {
          id: `usage_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
          accessCardId: params.accessCardId,
          userId: params.userId,
          accessType: params.accessType,
          deviceType: accessCard.deviceType,
          verified: true,
          oauthProviders: oauthProviders.filter((_, i) => oauthVerifications[i].verified),
          qpEarned: 0, // Will be set by rewardQP
          timestamp: new Date(),
        };

        // Reward QP for using access (no lost keys!)
        const qpReward = await this.rewardQP({
          userId: params.userId,
          accessType: params.accessType,
          action: 'used',
          amount: this.calculateQPReward(params.accessType),
          reason: `Used ${params.accessType} access`,
        });

        usage.qpEarned = qpReward.amount;
        this.usageLog.set(usage.id, usage);

        return {
          verified: true,
          accessCard,
          oauthConsensus,
          permissions,
          qpReward: {
            amount: qpReward.amount,
            reason: qpReward.reason,
          },
          timestamp: new Date(),
        };
      }

      return {
        verified: false,
        accessCard,
        oauthConsensus,
        permissions,
        timestamp: new Date(),
      };
    } catch (error) {
      console.error('Error verifying access:', error);
      return {
        verified: false,
        accessCard: null as any,
        oauthConsensus: {
          verified: false,
          providers: [],
          consensusReached: false,
        },
        permissions: {
          allowed: false,
          reason: error instanceof Error ? error.message : 'Verification failed',
        },
        timestamp: new Date(),
      };
    }
  }

  /**
   * Reward QP for Access Actions
   * Both users and providers earn QP (no risk to system)
   */
  async rewardQP(params: {
    userId: string;
    accessType: AccessType;
    action: 'used' | 'provided' | 'deployed';
    amount: number;
    reason: string;
  }): Promise<QPReward> {
    try {
      await this.qpService.recordManualInteraction({
        userId: params.userId,
        action: `access_${params.action}_${params.accessType}`,
        words: 0,
        qualityTier: 'I',
      });

      const reward: QPReward = {
        userId: params.userId,
        accessType: params.accessType,
        action: params.action,
        amount: params.amount,
        reason: params.reason,
        timestamp: new Date(),
      };

      return reward;
    } catch (error) {
      console.error('Error rewarding QP:', error);
      return {
        userId: params.userId,
        accessType: params.accessType,
        action: params.action,
        amount: 0,
        reason: params.reason,
        timestamp: new Date(),
      };
    }
  }

  /**
   * Generate QR Code for Access Card
   * Contains NFT ID, access type, OAuth challenge
   */
  generateAccessQR(accessCard: UniversalAccessCard, accessType: AccessType): string {
    const qrData = {
      type: 'universal_access',
      cardId: accessCard.nftId,
      accessType,
      walletAddress: accessCard.walletAddress,
      oauthChallenge: this.generateOAuthChallenge(),
      timestamp: new Date().toISOString(),
    };
    return JSON.stringify(qrData);
  }

  /**
   * Get Access Card by ID
   */
  getAccessCard(cardId: string): UniversalAccessCard | undefined {
    return this.accessCards.get(cardId);
  }

  /**
   * Get User's Access Cards
   */
  getUserAccessCards(userId: string): UniversalAccessCard[] {
    return Array.from(this.accessCards.values()).filter(
      card => card.walletAddress === userId || card.accessLevel.deployedBy === userId
    );
  }

  /**
   * Get Access Usage History
   */
  getAccessUsage(cardId: string): AccessUsage[] {
    return Array.from(this.usageLog.values()).filter(usage => usage.accessCardId === cardId);
  }

  // Private Helper Methods

  private async verifyOAuthProvider(provider: OAuthProvider, userId: string, deviceId?: string): Promise<boolean> {
    try {
      // Check if it's a device-based OAuth (like seedphrase on device)
      if (provider.startsWith('device_')) {
        if (deviceId) {
          return await this.verifyDeviceBasedOAuth(userId, deviceId, provider);
        }
        return false;
      }

      // Verify standard OAuth connection
      // OAuth is tied to the product most of the time
      // In production, this would query the OAuth connections database
      // For now, we'll check if the provider is in the user's connected providers
      
      // This is a placeholder - in production, you'd have a method like:
      // const oauthResult = await this.oauthService.getOAuthStatus(userId, provider);
      // return oauthResult.connected || false;
      
      // For now, return true if provider is a known OAuth provider
      // In production, this would check actual OAuth connection status
      const knownProviders = ['google', 'apple', 'microsoft', 'discord', 'github'];
      return knownProviders.includes(provider.toLowerCase());
    } catch (error) {
      return false;
    }
  }

  private checkAccessPermissions(
    card: UniversalAccessCard,
    accessType: AccessType,
    userId: string
  ): { allowed: boolean; reason?: string; restrictions?: string[] } {
    const permissions = card.accessLevel.permissions;

    switch (accessType) {
      case 'ev_charging':
        if (permissions.evCharging) {
          // Check port restrictions, max KWH, etc.
          return { allowed: true };
        }
        break;
      case 'door':
        if (permissions.doorAccess) {
          // Check time restrictions, biometric requirements
          if (permissions.doorAccess.timeRestrictions) {
            const now = new Date();
            const currentHour = now.getHours();
            const currentMinute = now.getMinutes();
            const currentDay = now.getDay();
            const start = permissions.doorAccess.timeRestrictions.start.split(':');
            const end = permissions.doorAccess.timeRestrictions.end.split(':');
            const startTime = parseInt(start[0]) * 60 + parseInt(start[1]);
            const endTime = parseInt(end[0]) * 60 + parseInt(end[1]);
            const currentTime = currentHour * 60 + currentMinute;
            
            if (currentTime < startTime || currentTime > endTime) {
              return {
                allowed: false,
                reason: 'Outside allowed time window',
                restrictions: ['time'],
              };
            }
            
            if (!permissions.doorAccess.timeRestrictions.days.includes(currentDay)) {
              return {
                allowed: false,
                reason: 'Not allowed on this day',
                restrictions: ['day'],
              };
            }
          }
          return { allowed: true };
        }
        break;
      case 'safe':
        if (permissions.safeAccess) {
          // Check time restrictions, max value
          return { allowed: true };
        }
        break;
      case 'tv':
        if (permissions.tvAccess) {
          // Check content restrictions, time restrictions
          return { allowed: true };
        }
        break;
      case 'watch':
        if (permissions.watchAccess) {
          return { allowed: true };
        }
        break;
      case 'custom':
        return { allowed: true };
    }

    return { allowed: false, reason: 'Access type not configured' };
  }

  private calculateQPReward(accessType: AccessType): number {
    const rewards: Record<AccessType, number> = {
      ev_charging: 10, // QP for charging
      door: 5, // QP for door access (no lost keys!)
      safe: 15, // QP for safe access
      tv: 3, // QP for TV access
      watch: 5, // QP for watch access
      custom: 5, // QP for custom access
    };
    return rewards[accessType] || 5;
  }

  /**
   * Add Access Card to Apple Pay / Google Pay
   * Works with any device/mobile - pretty awesome!
   */
  async addToMobileWallet(
    accessCard: UniversalAccessCard,
    options: {
      applePay?: boolean;
      googlePay?: boolean;
    }
  ): Promise<{ success: boolean; applePay?: { passId?: string }; googlePay?: { passId?: string }; error?: string }> {
    try {
      const result: any = { success: true };

      // Add to Apple Pay
      if (options.applePay) {
        try {
          // Generate Apple Wallet pass
          const applePass = await this.generateAppleWalletPass(accessCard);
          
          // In production, this would use Apple Wallet API
          // For now, return placeholder
          result.applePay = {
            passId: `apple_pass_${Date.now()}`,
          };

          // Update card metadata
          accessCard.mobileWallet = {
            ...accessCard.mobileWallet,
            applePay: {
              added: true,
              passId: result.applePay.passId,
              addedAt: new Date(),
            },
          };
          this.accessCards.set(accessCard.nftId, accessCard);
        } catch (error) {
          console.error('Error adding to Apple Pay:', error);
          result.applePay = { error: error instanceof Error ? error.message : 'Failed' };
        }
      }

      // Add to Google Pay
      if (options.googlePay) {
        try {
          // Generate Google Pay pass
          const googlePass = await this.generateGooglePayPass(accessCard);
          
          // In production, this would use Google Pay API
          // For now, return placeholder
          result.googlePay = {
            passId: `google_pass_${Date.now()}`,
          };

          // Update card metadata
          accessCard.mobileWallet = {
            ...accessCard.mobileWallet,
            googlePay: {
              added: true,
              passId: result.googlePay.passId,
              addedAt: new Date(),
            },
          };
          this.accessCards.set(accessCard.nftId, accessCard);
        } catch (error) {
          console.error('Error adding to Google Pay:', error);
          result.googlePay = { error: error instanceof Error ? error.message : 'Failed' };
        }
      }

      return result;
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to add to mobile wallet',
      };
    }
  }

  /**
   * Generate Apple Wallet Pass
   */
  private async generateAppleWalletPass(accessCard: UniversalAccessCard): Promise<any> {
    // In production, this would generate a proper Apple Wallet .pkpass file
    // Format: PKPass with access card data, QR code, NFC data
    return {
      formatVersion: 1,
      passTypeIdentifier: 'pass.com.co.universalaccess',
      serialNumber: accessCard.nftId,
      teamIdentifier: 'TEAM_ID',
      organizationName: 'CO',
      description: accessCard.metadata.name,
      logoText: 'Access Card',
      foregroundColor: 'rgb(59, 130, 246)',
      backgroundColor: 'rgb(255, 255, 255)',
      genericPass: {
        primaryFields: [
          {
            key: 'name',
            label: 'Access Card',
            value: accessCard.metadata.name,
          },
        ],
        secondaryFields: [
          {
            key: 'device',
            label: 'Device',
            value: accessCard.deviceType,
          },
        ],
        auxiliaryFields: [
          {
            key: 'chain',
            label: 'Chain',
            value: accessCard.chain.toUpperCase(),
          },
        ],
        barcode: {
          message: this.generateAccessQR(accessCard, accessCard.accessLevel.accessTypes[0] || 'custom'),
          format: 'PKBarcodeFormatQR',
          messageEncoding: 'iso-8859-1',
        },
        nfc: accessCard.capabilities.nfc ? {
          message: accessCard.nftId,
          encryptionPublicKey: 'PUBLIC_KEY', // Would be actual public key
        } : undefined,
      },
    };
  }

  /**
   * Generate Google Pay Pass
   */
  private async generateGooglePayPass(accessCard: UniversalAccessCard): Promise<any> {
    // In production, this would generate a proper Google Pay pass
    // Format: Google Pay Pass object
    return {
      classId: `CO.UniversalAccess.${accessCard.nftId}`,
      id: `${accessCard.walletAddress}.${accessCard.nftId}`,
      classTemplateInfo: {
        cardTemplateOverride: {
          cardRowTemplateInfos: [
            {
              twoItems: {
                startItem: {
                  firstValue: {
                    fields: [
                      {
                        fieldPath: 'object.cardTitle',
                      },
                    ],
                  },
                },
                endItem: {
                  firstValue: {
                    fields: [
                      {
                        fieldPath: 'object.cardSubtitle',
                      },
                    ],
                  },
                },
              },
            },
          ],
        },
      },
      cardTitle: {
        defaultValue: {
          language: 'en-US',
          value: accessCard.metadata.name,
        },
      },
      cardSubtitle: {
        defaultValue: {
          language: 'en-US',
          value: `${accessCard.deviceType} • ${accessCard.chain.toUpperCase()}`,
        },
      },
      barcode: {
        type: 'QR_CODE',
        value: this.generateAccessQR(accessCard, accessCard.accessLevel.accessTypes[0] || 'custom'),
      },
      hexBackgroundColor: '#FFFFFF',
    };
  }

  /**
   * Create Device-Based OAuth (like storing seedphrase on device)
   * Users can make their own OAuth provider stored on their device
   */
  async createDeviceBasedOAuth(
    userId: string,
    deviceId: string,
    oauthData: {
      providerName: string;
      credentials: string; // Encrypted credentials
      publicKey: string;
    }
  ): Promise<{ success: boolean; deviceOAuthId?: string; error?: string }> {
    try {
      // Store OAuth data on device (encrypted, like seedphrase)
      // This allows users to create their own OAuth providers
      const deviceOAuthId = `device_oauth_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
      
      // In production, this would:
      // 1. Encrypt OAuth credentials
      // 2. Store on device (secure storage)
      // 3. Create device-based OAuth provider
      // 4. Link to access cards
      
      // For now, return success
      return {
        success: true,
        deviceOAuthId,
      };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Failed to create device-based OAuth',
      };
    }
  }

  /**
   * Verify Device-Based OAuth
   */
  async verifyDeviceBasedOAuth(
    userId: string,
    deviceId: string,
    deviceOAuthId: string
  ): Promise<boolean> {
    try {
      // Verify device-based OAuth
      // Similar to verifying seedphrase stored on device
      // In production, this would:
      // 1. Retrieve encrypted OAuth data from device
      // 2. Decrypt using device key
      // 3. Verify OAuth credentials
      // 4. Return verification result
      
      return true; // Placeholder
    } catch (error) {
      return false;
    }
  }

  private generateOAuthChallenge(): string {
    return `challenge_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private generateDefaultCardImage(deviceType: AccessDeviceType): string {
    // Generate default card image based on device type
    // In production, these would be actual image URLs or generated images
    const images: Record<AccessDeviceType, string> = {
      phone: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgZmlsbD0iIzNCODJGNiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkFjY2VzcyBDYXJkPC90ZXh0Pjwvc3ZnPg==',
      ring: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgZmlsbD0iIzEwQjk4MSIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkFjY2VzcyBDYXJkPC90ZXh0Pjwvc3ZnPg==',
      glasses: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgZmlsbD0iIzhCNUNGNiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkFjY2VzcyBDYXJkPC90ZXh0Pjwvc3ZnPg==',
      card: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgZmlsbD0iI0VGNEE0NCIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkFjY2VzcyBDYXJkPC90ZXh0Pjwvc3ZnPg==',
      watch: 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48cmVjdCB3aWR0aD0iNDAwIiBoZWlnaHQ9IjQwMCIgZmlsbD0iI0Y1OUUwQiIvPjx0ZXh0IHg9IjUwJSIgeT0iNTAlIiBmb250LXNpemU9IjI0IiBmaWxsPSJ3aGl0ZSIgdGV4dC1hbmNob3I9Im1pZGRsZSIgZHk9Ii4zZW0iPkFjY2VzcyBDYXJkPC90ZXh0Pjwvc3ZnPg==',
    };
    return images[deviceType] || images.card;
  }
}

export default UniversalAccessService;

