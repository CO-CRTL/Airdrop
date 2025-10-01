import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../Card';
import MiningSystemService from '../../services/MiningSystemService';

interface LiveMiningRateDisplayProps {
  miningRates: any;
  totalRate: number;
  breakdown: any;
}

const LiveMiningRateDisplay: React.FC<LiveMiningRateDisplayProps> = ({
  miningRates,
  totalRate,
  breakdown
}) => {
  if (!miningRates) {
    return null;
  }

  const calculation = MiningSystemService.getCalculationBreakdown();
  
  // Format the calculation display
  const formatCalculation = () => {
    const base = calculation.baseTotal;
    const booster = calculation.boosterMultiplier;
    const bonus = calculation.bonusMultiplier;
    const total = calculation.total;
    
    return `${base} × ${booster} × ${bonus} = ${total.toFixed(1)} CO/day`;
  };

  return (
    <View style={styles.container}>
      {/* Main Formula Display */}
      <Card title="Mining Rate Formula">
        <View style={styles.formulaContainer}>
          <Text style={styles.formulaText}>
            {formatCalculation()}
          </Text>
          <Text style={styles.formulaLabel}>
            Base × Booster × Bonus = CO/day
          </Text>
        </View>
      </Card>

      {/* Base Stats */}
      <Card title="Base">
        <View style={styles.statsContainer}>
          <View style={styles.statRow}>
            <View style={styles.statLabelContainer}>
              <Ionicons name="wallet-outline" size={16} color="#6B7280" />
              <Text style={styles.statLabel}>Connect</Text>
            </View>
            <Text style={styles.statValue}>
              {miningRates.baseRates.connect > 0 ? '1' : '0'} × 10 = {miningRates.baseRates.connect}
            </Text>
          </View>
          <Text style={styles.statDescription}>
            Login to AD, verifying wallet to sign proof of ownership.
          </Text>
          
          <View style={styles.statRow}>
            <View style={styles.statLabelContainer}>
              <Ionicons name="flash-outline" size={16} color="#6B7280" />
              <Text style={styles.statLabel}>Active</Text>
            </View>
            <Text style={styles.statValue}>
              {miningRates.baseRates.active > 0 ? '1' : '0'} × 10 = {miningRates.baseRates.active}
            </Text>
          </View>
          <Text style={styles.statDescription}>
            Sign an on-chain transaction for 1 ADA + Cardano on-chain Network fee.
          </Text>
        </View>
      </Card>

      {/* Boosters */}
      <Card title="Boosters">
        <View style={styles.statsContainer}>
          <View style={styles.statRow}>
            <View style={styles.statLabelContainer}>
              <Ionicons name="wallet-outline" size={16} color="#6B7280" />
              <Text style={styles.statLabel}>Connect</Text>
            </View>
            <Text style={styles.statValue}>
              {miningRates.boosters.connect.connected ? '1' : '0'}
            </Text>
          </View>
          
          <View style={styles.statRow}>
            <View style={styles.statLabelContainer}>
              <Ionicons name="people-outline" size={16} color="#6B7280" />
              <Text style={styles.statLabel}>Circle of Trust</Text>
            </View>
            <Text style={styles.statValue}>
              {miningRates.boosters.circleOfTrust.members} × 0.14285714285 = {miningRates.boosters.circleOfTrust.total.toFixed(6)}
            </Text>
          </View>
          <Text style={styles.statDescription}>
            You must have 7 members online each day. The magic number Snek has cemented in Cardano culture.
          </Text>
          
          <View style={styles.statRow}>
            <View style={styles.statLabelContainer}>
              <Ionicons name="flash-outline" size={16} color="#6B7280" />
              <Text style={styles.statLabel}>Active</Text>
            </View>
            <Text style={styles.statValue}>
              {miningRates.boosters.active.hasTransaction ? '1' : '0'} × 1 = {miningRates.boosters.active.total}
            </Text>
          </View>
          <Text style={styles.statDescription}>
            Gain a major boost by confirming an on-chain confirmation each Cardano Epoch with a 1 ADA value combined with real-time dynamic transaction fee, fueling the Cardano treasury and unlocking CNA rewards.
          </Text>
        </View>
      </Card>

      {/* Bonuses */}
      <Card title="Bonuses">
        <View style={styles.statsContainer}>
          <View style={styles.statRow}>
            <View style={styles.statLabelContainer}>
              <Ionicons name="wallet-outline" size={16} color="#6B7280" />
              <Text style={styles.statLabel}>Connect</Text>
            </View>
            <Text style={styles.statValue}>
              {(miningRates.bonuses.connect * 100).toFixed(0)}%
            </Text>
          </View>
          
          <View style={styles.statRow}>
            <View style={styles.statLabelContainer}>
              <Ionicons name="link-outline" size={16} color="#6B7280" />
              <Text style={styles.statLabel}>Bonds</Text>
            </View>
            <Text style={styles.statValue}>
              {miningRates.bonuses.bonds.count} × 1% = {(miningRates.bonuses.bonds.total * 100).toFixed(0)}%
            </Text>
          </View>
          <Text style={styles.statDescription}>
            Bonds are the platform's friends list. Once you have 100 bonds online each day you receive the max bonus.
          </Text>
          
          <View style={styles.statRow}>
            <View style={styles.statLabelContainer}>
              <Ionicons name="link-outline" size={16} color="#6B7280" />
              <Text style={styles.statLabel}>Chain</Text>
            </View>
            <Text style={styles.statValue}>
              {miningRates.bonuses.chain.consecutiveWindows} × 1% = {(miningRates.bonuses.chain.total * 100).toFixed(0)}%
            </Text>
          </View>
          <Text style={styles.statDescription}>
            Each consecutive day online rewards a 1% increase, lost once the chain is broken.
          </Text>
        </View>
      </Card>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 16,
  },
  formulaContainer: {
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F8FAFC',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  formulaText: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1E293B',
    marginBottom: 4,
  },
  formulaLabel: {
    fontSize: 14,
    color: '#64748B',
    fontWeight: '500',
  },
  statsContainer: {
    gap: 12,
  },
  statRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 4,
  },
  statLabelContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  statLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
  },
  statValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'right',
  },
  statDescription: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 16,
    marginTop: -4,
    marginBottom: 8,
  },
});

export default LiveMiningRateDisplay;
