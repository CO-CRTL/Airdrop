/**
 * Check Tab Component
 * 
 * Quality Points (QP) Check-in/Check-out interface
 * - Check-in: Manual QP refresh on wallet
 * - Check-out: Mint trophies via Dispenser, burn CO
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import QualityPointsService from '../../services/QualityPointsService';
import TrophyService from '../../services/TrophyService';
import { Trophy } from '../../services/TrophyService';
import HouseholdApplianceService from '../../services/HouseholdApplianceService';
import Card from '../Card';
import Button from '../Button';

interface CheckTabProps {
  userId: string;
  walletAddress: string;
  coBalance: number;
  onCheckIn?: () => void;
  onCheckOut?: () => void;
}

const CheckTab: React.FC<CheckTabProps> = ({
  userId,
  walletAddress,
  coBalance,
  onCheckIn,
  onCheckOut,
}) => {
  const { theme } = useTheme();
  const qpService = QualityPointsService.getInstance();
  const trophyService = TrophyService.getInstance();

  const [loading, setLoading] = useState(false);
  const [qpData, setQpData] = useState<{
    manual: { totalQP: number; pendingQP: number; lastCheckIn?: Date };
    auto: { totalQP: number };
    combined: number;
  } | null>(null);
  const [trophies, setTrophies] = useState<Trophy[]>([]);
  const [selectedTrophy, setSelectedTrophy] = useState<Trophy | null>(null);
  const [appliances, setAppliances] = useState<any[]>([]);
  const [applianceEarnings, setApplianceEarnings] = useState<any[]>([]);

  useEffect(() => {
    loadData();
  }, [userId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const applianceService = HouseholdApplianceService.getInstance();
      const [qp, trophiesData, appliancesData, earningsData] = await Promise.all([
        qpService.getTotalQP(userId),
        trophyService.getUserTrophies(userId),
        applianceService.getUserAppliances(userId),
        applianceService.getApplianceEarnings(userId, 'daily'),
      ]);
      setQpData(qp);
      setTrophies(trophiesData);
      setAppliances(appliancesData);
      setApplianceEarnings(earningsData);
    } catch (error) {
      console.error('Error loading QP data:', error);
      Alert.alert('Error', 'Failed to load Quality Points data');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckIn = async () => {
    try {
      setLoading(true);
      
      // Check-in QP (existing)
      const qpResult = await qpService.checkIn(userId);
      
      // Check-in appliances (NEW - pull from providers)
      const applianceService = HouseholdApplianceService.getInstance();
      const applianceResult = await applianceService.checkInAppliances(userId);
      
      const totalQP = qpResult.totalQP + applianceResult.totalQPEarned;
      
      let message = `Added ${qpResult.qpAdded} QP from ${qpResult.interactionsProcessed} interactions`;
      
      if (applianceResult.appliancesChecked > 0) {
        message += `\nAdded ${applianceResult.totalQPEarned} QP from ${applianceResult.appliancesChecked} appliances`;
      }
      
      if (applianceResult.errors && applianceResult.errors.length > 0) {
        message += `\n\nWarnings: ${applianceResult.errors.length} appliance(s) had issues`;
      }
      
      message += `\n\nTotal QP: ${totalQP}`;
      
      Alert.alert(
        'Check-in Complete!',
        message,
        [{ text: 'OK', onPress: () => {
          loadData();
          onCheckIn?.();
        }}]
      );
    } catch (error) {
      console.error('Error checking in:', error);
      Alert.alert('Error', 'Failed to check in');
    } finally {
      setLoading(false);
    }
  };

  const handleCheckOut = async () => {
    if (!selectedTrophy) {
      Alert.alert('Error', 'Please select a trophy to mint');
      return;
    }

    // Simplified: 1 CO = 1 Trophy
    if (coBalance < 1) {
      Alert.alert('Error', `Insufficient CO balance. Need 1 CO, have ${coBalance}`);
      return;
    }

    if (!qpData || qpData.combined < selectedTrophy.points) {
      Alert.alert('Error', `Insufficient QP. Need ${selectedTrophy.points}, have ${qpData?.combined || 0}`);
      return;
    }

    Alert.alert(
      'Confirm Check-out',
      `Mint "${selectedTrophy.name}"?\n\nQP Required: ${selectedTrophy.points}\nCO to Burn: 1 (1 CO = 1 Trophy)`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm',
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              // Simplified: 1 CO = 1 Trophy (no coAmount parameter needed)
              const result = await qpService.checkOut(userId, selectedTrophy.id);
              
              if (result.success) {
                Alert.alert(
                  'Check-out Complete!',
                  `Trophy "${selectedTrophy.name}" minted successfully!\n\nTransaction: ${result.txHash?.substring(0, 20)}...`,
                  [{ text: 'OK', onPress: () => {
                    loadData();
                    setSelectedTrophy(null);
                    onCheckOut?.();
                  }}]
                );
              } else {
                Alert.alert('Error', result.error || 'Failed to check out');
              }
            } catch (error) {
              console.error('Error checking out:', error);
              Alert.alert('Error', 'Failed to check out');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  if (loading && !qpData) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
      </View>
    );
  }

  return (
    <ScrollView 
      style={[styles.container, { backgroundColor: theme.colors.background }]}
      contentContainerStyle={styles.content}
    >
      {/* Check-in Section */}
      <Card title="Check-in" style={styles.section}>
        <View style={styles.qpDisplay}>
          <View style={styles.qpRow}>
            <Text style={[styles.qpLabel, { color: theme.colors.text }]}>Manual QP:</Text>
            <Text style={[styles.qpValue, { color: theme.colors.primary }]}>
              {qpData?.manual.totalQP || 0}
            </Text>
          </View>
          <View style={styles.qpRow}>
            <Text style={[styles.qpLabel, { color: theme.colors.text }]}>Pending QP:</Text>
            <Text style={[styles.qpValue, { color: theme.colors.secondary }]}>
              {qpData?.manual.pendingQP || 0}
            </Text>
          </View>
          <View style={styles.qpRow}>
            <Text style={[styles.qpLabel, { color: theme.colors.text }]}>Auto QP:</Text>
            <Text style={[styles.qpValue, { color: theme.colors.primary }]}>
              {qpData?.auto.totalQP || 0}
            </Text>
          </View>
          <View style={[styles.qpRow, styles.totalRow]}>
            <Text style={[styles.qpLabel, styles.totalLabel, { color: theme.colors.text }]}>
              Total QP:
            </Text>
            <Text style={[styles.qpValue, styles.totalValue, { color: theme.colors.primary }]}>
              {qpData?.combined || 0}
            </Text>
          </View>
        </View>

        <Button
          title="Check-in"
          onPress={handleCheckIn}
          disabled={loading || (qpData?.manual.pendingQP || 0) === 0}
          style={styles.checkInButton}
          icon="checkmark-circle"
        />

        {qpData?.manual.lastCheckIn && (
          <Text style={[styles.lastCheckIn, { color: theme.colors.textSecondary }]}>
            Last check-in: {new Date(qpData.manual.lastCheckIn).toLocaleString()}
          </Text>
        )}
      </Card>

      {/* Check-out Section */}
      <Card title="Check-out" style={styles.section}>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          Mint trophies by burning CO tokens. Each trophy requires QP and CO.
        </Text>

        <View style={styles.coBalance}>
          <Text style={[styles.coLabel, { color: theme.colors.text }]}>CO Balance:</Text>
          <Text style={[styles.coValue, { color: theme.colors.primary }]}>{coBalance}</Text>
        </View>

        <Text style={[styles.trophiesTitle, { color: theme.colors.text }]}>
          Available Trophies:
        </Text>

        <ScrollView style={styles.trophiesList} nestedScrollEnabled>
          {trophies.map((trophy) => {
            const canMint = (qpData?.combined || 0) >= trophy.points;
            const isSelected = selectedTrophy?.id === trophy.id;

            return (
              <TouchableOpacity
                key={trophy.id}
                style={[
                  styles.trophyItem,
                  isSelected && { backgroundColor: theme.colors.primary + '20', borderColor: theme.colors.primary },
                  { borderColor: theme.colors.border },
                ]}
                onPress={() => {
                  setSelectedTrophy(trophy);
                }}
                disabled={!canMint}
              >
                <View style={styles.trophyHeader}>
                  <Ionicons
                    name={trophy.icon as any}
                    size={24}
                    color={isSelected ? theme.colors.primary : theme.colors.text}
                  />
                  <View style={styles.trophyInfo}>
                    <Text style={[styles.trophyName, { color: theme.colors.text }]}>
                      {trophy.name}
                    </Text>
                    <Text style={[styles.trophyDescription, { color: theme.colors.textSecondary }]}>
                      {trophy.description}
                    </Text>
                  </View>
                </View>
                <View style={styles.trophyRequirements}>
                  <View style={styles.requirement}>
                    <Text style={[styles.requirementLabel, { color: theme.colors.textSecondary }]}>
                      QP Required:
                    </Text>
                    <Text
                      style={[
                        styles.requirementValue,
                        { color: canMint ? theme.colors.primary : theme.colors.error },
                      ]}
                    >
                      {trophy.points}
                    </Text>
                  </View>
                  <View style={styles.requirement}>
                    <Text style={[styles.requirementLabel, { color: theme.colors.textSecondary }]}>
                      Rarity:
                    </Text>
                    <Text style={[styles.requirementValue, { color: theme.colors.text }]}>
                      {trophy.rarity}
                    </Text>
                  </View>
                </View>
                {!canMint && (
                  <Text style={[styles.cannotMint, { color: theme.colors.error }]}>
                    Insufficient QP
                  </Text>
                )}
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {selectedTrophy && (
          <View style={styles.checkOutForm}>
            <Text style={[styles.formTitle, { color: theme.colors.text }]}>
              Mint "{selectedTrophy.name}"
            </Text>
            <View style={styles.formRow}>
              <Text style={[styles.formLabel, { color: theme.colors.text }]}>QP Required:</Text>
              <Text style={[styles.formValue, { color: theme.colors.primary }]}>
                {selectedTrophy.points}
              </Text>
            </View>
            <View style={styles.formRow}>
              <Text style={[styles.formLabel, { color: theme.colors.text }]}>CO to Burn:</Text>
              <Text style={[styles.formValue, { color: theme.colors.secondary }]}>
                1 (1 CO = 1 Trophy)
              </Text>
            </View>
            <Button
              title="Check-out"
              onPress={handleCheckOut}
              disabled={loading || coBalance < 1 || (qpData?.combined || 0) < selectedTrophy.points}
              style={styles.checkOutButton}
              icon="trophy"
            />
          </View>
        )}
      </Card>

      {/* Household Appliances Section */}
      <Card title="Household Appliances 💡" style={styles.section}>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          Your appliances are earning QP! Smart devices automatically track energy savings and efficiency.
        </Text>

        {appliances.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="home-outline" size={48} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyStateText, { color: theme.colors.textSecondary }]}>
              No appliances connected yet
            </Text>
            <Text style={[styles.emptyStateSubtext, { color: theme.colors.textSecondary }]}>
              Connect smart appliances to start earning QP automatically
            </Text>
          </View>
        ) : (
          <ScrollView style={styles.appliancesList} nestedScrollEnabled>
            {appliances.map((appliance) => {
              const earnings = applianceEarnings.find(e => e.applianceId === appliance.id);
              return (
                <View
                  key={appliance.id}
                  style={[styles.applianceItem, { borderColor: theme.colors.border }]}
                >
                  <View style={styles.applianceHeader}>
                    <Ionicons
                      name={getApplianceIcon(appliance.type) as any}
                      size={24}
                      color={appliance.isConnected ? theme.colors.primary : theme.colors.textSecondary}
                    />
                    <View style={styles.applianceInfo}>
                      <Text style={[styles.applianceName, { color: theme.colors.text }]}>
                        {appliance.name}
                      </Text>
                      <Text style={[styles.applianceType, { color: theme.colors.textSecondary }]}>
                        {appliance.type.replace('_', ' ')}
                      </Text>
                    </View>
                    <View style={[
                      styles.statusIndicator,
                      { backgroundColor: appliance.isConnected ? '#10B981' : '#EF4444' }
                    ]} />
                  </View>
                    <View style={styles.applianceStats}>
                      <View style={styles.statItem}>
                        <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                          QP Rate:
                        </Text>
                        <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                          {appliance.currentQPRate?.toFixed(1) || '0.0'}/min
                        </Text>
                      </View>
                      <View style={styles.statItem}>
                        <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                          Total QP:
                        </Text>
                        <Text style={[styles.statValue, { color: theme.colors.primary }]}>
                          {appliance.totalQPEarned || 0}
                        </Text>
                      </View>
                      {earnings && earnings.qpEarned > 0 && (
                        <View style={styles.statItem}>
                          <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>
                            Today's QP:
                          </Text>
                          <Text style={[styles.statValue, { color: '#10B981' }]}>
                            +{earnings.qpEarned}
                          </Text>
                        </View>
                      )}
                    </View>
                    <View style={styles.appliancePowerInfo}>
                      <Text style={[styles.powerInfoText, { color: theme.colors.textSecondary }]}>
                        {appliance.powerWatts}W • {appliance.voltage}V • {appliance.amperage?.toFixed(2) || '0.00'}A
                        {appliance.isGreenSource && (
                          <Text style={{ color: '#10B981', fontWeight: 'bold' }}> • 🌱 Green</Text>
                        )}
                      </Text>
                    </View>
                  <View style={styles.applianceStatusRow}>
                    <View style={styles.statusBadge}>
                      <View style={[
                        styles.statusDot,
                        { backgroundColor: appliance.currentState?.isActive ? '#10B981' : '#EF4444' }
                      ]} />
                      <Text style={[styles.statusText, { color: theme.colors.textSecondary }]}>
                        {appliance.currentState?.isActive ? 'Active' : 'Idle'}
                      </Text>
                    </View>
                    {appliance.lastValidatedAt && (
                      <View style={styles.validationBadge}>
                        <Ionicons name="checkmark-circle" size={12} color="#10B981" />
                        <Text style={[styles.validationText, { color: '#10B981' }]}>
                          Validated
                        </Text>
                      </View>
                    )}
                  </View>
                </View>
              );
            })}
          </ScrollView>
        )}

        <Button
          title="Add Appliance"
          onPress={() => {
            Alert.alert('Coming Soon', 'Appliance registration will be available soon!');
          }}
          style={styles.addApplianceButton}
          icon="add-circle-outline"
        />
      </Card>
    </ScrollView>
  );
};

