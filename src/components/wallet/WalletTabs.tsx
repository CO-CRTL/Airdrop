import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import MobileRedirectService from '../../services/MobileRedirectService';

type TabType = 'portfolio' | 'daily' | 'onchain' | 'offchain' | 'dispense' | 'claim' | 'stake' | 'zap' | 'py' | 'bridge' | 'documents' | 'credits' | 'display' | 'showcase' | 'temp' | 'utilities' | 'check' | 'operator';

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
        id: 'offchain' as TabType,
        label: 'Off-chain',
        icon: 'card-outline',
      },
    {
      id: 'dispense' as TabType,
      label: 'Dispense',
      icon: 'gift-outline',
    },
    {
      id: 'claim' as TabType,
      label: 'Windows',
      icon: 'copy-outline',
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
      label: 'Keys',
      icon: 'key-outline',
    },
    {
      id: 'display' as TabType,
      label: 'Display',
      icon: 'eye-outline',
    },
    {
      id: 'showcase' as TabType,
      label: 'Showcase',
      icon: 'grid-outline',
    },
    {
      id: 'temp' as TabType,
      label: 'Temp',
      icon: 'filter-outline',
    },
    {
      id: 'utilities' as TabType,
      label: 'Utilities',
      icon: 'flash-outline',
    },
    {
      id: 'check' as TabType,
      label: 'Check',
      icon: 'checkmark-circle-outline',
    },
    {
      id: 'operator' as TabType,
      label: 'Operator',
      icon: 'server-outline',
    },
  ];

  const tabs = baseTabs;

  const isWebOnlyTab = (tabId: TabType): boolean => {
    return ['zap', 'dispense'].includes(tabId);
  };

  return (
    <View style={styles.tabContainer}>
      {tabs.map((tab) => {
        const isWebOnly = isWebOnlyTab(tab.id);
        const isDisabled = isWebOnly && Platform.OS !== 'web';
        
        return (
          <TouchableOpacity
            key={tab.id}
            style={[
              styles.tab,
              activeTab === tab.id && styles.activeTab,
              isDisabled && styles.disabledTab,
            ]}
            onPress={async () => {
              if (isDisabled) {
                await MobileRedirectService.handleWalletTabRedirect(tab.id);
              } else {
                onTabChange(tab.id);
              }
            }}
            disabled={isDisabled}
          >
            <Ionicons
              name={tab.icon as any}
              size={20}
              color={
                isDisabled 
                  ? '#9CA3AF' 
                  : activeTab === tab.id 
                    ? '#3154A5' 
                    : '#6B7280'
              }
            />
            <Text
              style={[
                styles.tabLabel,
                activeTab === tab.id && styles.activeTabLabel,
                isDisabled && styles.disabledTabLabel,
              ]}
            >
              {tab.label}
              {isWebOnly && Platform.OS !== 'web' && ' 🌐'}
            </Text>
          </TouchableOpacity>
        );
      })}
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
  disabledTab: {
    opacity: 0.5,
  },
  disabledTabLabel: {
    color: '#9CA3AF',
  },
});

export default WalletTabs;
