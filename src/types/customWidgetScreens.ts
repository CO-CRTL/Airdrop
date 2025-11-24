import { Widget, WidgetType } from './customPages';

export interface CustomWidgetScreen {
  id: string;
  name: string;
  description?: string;
  widgets: Widget[];
  ownerId: string;
  ownerName?: string;
  coSigners: Array<{
    userId: string;
    userName: string;
    signedAt: Date;
    agreement?: CoSignAgreement;
  }>;
  visibility: 'private' | 'public';
  category: string;
  tags?: string[];
  accessType: 'free' | 'holding' | 'paid';
  accessRequirements?: {
    coins?: Array<{ symbol: string; amount: number }>;
    nfts?: string[]; // NFT policy IDs or names
    amount?: number;
    currency?: string;
  };
  tickerVotes: number;
  trophies: string[]; // Trophy IDs attached to this screen
  isMuseumWallet?: boolean;
  museumWalletAddress?: string;
  museumName?: string;
  roomName?: string; // For museum room-based navigation
  parentMuseumId?: string; // Links to main museum wallet
  layout: {
    columns: number;
    rows: number;
    gap: number;
  };
  background?: {
    color?: string;
    image?: string;
  };
  icon?: string;
  color?: string;
  order: number;
  cursorEffect?: import('./CursorEffects').CursorEffect; // Cursor effects customization
  createdAt: Date;
  updatedAt: Date;
  lastViewedAt?: Date;
  viewCount?: number;
  copyCount?: number;
}

export interface CoSignAgreement {
  trophyDistribution: 'owner' | 'co_signers' | 'equal' | 'custom';
  customDistribution?: Record<string, number>; // userId -> percentage
  visibilityChange: boolean; // Whether co-signing makes it public
  terms?: string;
}

export interface CustomWidgetScreenTemplate {
  id: string;
  name: string;
  description: string;
  category: string;
  widgets: Widget[];
  previewImage?: string;
  isOfficial: boolean;
  createdBy: string;
  usageCount: number;
}

export interface MuseumWallet {
  id: string;
  name: string;
  description?: string;
  walletAddress: string;
  ownerIds: string[]; // Individual users who co-signed or dedicated account
  isDedicatedAccount: boolean;
  dedicatedAccountId?: string;
  rooms: Array<{
    id: string;
    name: string;
    description?: string;
    screenId: string; // CustomWidgetScreen ID
    order: number;
  }>;
  mainHallScreenId?: string; // Overview screen
  location?: {
    lat: number;
    lng: number;
    address?: string;
  };
  website?: string;
  socialLinks?: Record<string, string>;
  createdAt: Date;
  updatedAt: Date;
}

export interface HistoricalArchive {
  id: string;
  title: string;
  description: string;
  museumWalletId?: string;
  minterId: string; // User who minted this archive
  minterName: string;
  minterWallet?: string; // Wallet that produced the data set
  location: {
    lat: number;
    lng: number;
    address?: string;
  }; // Display only - never minted on-chain
  content: {
    type: 'text' | 'image' | 'video' | 'document' | 'mixed';
    data: any;
    analytics?: {
      source: 'google' | 'provider';
      businessId?: string;
      placeId?: string;
      verified: boolean;
    };
  };
  onChainTxHash?: string;
  category: string;
  tags: string[];
  createdAt: Date;
  viewCount: number;
  donationAddress?: string; // For donations to minters
  stars?: number; // Star count for ranking
  raids?: number; // Raid count for ranking
}

