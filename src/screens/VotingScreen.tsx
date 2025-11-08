/**
 * Voting Screen
 * - Main voting page
 * - Includes Catalyst as a page within Voting
 * - Intersect voting (RSS, not API - separate)
 * - SPO voting
 * - Community voting
 * - Country voting (ready for smart contracts)
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import CatalystScreen from './CatalystScreen';
import CatalystPageService from '../services/CatalystPageService';

type VotingTab = 'catalyst' | 'spo' | 'community' | 'country';

const VotingScreen: React.FC = () => {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState<VotingTab>('catalyst');

  const tabs: Array<{ key: VotingTab; label: string; icon: string }> = [
    { key: 'catalyst', label: 'Project Catalyst', icon: 'rocket' },
    { key: 'spo', label: 'SPO Voting', icon: 'server' },
    { key: 'community', label: 'Community', icon: 'people' },
    { key: 'country', label: 'Country', icon: 'globe' },
  ];

  const renderTabContent = () => {
    switch (activeTab) {
      case 'catalyst':
        return <CatalystScreen />;
      case 'spo':
        return (
          <View style={styles.tabContainer}>
            <Text style={[styles.comingSoon, { color: theme.colors.textSecondary }]}>
              SPO Voting - Coming Soon
            </Text>
          </View>
        );
      case 'community':
        return (
          <View style={styles.tabContainer}>
            <Text style={[styles.comingSoon, { color: theme.colors.textSecondary }]}>
              Community Voting - Coming Soon
            </Text>
          </View>
        );
      case 'country':
        return (
          <View style={styles.tabContainer}>
            <Text style={[styles.comingSoon, { color: theme.colors.textSecondary }]}>
              Country Voting - Ready for smart contracts
            </Text>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Voting</Text>
      </View>

      <View style={[styles.tabsContainer, { borderBottomColor: theme.colors.border }]}>
        {tabs.map((tab) => (
          <TouchableOpacity
            key={tab.key}
            onPress={() => setActiveTab(tab.key)}
            style={[
              styles.tab,
              activeTab === tab.key && {
                borderBottomWidth: 2,
                borderBottomColor: theme.colors.primary,
              },
            ]}
          >
            <Ionicons
              name={tab.icon as any}
              size={20}
              color={activeTab === tab.key ? theme.colors.primary : theme.colors.textSecondary}
            />
            <Text
              style={[
                styles.tabLabel,
                {
                  color: activeTab === tab.key ? theme.colors.primary : theme.colors.textSecondary,
                },
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {renderTabContent()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 16,
    borderBottomWidth: 1,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  tabsContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    gap: 8,
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '600',
  },
  tabContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
  },
  comingSoon: {
    fontSize: 16,
    textAlign: 'center',
  },
});

export default VotingScreen;

