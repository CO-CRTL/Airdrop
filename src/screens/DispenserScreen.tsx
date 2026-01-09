import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';

// Dispenser - Airdrop/Queue management

interface DispenserConfig {
  id: string;
  name: string;
  coinId: string;
  coinSymbol: string;
  totalAmount: number;
  perClaimAmount: number;
  recipientsCount: number;
  claimed: number;
  mode: 'physical' | 'digital';
  distributionMode: 'scatter' | 'accurate' | 'layers';
  isActive: boolean;
  createdAt: string;
  expiresAt?: string;
}

const DispenserScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [dispensers, setDispensers] = useState<DispenserConfig[]>([]);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newDispenser, setNewDispenser] = useState({
    name: '',
    coinSymbol: 'ADA',
    totalAmount: 0,
    recipientsCount: 100,
    mode: 'digital' as const,
    distributionMode: 'scatter' as const,
  });

  useEffect(() => {
    loadDispensers();
  }, []);

  const loadDispensers = async () => {
    // Mock data
    setDispensers([
      {
        id: '1',
        name: 'Community Airdrop',
        coinId: 'ada',
        coinSymbol: 'ADA',
        totalAmount: 1000,
        perClaimAmount: 10,
        recipientsCount: 100,
        claimed: 45,
        mode: 'digital',
        distributionMode: 'scatter',
        isActive: true,
        createdAt: new Date().toISOString(),
      },
      {
        id: '2',
        name: 'Quest Rewards',
        coinId: 'real',
        coinSymbol: 'REAL',
        totalAmount: 5000,
        perClaimAmount: 50,
        recipientsCount: 100,
        claimed: 78,
        mode: 'physical',
        distributionMode: 'accurate',
        isActive: true,
        createdAt: new Date().toISOString(),
      },
    ]);
  };

  const handleCreateDispenser = () => {
    if (!newDispenser.name || newDispenser.totalAmount <= 0) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    // Minimum 0.01 (1c) for crypto airdrops
    const perClaim = newDispenser.totalAmount / newDispenser.recipientsCount;
    if (perClaim < 0.01) {
      Alert.alert('Error', 'Minimum per-claim amount is 0.01 (1 cent - USDM + COIN basket peg)');
      return;
    }

    Alert.alert('Success', 'Dispenser created successfully!');
    setShowCreateForm(false);
    loadDispensers();
  };

  const toggleDispenser = (id: string) => {
    setDispensers(dispensers.map(d => 
      d.id === id ? { ...d, isActive: !d.isActive } : d
    ));
  };

  const renderDispenserCard = (dispenser: DispenserConfig) => {
    const progress = dispenser.claimed / dispenser.recipientsCount;
    
    return (
      <View
        key={dispenser.id}
        style={[styles.dispenserCard, { backgroundColor: theme.colors.surface }]}
      >
        <View style={styles.dispenserHeader}>
          <View style={styles.dispenserTitleRow}>
            <Text style={[styles.dispenserName, { color: theme.colors.text }]}>
              {dispenser.name}
            </Text>
            <Switch
              value={dispenser.isActive}
              onValueChange={() => toggleDispenser(dispenser.id)}
              trackColor={{ false: '#767577', true: theme.colors.primary + '50' }}
              thumbColor={dispenser.isActive ? theme.colors.primary : '#f4f3f4'}
            />
          </View>
          <View style={styles.badgeRow}>
            <View style={[styles.badge, { backgroundColor: theme.colors.primary + '20' }]}>
              <Text style={[styles.badgeText, { color: theme.colors.primary }]}>
                {dispenser.coinSymbol}
              </Text>
            </View>
            <View style={[styles.badge, { backgroundColor: dispenser.mode === 'physical' ? '#10B981' + '20' : '#3B82F6' + '20' }]}>
              <Text style={[styles.badgeText, { color: dispenser.mode === 'physical' ? '#10B981' : '#3B82F6' }]}>
                {dispenser.mode}
              </Text>
            </View>
            <View style={[styles.badge, { backgroundColor: '#F59E0B' + '20' }]}>
              <Text style={[styles.badgeText, { color: '#F59E0B' }]}>
                {dispenser.distributionMode}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.statsRow}>
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              {dispenser.totalAmount}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Total
            </Text>
          </View>
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              {dispenser.perClaimAmount}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Per Claim
            </Text>
          </View>
          <View style={styles.stat}>
            <Text style={[styles.statValue, { color: theme.colors.text }]}>
              {dispenser.claimed}/{dispenser.recipientsCount}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
              Claimed
            </Text>
          </View>
        </View>

        <View style={styles.progressContainer}>
          <View style={[styles.progressBar, { backgroundColor: theme.colors.background }]}>
            <View 
              style={[
                styles.progressFill, 
                { 
                  width: `${progress * 100}%`,
                  backgroundColor: progress === 1 ? '#10B981' : theme.colors.primary,
                }
              ]} 
            />
          </View>
          <Text style={[styles.progressText, { color: theme.colors.textSecondary }]}>
            {Math.round(progress * 100)}%
          </Text>
        </View>

        <View style={styles.actionRow}>
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: theme.colors.background }]}>
            <Ionicons name="settings" size={16} color={theme.colors.text} />
            <Text style={[styles.actionText, { color: theme.colors.text }]}>Settings</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: theme.colors.background }]}>
            <Ionicons name="analytics" size={16} color={theme.colors.text} />
            <Text style={[styles.actionText, { color: theme.colors.text }]}>Stats</Text>
          </TouchableOpacity>
          <TouchableOpacity style={[styles.actionButton, { backgroundColor: theme.colors.background }]}>
            <Ionicons name="share" size={16} color={theme.colors.text} />
            <Text style={[styles.actionText, { color: theme.colors.text }]}>Share</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  const renderCreateForm = () => (
    <View style={[styles.createForm, { backgroundColor: theme.colors.surface }]}>
      <Text style={[styles.formTitle, { color: theme.colors.text }]}>Create Dispenser</Text>
      
      <View style={styles.formField}>
        <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}>Name</Text>
        <TextInput
          style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
          placeholder="Dispenser name"
          placeholderTextColor={theme.colors.textSecondary}
          value={newDispenser.name}
          onChangeText={(text) => setNewDispenser({ ...newDispenser, name: text })}
        />
      </View>

      <View style={styles.formField}>
        <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}>Total Amount</Text>
        <TextInput
          style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
          placeholder="0"
          placeholderTextColor={theme.colors.textSecondary}
          keyboardType="numeric"
          value={newDispenser.totalAmount.toString()}
          onChangeText={(text) => setNewDispenser({ ...newDispenser, totalAmount: parseFloat(text) || 0 })}
        />
      </View>

      <View style={styles.formField}>
        <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}>Recipients</Text>
        <TextInput
          style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
          placeholder="100"
          placeholderTextColor={theme.colors.textSecondary}
          keyboardType="numeric"
          value={newDispenser.recipientsCount.toString()}
          onChangeText={(text) => setNewDispenser({ ...newDispenser, recipientsCount: parseInt(text) || 0 })}
        />
      </View>

      <View style={styles.formField}>
        <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}>Mode</Text>
        <View style={styles.modeSelector}>
          {(['physical', 'digital'] as const).map(mode => (
            <TouchableOpacity
              key={mode}
              style={[
                styles.modeButton,
                { 
                  backgroundColor: newDispenser.mode === mode 
                    ? theme.colors.primary 
                    : theme.colors.background,
                },
              ]}
              onPress={() => setNewDispenser({ ...newDispenser, mode })}
            >
              <Text style={[
                styles.modeText,
                { color: newDispenser.mode === mode ? '#fff' : theme.colors.text },
              ]}>
                {mode}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.formField}>
        <Text style={[styles.fieldLabel, { color: theme.colors.textSecondary }]}>Distribution</Text>
        <View style={styles.modeSelector}>
          {(['scatter', 'accurate', 'layers'] as const).map(mode => (
            <TouchableOpacity
              key={mode}
              style={[
                styles.modeButton,
                { 
                  backgroundColor: newDispenser.distributionMode === mode 
                    ? theme.colors.primary 
                    : theme.colors.background,
                },
              ]}
              onPress={() => setNewDispenser({ ...newDispenser, distributionMode: mode })}
            >
              <Text style={[
                styles.modeText,
                { color: newDispenser.distributionMode === mode ? '#fff' : theme.colors.text },
              ]}>
                {mode}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.formActions}>
        <TouchableOpacity
          style={[styles.cancelButton, { backgroundColor: theme.colors.background }]}
          onPress={() => setShowCreateForm(false)}
        >
          <Text style={[styles.cancelText, { color: theme.colors.text }]}>Cancel</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.createButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleCreateDispenser}
        >
          <Text style={styles.createText}>Create</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Dispenser" userPYBalance={0} />

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        {/* Create Button */}
        {!showCreateForm && (
          <TouchableOpacity
            style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => setShowCreateForm(true)}
          >
            <Ionicons name="add" size={24} color="#fff" />
            <Text style={styles.addButtonText}>Create Dispenser</Text>
          </TouchableOpacity>
        )}

        {/* Create Form */}
        {showCreateForm && renderCreateForm()}

        {/* Dispensers List */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Your Dispensers
          </Text>
          {dispensers.map(renderDispenserCard)}
        </View>

        {/* Info */}
        <View style={[styles.infoCard, { backgroundColor: theme.colors.surface }]}>
          <Ionicons name="information-circle" size={20} color={theme.colors.primary} />
          <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
            Minimum 0.01 (1 cent) per claim for crypto airdrops, pegged to USDM + COIN basket. 
            Coins go directly to wallets - no platform fees.
          </Text>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
    padding: 16,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    gap: 8,
    marginBottom: 16,
  },
  addButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  dispenserCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  dispenserHeader: {
    marginBottom: 12,
  },
  dispenserTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  dispenserName: {
    fontSize: 18,
    fontWeight: '600',
  },
  badgeRow: {
    flexDirection: 'row',
    gap: 8,
  },
  badge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
  },
  stat: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 2,
  },
  progressContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 12,
  },
  progressBar: {
    flex: 1,
    height: 6,
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    minWidth: 36,
    textAlign: 'right',
  },
  actionRow: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 10,
    borderRadius: 8,
    gap: 6,
  },
  actionText: {
    fontSize: 12,
    fontWeight: '500',
  },
  createForm: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  formField: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 14,
    marginBottom: 8,
  },
  input: {
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
  },
  modeSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  modeButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  modeText: {
    fontSize: 14,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  formActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  cancelButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelText: {
    fontSize: 16,
    fontWeight: '500',
  },
  createButton: {
    flex: 1,
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
  },
  createText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  infoCard: {
    flexDirection: 'row',
    padding: 16,
    borderRadius: 12,
    gap: 12,
    marginBottom: 32,
  },
  infoText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 18,
  },
});

export default DispenserScreen;

