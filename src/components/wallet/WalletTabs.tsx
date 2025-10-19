import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

type TabType = 'portfolio' | 'daily' | 'onchain' | 'dispense' | 'claim' | 'stake' | 'zap' | 'py' | 'bridge' | 'documents' | 'credits';

interface WalletTabsProps {
  activeTab: TabType;
  onTabChange: (tab: TabType) => void;
}

const WalletTabs: React.FC<WalletTabsProps> = ({
  activeTab,
  onTabChange,
  
}) => {
  const baseTabs = [
    {
      id: 'portfolio' as TabType,
      label: 'Portfolio',
      icon: 'wallet-outline',
    },
    {
      id: 'daily' as TabType,
      label: 'Daily',
      icon: 'today-outline',
    },
    {
      id: 'onchain' as TabType,
      label: 'On-chain',
      icon: 'swap-vertical-outline',
    },
    {
      id: 'dispense' as TabType,
      label: 'Dispense',
      icon: 'gift-outline',
    },
    {
      id: 'claim' as TabType,
      label: 'Claim',
      icon: 'diamond-outline',
    },
    {
      id: 'stake' as TabType,
      label: 'Stake',
      icon: 'trending-up-outline',
    },
    {
      id: 'zap' as TabType,
      label: 'ZAP',
      icon: 'water-outline',
    },
    {
      id: 'py' as TabType,
      label: 'Py',
      icon: 'diamond-outline',
    },
    {
      id: 'bridge' as TabType,
      label: 'Bridge',
      icon: 'swap-horizontal-outline',
    },
    {
      id: 'documents' as TabType,
      label: 'Docs',
      icon: 'document-text-outline',
    },
    {
      id: 'credits' as TabType,
      label: 'Credits',
      icon: 'diamond-outline',
    },
  ];

  const tabs = baseTabs;

  return (
    <View style={styles.tabContainer}>
      {tabs.map((tab) => (
        <TouchableOpacity
          key={tab.id}
          style={[
            styles.tab,
            activeTab === tab.id && styles.activeTab,
          ]}
          onPress={() => onTabChange(tab.id)}
        >
          <Ionicons
            name={tab.icon as any}
            size={20}
            color={activeTab === tab.id ? '#3154A5' : '#6B7280'}
          />
          <Text
            style={[
              styles.tabLabel,
              activeTab === tab.id && styles.activeTabLabel,
            ]}
          >
            {tab.label}
          </Text>
        </TouchableOpacity>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 4,
    marginBottom: 16,
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
  },
  activeTab: {
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  tabLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 6,
  },
  activeTabLabel: {
    color: '#3154A5',
  },
});

export default WalletTabs;