const getApplianceIcon = (type: string): string => {
  const iconMap: Record<string, string> = {
    'thermostat': 'thermometer-outline',
    'smart_light': 'bulb-outline',
    'washing_machine': 'shirt-outline',
    'refrigerator': 'cube-outline',
    'dishwasher': 'water-outline',
    'air_conditioner': 'snow-outline',
    'smart_plug': 'flash-outline',
    'solar_panel': 'sunny-outline',
    'ev_charger': 'battery-charging-outline',
    'smart_meter': 'speedometer-outline',
    'water_heater': 'flame-outline',
    'oven': 'restaurant-outline',
    'dryer': 'sunny-outline',
  };
  return iconMap[type] || 'home-outline';
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    padding: 16,
  },
  section: {
    marginBottom: 16,
  },
  qpDisplay: {
    marginBottom: 16,
  },
  qpRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  qpLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  qpValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  totalRow: {
    marginTop: 8,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  totalLabel: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  totalValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  checkInButton: {
    marginTop: 8,
  },
  lastCheckIn: {
    marginTop: 8,
    fontSize: 12,
    textAlign: 'center',
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  coBalance: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
    marginBottom: 16,
  },
  coLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  coValue: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  trophiesTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  trophiesList: {
    maxHeight: 300,
    marginBottom: 16,
  },
  trophyItem: {
    padding: 12,
    marginBottom: 8,
    borderRadius: 8,
    borderWidth: 2,
  },
  trophyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  trophyInfo: {
    flex: 1,
    marginLeft: 12,
  },
  trophyName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  trophyDescription: {
    fontSize: 14,
  },
  trophyRequirements: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 8,
  },
  requirement: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  requirementLabel: {
    fontSize: 12,
    marginRight: 4,
  },
  requirementValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  cannotMint: {
    marginTop: 8,
    fontSize: 12,
    fontStyle: 'italic',
  },
  checkOutForm: {
    marginTop: 16,
    padding: 16,
    backgroundColor: '#F5F5F5',
    borderRadius: 8,
  },
  formTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  formRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  formLabel: {
    fontSize: 14,
  },
  formValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  checkOutButton: {
    marginTop: 16,
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
  appliancesList: {
    maxHeight: 400,
    marginBottom: 16,
  },
  applianceItem: {
    padding: 12,
    marginBottom: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  applianceHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  applianceInfo: {
    flex: 1,
    marginLeft: 12,
  },
  applianceName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  applianceType: {
    fontSize: 12,
    textTransform: 'capitalize',
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  applianceStats: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  statItem: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  syncButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 8,
    borderRadius: 6,
    marginTop: 8,
  },
  syncButtonText: {
    marginLeft: 6,
    fontSize: 14,
    fontWeight: '600',
  },
  addApplianceButton: {
    marginTop: 8,
  },
  appliancePowerInfo: {
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  powerInfoText: {
    fontSize: 11,
    textAlign: 'center',
  },
  applianceStatusRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: 6,
  },
  statusText: {
    fontSize: 12,
  },
  validationBadge: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  validationText: {
    fontSize: 11,
    marginLeft: 4,
    fontWeight: '600',
  },
});

export default CheckTab;

