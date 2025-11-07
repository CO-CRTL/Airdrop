import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Switch,
  Alert,
  Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface SettingsSectionProps {
  onSignOut: () => void;
  onDeleteAccount: () => void;
  onViewStats: () => void;
  onManageBonds: () => void;
  onChangeNickname: () => void;
  onChangeAvatar: () => void;
  onContentPreferences: () => void;
  onBackgroundPlayback: () => void;
  notificationsEnabled: boolean;
  onToggleNotifications: (enabled: boolean) => void;
  darkModeEnabled: boolean;
  onToggleDarkMode: (enabled: boolean) => void;
  miningVerificationMethod: 'online' | 'onchain';
  onToggleMiningVerification: (method: 'online' | 'onchain') => void;
}

const SettingsSection: React.FC<SettingsSectionProps> = ({
  onSignOut,
  onDeleteAccount,
  onViewStats,
  onManageBonds,
  onChangeNickname,
  onChangeAvatar,
  onContentPreferences,
  onBackgroundPlayback,
  notificationsEnabled,
  onToggleNotifications,
  darkModeEnabled,
  onToggleDarkMode,
  miningVerificationMethod,
  onToggleMiningVerification,
}) => {
  const handleSignOut = () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', style: 'destructive', onPress: onSignOut },
      ]
    );
  };

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'This action cannot be undone. All your data will be permanently deleted.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: onDeleteAccount },
      ]
    );
  };

  const settingsItems = [
    {
      id: 'stats',
      title: 'View Statistics',
      icon: 'bar-chart-outline',
      color: '#3154A5',
      onPress: onViewStats,
    },
    {
      id: 'bonds',
      title: 'Manage Bonds',
      icon: 'people-outline',
      color: '#10B981',
      onPress: onManageBonds,
    },
    {
      id: 'content-preferences',
      title: 'Content Preferences',
      icon: 'tune-outline',
      color: '#F59E0B',
      onPress: onContentPreferences,
    },
    {
      id: 'background-playback',
      title: 'Background Playback',
      icon: 'play-circle-outline',
      color: '#8B5CF6',
      onPress: onBackgroundPlayback,
    },
    {
      id: 'cursor-ai',
      title: 'Code w/ Cursor',
      icon: 'code-slash',
      color: '#00D4AA',
      onPress: async () => {
        try {
          const OAuthService = require('../../services/OAuthService').default;
          const oauthService = OAuthService.getInstance();
          const result = await oauthService.signInWithCursor();
          if (result.success) {
            Alert.alert('Success', 'Cursor connected!');
          }
        } catch (error) {
          Linking.openURL('https://cursor.sh');
        }
      },
    },
    {
      id: 'referral-codes',
      title: 'Referral Codes',
      icon: 'link-outline',
      color: '#10B981',
      onPress: () => {
        // Open referral code settings modal
        const ReferralCodeSettings = require('../referral/ReferralCodeSettings').default;
        // This would be handled by navigation/modal in the actual app
        Alert.alert('Referral Codes', 'Manage your referral codes for all providers');
      },
    },
    {
      id: 'referral-earnings',
      title: 'Referral Earnings',
      icon: 'cash-outline',
      color: '#10B981',
      onPress: () => {
        // Navigate to referral earnings display
        const ReferralEarningsDisplay = require('../ReferralEarningsDisplay').default;
        // This would be handled by navigation in the actual app
        Alert.alert('Referral Earnings', 'View your transparent referral earnings breakdown');
      },
    },
    {
      id: 'nickname',
      title: 'Change Nickname',
      icon: 'create-outline',
      color: '#8B5CF6',
      onPress: onChangeNickname,
    },
    {
      id: 'avatar',
      title: 'Change Avatar',
      icon: 'person-outline',
      color: '#F59E0B',
      onPress: onChangeAvatar,
    },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Settings</Text>

      {/* App Settings */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>App Settings</Text>
        
        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Ionicons name="notifications-outline" size={20} color="#3154A5" />
            <Text style={styles.settingLabel}>Push Notifications</Text>
          </View>
          <Switch
            value={notificationsEnabled}
            onValueChange={onToggleNotifications}
            trackColor={{ false: '#D1D5DB', true: '#3154A5' }}
            thumbColor={notificationsEnabled ? '#FFFFFF' : '#FFFFFF'}
          />
        </View>

        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Ionicons name="moon-outline" size={20} color="#3154A5" />
            <Text style={styles.settingLabel}>Dark Mode</Text>
          </View>
          <Switch
            value={darkModeEnabled}
            onValueChange={onToggleDarkMode}
            trackColor={{ false: '#D1D5DB', true: '#3154A5' }}
            thumbColor={darkModeEnabled ? '#FFFFFF' : '#FFFFFF'}
          />
        </View>

        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Ionicons name="diamond-outline" size={20} color="#8B5CF6" />
            <Text style={styles.settingLabel}>Mining Verification</Text>
          </View>
          <View style={styles.verificationToggle}>
            <TouchableOpacity
              style={[
                styles.toggleOption,
                miningVerificationMethod === 'online' && styles.toggleOptionActive
              ]}
              onPress={() => onToggleMiningVerification('online')}
            >
              <Text style={[
                styles.toggleOptionText,
                miningVerificationMethod === 'online' && styles.toggleOptionTextActive
              ]}>
                Online
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.toggleOption,
                miningVerificationMethod === 'onchain' && styles.toggleOptionActive
              ]}
              onPress={() => onToggleMiningVerification('onchain')}
            >
              <Text style={[
                styles.toggleOptionText,
                miningVerificationMethod === 'onchain' && styles.toggleOptionTextActive
              ]}>
                On-Chain
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      {/* Profile Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Profile Actions</Text>
        
        {settingsItems.map((item) => (
          <TouchableOpacity key={item.id} style={styles.actionItem} onPress={item.onPress}>
            <View style={styles.actionInfo}>
              <Ionicons name={item.icon as any} size={20} color={item.color} />
              <Text style={styles.actionLabel}>{item.title}</Text>
            </View>
            <Ionicons name="chevron-forward" size={16} color="#6B7280" />
          </TouchableOpacity>
        ))}
      </View>

      {/* Account Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Account Actions</Text>
        
        <TouchableOpacity style={styles.dangerItem} onPress={handleSignOut}>
          <View style={styles.dangerInfo}>
            <Ionicons name="log-out-outline" size={20} color="#EF4444" />
            <Text style={styles.dangerLabel}>Sign Out</Text>
          </View>
        </TouchableOpacity>

        <TouchableOpacity style={styles.dangerItem} onPress={handleDeleteAccount}>
          <View style={styles.dangerInfo}>
            <Ionicons name="trash-outline" size={20} color="#EF4444" />
            <Text style={styles.dangerLabel}>Delete Account</Text>
          </View>
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 20,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  settingInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingLabel: {
    fontSize: 16,
    color: '#333333',
    marginLeft: 12,
  },
  verificationToggle: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 2,
  },
  toggleOption: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    minWidth: 80,
    alignItems: 'center',
  },
  toggleOptionActive: {
    backgroundColor: '#8B5CF6',
  },
  toggleOptionText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  toggleOptionTextActive: {
    color: '#FFFFFF',
  },
  actionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  actionInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  actionLabel: {
    fontSize: 16,
    color: '#333333',
    marginLeft: 12,
  },
  dangerItem: {
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  dangerInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dangerLabel: {
    fontSize: 16,
    color: '#EF4444',
    marginLeft: 12,
  },
});

export default SettingsSection;
