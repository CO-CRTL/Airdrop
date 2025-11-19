import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import OnChainClaudeCreditsService from '../../services/OnChainClaudeCreditsService';
import ContextAwareClaudeService from '../../services/ContextAwareClaudeService';
import CreditsDisplayCard from '../credits/CreditsDisplayCard';
import Card from '../Card';

/**
 * Keys Tab - Shows AI credits/keys and usage for full transparency
 * Replaces the Credits tab with a more comprehensive view
 */
const KeysTab: React.FC<{
  onPurchaseCredits?: () => void;
  onViewHistory?: () => void;
}> = ({ onPurchaseCredits, onViewHistory }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [claudeCredits, setClaudeCredits] = useState<any>(null);
  const [apiKeys, setApiKeys] = useState<Record<string, boolean>>({});
  const [usageHistory, setUsageHistory] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.userId) {
      loadKeysData();
    }
  }, [user?.userId]);

  const loadKeysData = async () => {
    try {
      setLoading(true);
      
      // Load Claude credits
      if (user?.walletAddress) {
        const claudeService = OnChainClaudeCreditsService.getInstance();
        const credits = await claudeService.getClaudeCredits(user.walletAddress);
        setClaudeCredits(credits);
        
        // Load usage history
        const history = await claudeService.getCreditHistory(user.walletAddress);
        setUsageHistory(history.slice(0, 10)); // Last 10 transactions
      }

      // Load API keys status
      const claudeService = ContextAwareClaudeService.getInstance();
      const keys = await (claudeService as any).getApiKeys?.(user?.userId) || {};
      setApiKeys(keys);
    } catch (error) {
      console.error('Error loading keys data:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderApiKeysSection = () => (
    <Card title="API Keys">
      <View style={styles.keysContainer}>
        <View style={styles.keyItem}>
          <View style={styles.keyInfo}>
            <Ionicons name="key" size={20} color={theme.colors.primary} />
            <Text style={[styles.keyName, { color: theme.colors.text }]}>
              Anthropic (Claude)
            </Text>
          </View>
          <View style={[
            styles.keyStatus,
            { backgroundColor: apiKeys.anthropic ? '#10B981' + '20' : '#EF4444' + '20' }
          ]}>
            <Text style={[
              styles.keyStatusText,
              { color: apiKeys.anthropic ? '#10B981' : '#EF4444' }
            ]}>
              {apiKeys.anthropic ? 'Configured' : 'Not Set'}
            </Text>
          </View>
        </View>

        <View style={styles.keyItem}>
          <View style={styles.keyInfo}>
            <Ionicons name="key" size={20} color={theme.colors.primary} />
            <Text style={[styles.keyName, { color: theme.colors.text }]}>
              OpenAI
            </Text>
          </View>
          <View style={[
            styles.keyStatus,
            { backgroundColor: apiKeys.openai ? '#10B981' + '20' : '#EF4444' + '20' }
          ]}>
            <Text style={[
              styles.keyStatusText,
              { color: apiKeys.openai ? '#10B981' : '#EF4444' }
            ]}>
              {apiKeys.openai ? 'Configured' : 'Not Set'}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.addKeyButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => {
            Alert.alert('Add API Key', 'Configure API keys in settings');
          }}
        >
          <Ionicons name="add-circle" size={20} color="#FFFFFF" />
          <Text style={styles.addKeyButtonText}>Add/Manage Keys</Text>
        </TouchableOpacity>
      </View>
    </Card>
  );

  const renderUsageSection = () => (
    <Card title="Usage History">
      <View style={styles.usageContainer}>
        {usageHistory.length === 0 ? (
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            No usage history yet
          </Text>
        ) : (
          usageHistory.map((usage, index) => (
            <View key={index} style={[styles.usageItem, { borderColor: theme.colors.border }]}>
              <View style={styles.usageHeader}>
                <Text style={[styles.usageDescription, { color: theme.colors.text }]}>
                  {usage.description || 'AI Query'}
                </Text>
                <Text style={[styles.usageAmount, { color: theme.colors.primary }]}>
                  -{usage.amount} credits
                </Text>
              </View>
              <Text style={[styles.usageDate, { color: theme.colors.textSecondary }]}>
                {new Date(usage.timestamp).toLocaleString()}
              </Text>
              {usage.remainingCredits !== undefined && (
                <Text style={[styles.usageRemaining, { color: theme.colors.textSecondary }]}>
                  Remaining: {usage.remainingCredits} credits
                </Text>
              )}
            </View>
          ))
        )}
        {usageHistory.length > 0 && (
          <TouchableOpacity
            style={styles.viewAllButton}
            onPress={() => {
              if (onViewHistory) {
                onViewHistory();
              }
            }}
          >
            <Text style={[styles.viewAllText, { color: theme.colors.primary }]}>
              View Full History
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </Card>
  );

  return (
    <ScrollView style={styles.container} showsVerticalScrollIndicator={false}>
      {/* Claude Credits Display */}
      {user?.walletAddress && (
        <>
          <CreditsDisplayCard
            userId={user.userId}
            onPurchaseCredits={onPurchaseCredits}
            onViewHistory={onViewHistory}
          />
          <View style={{ height: 16 }} />
        </>
      )}

      {/* API Keys Section */}
      {renderApiKeysSection()}
      <View style={{ height: 16 }} />

      {/* Usage History */}
      {renderUsageSection()}
      <View style={{ height: 16 }} />

      {/* Info Card */}
      <Card title="About Keys & Credits">
        <View style={styles.infoContainer}>
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            • API Keys allow you to use external AI services (Claude, OpenAI)
          </Text>
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            • Credits are used for platform AI features and API calls
          </Text>
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            • All usage is tracked transparently for your review
          </Text>
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            • Keys are stored securely and never shared
          </Text>
        </View>
      </Card>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  keysContainer: {
    gap: 12,
  },
  keyItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
  },
  keyInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  keyName: {
    fontSize: 14,
    fontWeight: '500',
  },
  keyStatus: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  keyStatusText: {
    fontSize: 12,
    fontWeight: '600',
  },
  addKeyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  addKeyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  usageContainer: {
    gap: 12,
  },
  usageItem: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    backgroundColor: '#F9FAFB',
  },
  usageHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  usageDescription: {
    fontSize: 14,
    fontWeight: '500',
    flex: 1,
  },
  usageAmount: {
    fontSize: 14,
    fontWeight: '600',
  },
  usageDate: {
    fontSize: 12,
    marginTop: 4,
  },
  usageRemaining: {
    fontSize: 12,
    marginTop: 2,
  },
  viewAllButton: {
    padding: 12,
    alignItems: 'center',
  },
  viewAllText: {
    fontSize: 14,
    fontWeight: '600',
  },
  emptyText: {
    textAlign: 'center',
    padding: 20,
    fontSize: 14,
  },
  infoContainer: {
    gap: 8,
  },
  infoText: {
    fontSize: 14,
    lineHeight: 20,
  },
});

export default KeysTab;

