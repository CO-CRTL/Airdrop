/**
 * EDI Calculator Component
 * - Learn the formula
 * - Input solutions to see outcome
 * - When setting up chain via operator in streamlined setup process
 * - Est cost based on other Operators 30d window costs (20% of on-chain fees for Cardano + IAG if added)
 * - Creates estimated revenue
 * - Cloud solutions have transparent pricing
 * - Makes it profitable to be decentralized for everyone
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import EdinburghDecentralisationIndexService, { EDICalculationData } from '../../services/EdinburghDecentralisationIndexService';
import EDIShapeVisual from '../edi/EDIShapeVisual';

interface EDICalculatorProps {
  visible: boolean;
  onClose: () => void;
  onSetupChain?: (config: ChainSetupConfig) => void;
}

interface ChainSetupConfig {
  chainName: string;
  ediData: EDICalculationData;
  estimatedCost: number;
  estimatedRevenue: number;
  operatorCosts: OperatorCostBreakdown;
}

interface OperatorCostBreakdown {
  cardanoFees: number; // 20% of on-chain fees
  iagFees?: number; // If IAG added
  cloudPricing: number; // Transparent cloud solutions pricing
  total30d: number; // Total 30-day window costs
}

const EDICalculator: React.FC<EDICalculatorProps> = ({
  visible,
  onClose,
  onSetupChain,
}) => {
  const [mode, setMode] = useState<'learn' | 'calculate' | 'setup'>('learn');
  const [chainInput, setChainInput] = useState('');
  const [scoreInput, setScoreInput] = useState('');
  const [ediData, setEdiData] = useState<EDICalculationData>({});
  const [calculatedScore, setCalculatedScore] = useState<number | null>(null);
  const [estimatedCost, setEstimatedCost] = useState<number>(0);
  const [estimatedRevenue, setEstimatedRevenue] = useState<number>(0);
  const [operatorCosts, setOperatorCosts] = useState<OperatorCostBreakdown | null>(null);

  useEffect(() => {
    if (mode === 'setup') {
      calculateOperatorCosts();
    }
  }, [ediData, mode]);

  const calculateOperatorCosts = async () => {
    // Get average operator costs from 30-day window
    // 20% of on-chain fees for Cardano + IAG if added
    const avgCardanoFees = 1000; // TODO: Get from actual operator data
    const cardanoFees = avgCardanoFees * 0.2; // 20%
    const iagFees = ediData.nodeCount && ediData.nodeCount > 0 ? 500 : 0; // If IAG added
    const cloudPricing = 200; // Transparent cloud solutions pricing

    const costs: OperatorCostBreakdown = {
      cardanoFees,
      iagFees,
      cloudPricing,
      total30d: cardanoFees + (iagFees || 0) + cloudPricing,
    };

    setOperatorCosts(costs);
    setEstimatedCost(costs.total30d);

    // Estimate revenue based on EDI score and network size
    const revenue = calculatedScore ? calculatedScore * 10 : 0; // TODO: Better revenue calculation
    setEstimatedRevenue(revenue);
  };

  const handleCalculateFromChain = async () => {
    try {
      const ediService = EdinburghDecentralisationIndexService;
      // Calculate EDI for the chain
      const ediScore = await ediService.calculateEDI(
        chainInput,
        'chain',
        ediData
      );
      setCalculatedScore(ediScore.score);
    } catch (error) {
      console.error('Error calculating EDI:', error);
    }
  };

  const handleCalculateFromScore = async () => {
    const score = parseFloat(scoreInput);
    if (!isNaN(score) && score >= 0 && score <= 100) {
      setCalculatedScore(score);
      // Reverse engineer EDI data from score (simplified)
      // TODO: Implement reverse calculation
    }
  };

  const handleSetupChain = () => {
    if (!chainInput || !calculatedScore) return;

    const config: ChainSetupConfig = {
      chainName: chainInput,
      ediData,
      estimatedCost,
      estimatedRevenue,
      operatorCosts: operatorCosts!,
    };

    onSetupChain?.(config);
    onClose();
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalContainer}>
        <View style={styles.modalContent}>
          <View style={styles.header}>
            <Text style={styles.title}>EDI Calculator</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Mode Selector */}
          <View style={styles.modeSelector}>
            <TouchableOpacity
              style={[styles.modeButton, mode === 'learn' && styles.modeButtonActive]}
              onPress={() => setMode('learn')}
            >
              <Text style={[styles.modeButtonText, mode === 'learn' && styles.modeButtonTextActive]}>
                Learn Formula
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeButton, mode === 'calculate' && styles.modeButtonActive]}
              onPress={() => setMode('calculate')}
            >
              <Text style={[styles.modeButtonText, mode === 'calculate' && styles.modeButtonTextActive]}>
                Calculate
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modeButton, mode === 'setup' && styles.modeButtonActive]}
              onPress={() => setMode('setup')}
            >
              <Text style={[styles.modeButtonText, mode === 'setup' && styles.modeButtonTextActive]}>
                Setup Chain
              </Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {mode === 'learn' && (
              <View style={styles.learnSection}>
                <Text style={styles.sectionTitle}>EDI Formula</Text>
                <Text style={styles.formulaText}>
                  EDI = (Governance + Infrastructure + Ownership + Data + Network) / 5
                </Text>
                <Text style={styles.description}>
                  Each component is scored 0-100 based on decentralization metrics:
                </Text>
                <View style={styles.componentList}>
                  <Text style={styles.componentItem}>• Governance: DAO structure, voting mechanisms</Text>
                  <Text style={styles.componentItem}>• Infrastructure: Node distribution, geographic spread</Text>
                  <Text style={styles.componentItem}>• Ownership: Token distribution, holder diversity</Text>
                  <Text style={styles.componentItem}>• Data: Storage type, replication, access control</Text>
                  <Text style={styles.componentItem}>• Network: Topology, connection density, redundancy</Text>
                </View>
                <Text style={styles.description}>
                  TRUE EDI = (Wallet EDI + Chains EDI) / 2
                </Text>
              </View>
            )}

            {mode === 'calculate' && (
              <View style={styles.calculateSection}>
                <Text style={styles.sectionTitle}>Calculate EDI</Text>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Input Chain Name</Text>
                  <TextInput
                    style={styles.input}
                    value={chainInput}
                    onChangeText={setChainInput}
                    placeholder="Enter chain name or ID"
                  />
                  <TouchableOpacity
                    style={styles.calculateButton}
                    onPress={handleCalculateFromChain}
                  >
                    <Text style={styles.calculateButtonText}>Calculate EDI Score</Text>
                  </TouchableOpacity>
                </View>

                <View style={styles.divider} />

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Or Input EDI Score</Text>
                  <TextInput
                    style={styles.input}
                    value={scoreInput}
                    onChangeText={setScoreInput}
                    placeholder="0-100"
                    keyboardType="numeric"
                  />
                  <TouchableOpacity
                    style={styles.calculateButton}
                    onPress={handleCalculateFromScore}
                  >
                    <Text style={styles.calculateButtonText}>Find Matching Chains</Text>
                  </TouchableOpacity>
                </View>

                {calculatedScore !== null && (
                  <View style={styles.resultCard}>
                    <Text style={styles.resultLabel}>EDI Score</Text>
                    <Text style={styles.resultValue}>{calculatedScore.toFixed(1)}</Text>
                  </View>
                )}
              </View>
            )}

            {mode === 'setup' && (
              <View style={styles.setupSection}>
                <Text style={styles.sectionTitle}>Setup Chain via Operator</Text>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Chain Name</Text>
                  <TextInput
                    style={styles.input}
                    value={chainInput}
                    onChangeText={setChainInput}
                    placeholder="Enter chain name"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Node Count</Text>
                  <TextInput
                    style={styles.input}
                    value={ediData.nodeCount?.toString() || ''}
                    onChangeText={(text) => setEdiData({ ...ediData, nodeCount: parseInt(text) || 0 })}
                    placeholder="Number of nodes"
                    keyboardType="numeric"
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Geographic Distribution (0-1)</Text>
                  <TextInput
                    style={styles.input}
                    value={ediData.geographicDistribution?.toString() || ''}
                    onChangeText={(text) => setEdiData({ ...ediData, geographicDistribution: parseFloat(text) || 0 })}
                    placeholder="0.0 - 1.0"
                    keyboardType="numeric"
                  />
                </View>

                {operatorCosts && (
                  <View style={styles.costBreakdown}>
                    <Text style={styles.costTitle}>30-Day Cost Breakdown</Text>
                    <View style={styles.costRow}>
                      <Text style={styles.costLabel}>Cardano Fees (20%):</Text>
                      <Text style={styles.costValue}>${operatorCosts.cardanoFees.toFixed(2)}</Text>
                    </View>
                    {operatorCosts.iagFees && (
                      <View style={styles.costRow}>
                        <Text style={styles.costLabel}>IAG Fees:</Text>
                        <Text style={styles.costValue}>${operatorCosts.iagFees.toFixed(2)}</Text>
                      </View>
                    )}
                    <View style={styles.costRow}>
                      <Text style={styles.costLabel}>Cloud Pricing:</Text>
                      <Text style={styles.costValue}>${operatorCosts.cloudPricing.toFixed(2)}</Text>
                    </View>
                    <View style={[styles.costRow, styles.costTotal]}>
                      <Text style={styles.costLabel}>Total:</Text>
                      <Text style={styles.costValue}>${operatorCosts.total30d.toFixed(2)}</Text>
                    </View>
                  </View>
                )}

                {estimatedRevenue > 0 && (
                  <View style={styles.revenueCard}>
                    <Text style={styles.revenueLabel}>Estimated Revenue</Text>
                    <Text style={styles.revenueValue}>${estimatedRevenue.toFixed(2)}</Text>
                    <Text style={styles.revenueNote}>
                      Profit: ${(estimatedRevenue - estimatedCost).toFixed(2)}
                    </Text>
                  </View>
                )}

                <TouchableOpacity
                  style={[styles.setupButton, (!chainInput || !calculatedScore) && styles.setupButtonDisabled]}
                  onPress={handleSetupChain}
                  disabled={!chainInput || !calculatedScore}
                >
                  <Text style={styles.setupButtonText}>Setup Chain</Text>
                </TouchableOpacity>
              </View>
            )}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  closeButton: {
    padding: 4,
  },
  modeSelector: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 8,
  },
  modeButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
  },
  modeButtonActive: {
    backgroundColor: '#3154A5',
  },
  modeButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  modeButtonTextActive: {
    color: '#FFFFFF',
  },
  content: {
    padding: 20,
  },
  learnSection: {
    gap: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  formulaText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3154A5',
    fontFamily: 'monospace',
    marginBottom: 12,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  componentList: {
    marginTop: 12,
    gap: 8,
  },
  componentItem: {
    fontSize: 14,
    color: '#111827',
    lineHeight: 20,
  },
  calculateSection: {
    gap: 20,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#111827',
    marginBottom: 12,
  },
  calculateButton: {
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  calculateButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 16,
  },
  resultCard: {
    backgroundColor: '#F0FDF4',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  resultLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  resultValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#10B981',
  },
  setupSection: {
    gap: 20,
  },
  costBreakdown: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 8,
    marginTop: 16,
  },
  costTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 12,
  },
  costRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  costTotal: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    marginTop: 8,
    paddingTop: 12,
  },
  costLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  costValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  revenueCard: {
    backgroundColor: '#FEF3C7',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 16,
  },
  revenueLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  revenueValue: {
    fontSize: 28,
    fontWeight: '700',
    color: '#F59E0B',
  },
  revenueNote: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  setupButton: {
    backgroundColor: '#3154A5',
    paddingVertical: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 24,
  },
  setupButtonDisabled: {
    backgroundColor: '#9CA3AF',
    opacity: 0.5,
  },
  setupButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
});

export default EDICalculator;

