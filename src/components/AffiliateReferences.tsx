import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import PageReferencesService, { PageId, PageReference } from '../services/PageReferencesService';

interface AffiliateReferencesProps {
  pageId: PageId;
  collapsed?: boolean;
}

const AffiliateReferences: React.FC<AffiliateReferencesProps> = ({ pageId, collapsed: initialCollapsed = true }) => {
  const { theme } = useTheme();
  const [collapsed, setCollapsed] = useState(initialCollapsed);
  const references = PageReferencesService.getPageReferences(pageId);

  if (references.length === 0) {
    return null;
  }

  const relationshipColors: Record<string, string> = {
    affiliate: '#10B981',
    advert: '#3B82F6',
    integration: '#8B5CF6',
    referral: '#F59E0B',
  };

  const relationshipLabels: Record<string, string> = {
    affiliate: 'Affiliate',
    advert: 'Advert',
    integration: 'Integration',
    referral: 'Referral',
  };

  const relevanceIcons: Record<string, keyof typeof Ionicons.glyphMap> = {
    high: 'star',
    medium: 'star-outline',
    low: 'star-outline',
  };

  const handleOpenProvider = (reference: PageReference) => {
    const url = reference.provider.referralUrl || reference.provider.url;
    Linking.openURL(url).catch(err => console.error('Failed to open URL:', err));
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
      <TouchableOpacity
        style={styles.header}
        onPress={() => setCollapsed(!collapsed)}
        activeOpacity={0.7}
      >
        <View style={styles.headerContent}>
          <Ionicons name="information-circle" size={18} color={theme.colors.primary} />
          <Text style={[styles.headerText, { color: theme.colors.text }]}>
            Affiliates & References ({references.length})
          </Text>
        </View>
        <Ionicons
          name={collapsed ? 'chevron-down' : 'chevron-up'}
          size={18}
          color={theme.colors.textSecondary}
        />
      </TouchableOpacity>

      {!collapsed && (
        <View style={styles.content}>
          <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
            Transparent disclosure of affiliate links, advertising partnerships, and integrations used on this page.
          </Text>

          <View style={styles.referencesList}>
            {references.map((ref, index) => (
              <TouchableOpacity
                key={ref.providerId}
                style={[styles.referenceCard, { backgroundColor: theme.colors.background }]}
                onPress={() => handleOpenProvider(ref)}
                activeOpacity={0.7}
              >
                <View style={styles.referenceHeader}>
                  <View style={styles.referenceTitleRow}>
                    <Ionicons
                      name={relevanceIcons[ref.relevance]}
                      size={16}
                      color={ref.relevance === 'high' ? '#FBBF24' : theme.colors.textSecondary}
                    />
                    <Text style={[styles.providerName, { color: theme.colors.text }]}>
                      {ref.provider.name}
                    </Text>
                    <View
                      style={[
                        styles.relationshipBadge,
                        { backgroundColor: relationshipColors[ref.relationship] + '20' }
                      ]}
                    >
                      <Text
                        style={[
                          styles.relationshipText,
                          { color: relationshipColors[ref.relationship] }
                        ]}
                      >
                        {relationshipLabels[ref.relationship]}
                      </Text>
                    </View>
                  </View>
                </View>

                {ref.description && (
                  <Text style={[styles.providerDescription, { color: theme.colors.textSecondary }]}>
                    {ref.description}
                  </Text>
                )}

                <View style={styles.referenceFooter}>
                  <Text style={[styles.providerUrl, { color: theme.colors.primary }]}>
                    {ref.provider.url.replace(/^https?:\/\//, '')}
                  </Text>
                  {ref.commission && (
                    <Text style={[styles.commissionText, { color: theme.colors.textSecondary }]}>
                      {ref.commission}
                    </Text>
                  )}
                </View>

                {ref.provider.supportedChains && ref.provider.supportedChains.length > 0 && (
                  <View style={styles.chainsContainer}>
                    <Text style={[styles.chainsLabel, { color: theme.colors.textSecondary }]}>
                      Supported: {ref.provider.supportedChains.join(', ')}
                    </Text>
                  </View>
                )}
              </TouchableOpacity>
            ))}
          </View>

          <Text style={[styles.footerText, { color: theme.colors.textSecondary }]}>
            Using our affiliate links helps support the platform. We only promote services we use and trust.
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    marginVertical: 8,
    marginHorizontal: 16,
    borderRadius: 12,
    borderWidth: 1,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  headerText: {
    fontSize: 14,
    fontWeight: '600',
  },
  content: {
    padding: 12,
    paddingTop: 0,
  },
  description: {
    fontSize: 12,
    lineHeight: 16,
    marginBottom: 12,
  },
  referencesList: {
    gap: 8,
  },
  referenceCard: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  referenceHeader: {
    marginBottom: 4,
  },
  referenceTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  providerName: {
    fontSize: 14,
    fontWeight: '600',
    flex: 1,
  },
  relationshipBadge: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  relationshipText: {
    fontSize: 10,
    fontWeight: '600',
  },
  providerDescription: {
    fontSize: 12,
    marginTop: 4,
    marginBottom: 8,
  },
  referenceFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 4,
  },
  providerUrl: {
    fontSize: 11,
    fontWeight: '500',
  },
  commissionText: {
    fontSize: 11,
    fontStyle: 'italic',
  },
  chainsContainer: {
    marginTop: 4,
  },
  chainsLabel: {
    fontSize: 10,
  },
  footerText: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 12,
    textAlign: 'center',
  },
});

export default AffiliateReferences;
