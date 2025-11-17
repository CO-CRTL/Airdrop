/**
 * Developer Tabs Component
 * Tabs: Iagon (own tab), OAuth (dropdown with Github and REPOs), Cloud Solutions
 * Everything from settings based on OAuth
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import IagonSection from './IagonSection';
import OAuthDropdownSection from './OAuthDropdownSection';
import CloudSolutionsSection from './CloudSolutionsSection';

type DeveloperTab = 'iagon' | 'oauth' | 'cloud';

interface DeveloperTabsProps {
  onCOPress?: () => void;
}

const DeveloperTabs: React.FC<DeveloperTabsProps> = ({ onCOPress }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<DeveloperTab>('iagon');

  return (
    <View style={styles.container}>
      {/* Tab Navigation */}
      <View style={[styles.tabContainer, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'iagon' && styles.tabActive]}
          onPress={() => setActiveTab('iagon')}
        >
          <Ionicons
            name="cloud"
            size={20}
            color={activeTab === 'iagon' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'iagon' ? theme.colors.primary : theme.colors.textSecondary },
            ]}
          >
            Iagon
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'oauth' && styles.tabActive]}
          onPress={() => setActiveTab('oauth')}
        >
          <Ionicons
            name="key"
            size={20}
            color={activeTab === 'oauth' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'oauth' ? theme.colors.primary : theme.colors.textSecondary },
            ]}
          >
            OAuth
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.tab, activeTab === 'cloud' && styles.tabActive]}
          onPress={() => setActiveTab('cloud')}
        >
          <Ionicons
            name="server"
            size={20}
            color={activeTab === 'cloud' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'cloud' ? theme.colors.primary : theme.colors.textSecondary },
            ]}
          >
            Cloud Solutions
          </Text>
        </TouchableOpacity>
      </View>

      {/* Tab Content */}
      <ScrollView style={styles.content}>
        {activeTab === 'iagon' && <IagonSection onCOPress={onCOPress} />}
        {activeTab === 'oauth' && <OAuthDropdownSection />}
        {activeTab === 'cloud' && <CloudSolutionsSection />}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  tabContainer: {
    flexDirection: 'row',
    padding: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 8,
    borderRadius: 8,
    gap: 6,
  },
  tabActive: {
    backgroundColor: '#EEF2FF',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    flex: 1,
  },
});

export default DeveloperTabs;


