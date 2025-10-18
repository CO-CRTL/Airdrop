export interface AdFreeDonation {
  id: string;
  donorId: string;
  donorName: string;
  serverId: string;
  serverName: string;
  amount: number;
  currency: string;
  donationType: 'bulk_10_creators' | 'individual_creator' | 'server_donation';
  contentCreatorIds: string[];
  expiresAt: string;
  createdAt: string;
  status: 'active' | 'expired' | 'cancelled';
}

export interface ContentCreatorAdFreeStatus {
  creatorId: string;
  creatorName: string;
  isAdFree: boolean;
  adFreeUntil?: string;
  donorCount: number;
  totalDonations: number;
  lastUpdated: string;
}

export interface ServerAdFreeStatus {
  serverId: string;
  serverName: string;
  isAdFree: boolean;
  adFreeUntil?: string;
  totalDonations: number;
  donorCount: number;
  lastUpdated: string;
}

export interface UserAdFreeStatus {
  userId: string;
  isAdFree: boolean;
  adFreeUntil?: string;
  totalDonations: number;
  lastDonationId?: string;
  lastUpdated: string;
}

export interface ContentCreator {
  id: string;
  name: string;
  description?: string;
  avatarUrl?: string;
  isAdFree: boolean;
  totalDonations: number;
  donorCount: number;
  createdAt: string;
  lastUpdated: string;
}

export interface DonationAnalytics {
  totalDonations: number;
  totalAmount: number;
  averageDonation: number;
  activeDonors: number;
  adFreeUsers: number;
  topCreators: Array<{
    creatorId: string;
    creatorName: string;
    totalDonations: number;
    donorCount: number;
  }>;
  monthlyStats: Array<{
    month: string;
    donations: number;
    amount: number;
  }>;
}
