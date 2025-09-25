import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../Card';
import ProgressBar from '../ProgressBar';

interface CircleOfTrustMember {
  id: string;
  name: string;
  avatar: string;
  isActive: boolean;
  trustLevel: number;
}

interface Bond {
  id: string;
  name: string;
  avatar: string;
  isActive: boolean;
  bondStrength: number;
}

interface WalletConnection {
  address: string;
  isConnected: boolean;
  connectedAt: Date | null;
  boostRemaining: number;
}

interface OnlineStatus {
  isOnline: boolean;
  lastSeen: Date | null;
  canAccessMiningRates: boolean;
}

interface MiningComponentsCardProps {
  circleOfTrustMembers: CircleOfTrustMember[];
  bonds: Bond[];
  walletConnection: WalletConnection | null;
  dailyStreak: number;
  totalSteps: number;
  totalClicks: number;
  onlineStatus: OnlineStatus | null;
  onManageCircle: () => void;
  onManageBonds: () => void;
  onConnectWallet: () => void;
  onViewSteps: () => void;
  onViewClicks: () => void;
}

const MiningComponentsCard: React.FC<MiningComponentsCardProps> = ({
  circleOfTrustMembers,
  bonds,
  walletConnection,
  dailyStreak,
  totalSteps,
  totalClicks,
  onlineStatus,
  onManageCircle,
  onManageBonds,
  onConnectWallet,
  onViewSteps,
  onViewClicks,
}) => {
  const formatNumber = (num: number) => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const getStreakColor = (streak: number) => {
    if (streak >= 30) return '#10B981';
    if (streak >= 7) return '#F59E0B';
    return '#6B7280';
  };

  const getStreakIcon = (streak: number) => {
    if (streak >= 30) return 'flame';
    if (streak >= 7) return 'flame-outline';
    return 'flame-outline';
  };

  return (
    <Card title="Mining Components">
      <View style={styles.container}>
        {/* Circle of Trust */}
        <TouchableOpacity style={styles.componentItem} onPress={onManageCircle}>
          <View style={styles.componentInfo}>
            <View style={styles.componentIcon}>
              <Ionicons name="people" size={20} color="#3154A5" />
            </View>
            <View style={styles.componentDetails}>
              <Text style={styles.componentName}>Circle of Trust</Text>
              <Text style={styles.componentSubtext}>
                {circleOfTrustMembers.length} members • {circleOfTrustMembers.filter(m => m.isActive).length} active
              </Text>
            </View>
          </View>
          <View style={styles.componentAction}>
            <Text style={styles.componentValue}>
              +{circleOfTrustMembers.length * 5} CO/h
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#6B7280" />
          </View>
        </TouchableOpacity>

        {/* Bonds */}
        <TouchableOpacity style={styles.componentItem} onPress={onManageBonds}>
          <View style={styles.componentInfo}>
            <View style={styles.componentIcon}>
              <Ionicons name="git-merge" size={20} color="#10B981" />
            </View>
            <View style={styles.componentDetails}>
              <Text style={styles.componentName}>Bonds</Text>
              <Text style={styles.componentSubtext}>
                {bonds.length} bonds • {bonds.filter(b => b.isActive).length} active
              </Text>
            </View>
          </View>
          <View style={styles.componentAction}>
            <Text style={styles.componentValue}>
              +{bonds.length * 2} CO/h
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#6B7280" />
          </View>
        </TouchableOpacity>

        {/* Wallet Connection */}
        <TouchableOpacity style={styles.componentItem} onPress={onConnectWallet}>
          <View style={styles.componentInfo}>
            <View style={styles.componentIcon}>
              <Ionicons 
                name={walletConnection?.isConnected ? "wallet" : "wallet-outline"} 
                size={20} 
                color={walletConnection?.isConnected ? "#10B981" : "#6B7280"} 
              />
            </View>
            <View style={styles.componentDetails}>
              <Text style={styles.componentName}>Wallet Connection</Text>
              <Text style={styles.componentSubtext}>
                {walletConnection?.isConnected ? 'Connected' : 'Not connected'}
                {walletConnection?.boostRemaining && walletConnection.boostRemaining > 0 && 
                  ` • ${walletConnection.boostRemaining}h remaining`
                }
              </Text>
            </View>
          </View>
          <View style={styles.componentAction}>
            <Text style={styles.componentValue}>
              {walletConnection?.isConnected ? '+50 CO/h' : '+0 CO/h'}
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#6B7280" />
          </View>
        </TouchableOpacity>

        {/* Daily Streak */}
        <View style={styles.componentItem}>
          <View style={styles.componentInfo}>
            <View style={styles.componentIcon}>
              <Ionicons 
                name={getStreakIcon(dailyStreak) as any} 
                size={20} 
                color={getStreakColor(dailyStreak)} 
              />
            </View>
            <View style={styles.componentDetails}>
              <Text style={styles.componentName}>Daily Streak</Text>
              <Text style={styles.componentSubtext}>
                {dailyStreak} days in a row
              </Text>
            </View>
          </View>
          <View style={styles.componentAction}>
            <Text style={[styles.componentValue, { color: getStreakColor(dailyStreak) }]}>
              +{Math.min(dailyStreak * 2, 100)} CO/h
            </Text>
          </View>
        </View>

        {/* Steps */}
        <TouchableOpacity style={styles.componentItem} onPress={onViewSteps}>
          <View style={styles.componentInfo}>
            <View style={styles.componentIcon}>
              <Ionicons name="walk" size={20} color="#8B5CF6" />
            </View>
            <View style={styles.componentDetails}>
              <Text style={styles.componentName}>Steps</Text>
              <Text style={styles.componentSubtext}>
                {formatNumber(totalSteps)} total steps
              </Text>
            </View>
          </View>
          <View style={styles.componentAction}>
            <Text style={styles.componentValue}>
              +{Math.min(Math.floor(totalSteps / 10000), 50)} CO/h
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#6B7280" />
          </View>
        </TouchableOpacity>

        {/* Clicks */}
        <TouchableOpacity style={styles.componentItem} onPress={onViewClicks}>
          <View style={styles.componentInfo}>
            <View style={styles.componentIcon}>
              <Ionicons name="hand-left" size={20} color="#F59E0B" />
            </View>
            <View style={styles.componentDetails}>
              <Text style={styles.componentName}>Clicks</Text>
              <Text style={styles.componentSubtext}>
                {formatNumber(totalClicks)} total clicks
              </Text>
            </View>
          </View>
          <View style={styles.componentAction}>
            <Text style={styles.componentValue}>
              +{Math.min(Math.floor(totalClicks / 1000), 25)} CO/h
            </Text>
            <Ionicons name="chevron-forward" size={16} color="#6B7280" />
          </View>
        </TouchableOpacity>

        {/* Online Status */}
        <View style={styles.componentItem}>
          <View style={styles.componentInfo}>
            <View style={styles.componentIcon}>
              <Ionicons 
                name={onlineStatus?.isOnline ? "wifi" : "wifi-outline"} 
                size={20} 
                color={onlineStatus?.isOnline ? "#10B981" : "#6B7280"} 
              />
            </View>
            <View style={styles.componentDetails}>
              <Text style={styles.componentName}>Online Status</Text>
              <Text style={styles.componentSubtext}>
                {onlineStatus?.isOnline ? 'Currently online' : 'Offline'}
                {onlineStatus?.canAccessMiningRates && ' • Can access rates'}
              </Text>
            </View>
          </View>
          <View style={styles.componentAction}>
            <Text style={styles.componentValue}>
              {onlineStatus?.isOnline ? '+10 CO/h' : '+0 CO/h'}
            </Text>
          </View>
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    // Container styles
  },
  componentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  componentInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  componentIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  componentDetails: {
    flex: 1,
  },
  componentName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333333',
    marginBottom: 2,
  },
  componentSubtext: {
    fontSize: 12,
    color: '#6B7280',
  },
  componentAction: {
    alignItems: 'flex-end',
  },
  componentValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
    marginBottom: 2,
  },
});

export default MiningComponentsCard;
