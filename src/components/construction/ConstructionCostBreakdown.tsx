/**
 * ConstructionCostBreakdown Component
 * Displays comprehensive cost breakdown for construction projects
 */

import React from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { CostBreakdown, ProjectEstimate } from '../../services/ConstructionCostCalculatorService';

interface ConstructionCostBreakdownProps {
  estimate: ProjectEstimate;
  onViewDetails?: (section: string) => void;
}

const ConstructionCostBreakdown: React.FC<ConstructionCostBreakdownProps> = ({
  estimate,
  onViewDetails
}) => {
  const { theme } = useTheme();
  const { costBreakdown } = estimate;

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  const renderSection = (
    title: string,
    items: Array<{ label: string; value: number; subItems?: Array<{ label: string; value: number }> }>,
    total: number,
    icon: string,
    color: string
  ) => (
    <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.sectionHeader}>
        <Ionicons name={icon as any} size={20} color={color} />
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>{title}</Text>
        <Text style={[styles.sectionTotal, { color: theme.colors.primary }]}>
          {formatCurrency(total)}
        </Text>
      </View>
      <View style={styles.itemsContainer}>
        {items.map((item, index) => (
          <View key={index} style={styles.itemRow}>
            <Text style={[styles.itemLabel, { color: theme.colors.textSecondary }]}>
              {item.label}
            </Text>
            <Text style={[styles.itemValue, { color: theme.colors.text }]}>
              {formatCurrency(item.value)}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );

  return (
    <ScrollView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      {/* Total Cost Card */}
      <View style={[styles.totalCard, { backgroundColor: theme.colors.primary }]}>
        <Text style={styles.totalLabel}>Total Project Cost</Text>
        <Text style={styles.totalAmount}>{formatCurrency(costBreakdown.total)}</Text>
        <Text style={styles.totalSubtext}>
          Includes {costBreakdown.contingency.percentage}% contingency
        </Text>
      </View>

      {/* Materials Section */}
      {renderSection(
        'Materials',
        [
          { label: 'Subtotal', value: costBreakdown.materials.subtotal },
          ...(costBreakdown.materials.bulkSavings > 0
            ? [{ label: 'Bulk Savings', value: -costBreakdown.materials.bulkSavings }]
            : [])
        ],
        costBreakdown.materials.total,
        'cube',
        '#10B981'
      )}

      {/* Labor Section */}
      {renderSection(
        'Labor',
        costBreakdown.labor.workers.map(w => ({
          label: `${w.type} (${w.hours}h @ ${formatCurrency(w.rate)}/hr)`,
          value: w.cost
        })),
        costBreakdown.labor.total,
        'people',
        '#3154A5'
      )}

      {/* Delivery Section */}
      {costBreakdown.delivery.cost > 0 && (
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="car" size={20} color="#F59E0B" />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Delivery</Text>
            <Text style={[styles.sectionTotal, { color: theme.colors.primary }]}>
              {formatCurrency(costBreakdown.delivery.cost)}
            </Text>
          </View>
          <Text style={[styles.deliveryInfo, { color: theme.colors.textSecondary }]}>
            Estimated {costBreakdown.delivery.estimatedDays} days
          </Text>
        </View>
      )}

      {/* Land Section */}
      {costBreakdown.land && (
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="map" size={20} color="#8B5CF6" />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Land</Text>
            <Text style={[styles.sectionTotal, { color: theme.colors.primary }]}>
              {formatCurrency(costBreakdown.land.cost)}
            </Text>
          </View>
          <Text style={[styles.landInfo, { color: theme.colors.textSecondary }]}>
            {costBreakdown.land.address}
          </Text>
        </View>
      )}

      {/* Permits Section */}
      {costBreakdown.permits.cost > 0 && (
        <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.sectionHeader}>
            <Ionicons name="document-text" size={20} color="#EF4444" />
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Permits</Text>
            <Text style={[styles.sectionTotal, { color: theme.colors.primary }]}>
              {formatCurrency(costBreakdown.permits.cost)}
            </Text>
          </View>
          {costBreakdown.permits.estimated && (
            <Text style={[styles.estimatedBadge, { color: theme.colors.textSecondary }]}>
              Estimated
            </Text>
          )}
        </View>
      )}

      {/* Contingency Section */}
      <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.sectionHeader}>
          <Ionicons name="shield" size={20} color="#6366F1" />
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Contingency</Text>
          <Text style={[styles.sectionTotal, { color: theme.colors.primary }]}>
            {formatCurrency(costBreakdown.contingency.amount)}
          </Text>
        </View>
        <Text style={[styles.contingencyInfo, { color: theme.colors.textSecondary }]}>
          {costBreakdown.contingency.percentage}% buffer for unexpected costs
        </Text>
      </View>

      {/* Recommendations */}
      {estimate.recommendations.length > 0 && (
        <View style={[styles.recommendationsSection, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.recommendationsTitle, { color: theme.colors.text }]}>
            Recommendations
          </Text>
          {estimate.recommendations.map((rec, index) => (
            <View key={index} style={styles.recommendationItem}>
              <Ionicons
                name={rec.savings ? "checkmark-circle" : "information-circle"}
                size={16}
                color={rec.savings ? "#10B981" : "#3154A5"}
              />
              <View style={styles.recommendationContent}>
                <Text style={[styles.recommendationText, { color: theme.colors.text }]}>
                  {rec.message}
                </Text>
                {rec.savings && (
                  <Text style={[styles.savingsText, { color: "#10B981" }]}>
                    Save {formatCurrency(rec.savings)}
                  </Text>
                )}
              </View>
            </View>
          ))}
        </View>
      )}

      {/* Timeline */}
      <View style={[styles.timelineSection, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.timelineTitle, { color: theme.colors.text }]}>Project Timeline</Text>
        <Text style={[styles.timelineDuration, { color: theme.colors.textSecondary }]}>
          {estimate.timeline.duration} days
        </Text>
        <View style={styles.phasesContainer}>
          {estimate.timeline.phases.map((phase, index) => (
            <View key={index} style={styles.phaseItem}>
              <Text style={[styles.phaseName, { color: theme.colors.text }]}>
                {phase.phase}
              </Text>
              <Text style={[styles.phaseDuration, { color: theme.colors.textSecondary }]}>
                {phase.duration} days
              </Text>
              <Text style={[styles.phaseCost, { color: theme.colors.primary }]}>
                {formatCurrency(phase.cost)}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  totalCard: {
    padding: 24,
    margin: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  totalLabel: {
    fontSize: 16,
    color: '#FFFFFF',
    opacity: 0.9,
    marginBottom: 8,
  },
  totalAmount: {
    fontSize: 36,
    fontWeight: '700',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  totalSubtext: {
    fontSize: 12,
    color: '#FFFFFF',
    opacity: 0.8,
  },
  section: {
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginLeft: 8,
    flex: 1,
  },
  sectionTotal: {
    fontSize: 18,
    fontWeight: '700',
  },
  itemsContainer: {
    marginTop: 8,
  },
  itemRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  itemLabel: {
    fontSize: 14,
    flex: 1,
  },
  itemValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  deliveryInfo: {
    fontSize: 12,
    marginTop: 4,
  },
  landInfo: {
    fontSize: 12,
    marginTop: 4,
  },
  estimatedBadge: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 4,
  },
  contingencyInfo: {
    fontSize: 12,
    marginTop: 4,
  },
  recommendationsSection: {
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
  },
  recommendationsTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  recommendationItem: {
    flexDirection: 'row',
    marginBottom: 12,
  },
  recommendationContent: {
    flex: 1,
    marginLeft: 8,
  },
  recommendationText: {
    fontSize: 14,
    marginBottom: 4,
  },
  savingsText: {
    fontSize: 12,
    fontWeight: '600',
  },
  timelineSection: {
    margin: 16,
    marginTop: 0,
    padding: 16,
    borderRadius: 12,
    marginBottom: 32,
  },
  timelineTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 4,
  },
  timelineDuration: {
    fontSize: 14,
    marginBottom: 16,
  },
  phasesContainer: {
    gap: 12,
  },
  phaseItem: {
    padding: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  phaseName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  phaseDuration: {
    fontSize: 12,
    marginBottom: 4,
  },
  phaseCost: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default ConstructionCostBreakdown;

