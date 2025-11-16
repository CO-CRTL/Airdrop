/**
 * Cloud Expansion View
 * Shows detailed view when clicking on a cloud
 * Displays: Top operators/nodes, per service breakdown, cloud totals, user totals per provider
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import CloudNetworkService, { CloudNetworkStats, Operator, ServiceBreakdown, UserProviderTotals } from '../../services/CloudNetworkService';
import DataScalingService from '../../services/DataScalingService';

interface CloudExpansionViewProps {
  cloud: CloudNetworkStats;
  visible: boolean;
  onClose: () => void;
}

const CloudExpansionView: React.FC<CloudExpansionViewProps> = ({ cloud, visible, onClose }) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [operators, setOperators] = useState<Operator[]>([]);
  const [services, setServices] = useState<ServiceBreakdown[]>([]);
  const [userTotals, setUserTotals] = useState<UserProviderTotals | null>(null);
  const [loading, setLoading] = useState(true);
  const scalingService = DataScalingService.getInstance();

  useEffect(() => {
    if (visible) {
      loadCloudDetails();
    }
  }, [visible, cloud.cloudId]);

  const loadCloudDetails = async () => {
    try {
      setLoading(true);
      const service = CloudNetworkService.getInstance();
      
      const [ops, svcs, totals] = await Promise.all([
        service.getCloudOperators(cloud.cloudId),
        Promise.resolve(cloud.services), // Services are already in cloud object
        user?.userId ? service.getUserProviderTotals(user.userId) : Promise.resolve(null),
      ]);

      setOperators(ops);
      setServices(svcs);
      setUserTotals(totals);
    } catch (error) {
      console.error('Error loading cloud details:', error);
    } finally {
      setLoading(false);
    }
  };

  if (!visible) return null;

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onClose}>
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.title, { color: theme.colors.text }]}>{cloud.name}</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        {loading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : (
          <ScrollView style={styles.scrollView}>
            {/* Top Operators/Nodes */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Top Operators/Nodes</Text>
              {operators.map(op => (
                <OperatorCard key={op.id} operator={op} />
              ))}
            </View>

            {/* Per Service Breakdown */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Per Service Breakdown</Text>
              {services.map(service => (
                <ServiceCard key={service.id} service={service} />
              ))}
            </View>

            {/* Cloud Totals */}
            <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Cloud Totals</Text>
              <View style={styles.totalsGrid}>
                <View style={styles.totalItem}>
                  <Text style={[styles.totalLabel, { color: theme.colors.textSecondary }]}>$ from Cloud</Text>
                  <Text style={[styles.totalValue, { color: theme.colors.text }]}>
                    ${cloud.referralDollarsGenerated.toLocaleString()}
                  </Text>
                </View>
                <View style={styles.totalItem}>
                  <Text style={[styles.totalLabel, { color: theme.colors.textSecondary }]}>Downtime</Text>
                  <Text style={[styles.totalValue, { color: theme.colors.text }]}>
                    {cloud.downtime.toFixed(2)}%
                  </Text>
                </View>
                <View style={styles.totalItem}>
                  <Text style={[styles.totalLabel, { color: theme.colors.textSecondary }]}>Total qp</Text>
                  <Text style={[styles.totalValue, { color: theme.colors.text }]}>
                    {cloud.qpGenerated.toLocaleString()}
                  </Text>
                </View>
                <View style={styles.totalItem}>
                  <Text style={[styles.totalLabel, { color: theme.colors.textSecondary }]}>qp from Validation</Text>
                  <Text style={[styles.totalValue, { color: theme.colors.text }]}>
                    {cloud.qpFromValidation.toLocaleString()}
                  </Text>
                </View>
                <View style={styles.totalItem}>
                  <Text style={[styles.totalLabel, { color: theme.colors.textSecondary }]}>qp from Living Actions</Text>
                  <Text style={[styles.totalValue, { color: theme.colors.text }]}>
                    {cloud.qpFromLivingActions.toLocaleString()}
                  </Text>
                </View>
              </View>
            </View>

            {/* Your Totals Per Provider */}
            {userTotals && (
              <View style={[styles.section, { backgroundColor: theme.colors.surface }]}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Your Totals Per Provider</Text>
                {userTotals.providers.map(provider => (
                  <ProviderTotalCard key={provider.providerId} provider={provider} />
                ))}
              </View>
            )}
          </ScrollView>
        )}
      </View>
    </Modal>
  );
};

interface OperatorCardProps {
  operator: Operator;
}

const OperatorCard: React.FC<OperatorCardProps> = ({ operator }) => {
  const { theme } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.background }]}>
      <View style={styles.cardHeader}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>{operator.name}</Text>
        <Text style={[styles.rankBadge, { color: theme.colors.primary }]}>Rank #{operator.rank}</Text>
      </View>

      <View style={styles.cardStats}>
        <View style={styles.cardStat}>
          <Text style={[styles.cardStatLabel, { color: theme.colors.textSecondary }]}>Downtime/Uptime</Text>
          <Text style={[styles.cardStatValue, { color: theme.colors.text }]}>
            {operator.downtime.toFixed(2)}% / {operator.uptime.toFixed(2)}%
          </Text>
        </View>
        <View style={styles.cardStat}>
          <Text style={[styles.cardStatLabel, { color: theme.colors.textSecondary }]}>Profits</Text>
          <Text style={[styles.cardStatValue, { color: theme.colors.text }]}>
            ${operator.profits.toLocaleString()}
          </Text>
        </View>
        <View style={styles.cardStat}>
          <Text style={[styles.cardStatLabel, { color: theme.colors.textSecondary }]}>Blocks</Text>
          <Text style={[styles.cardStatValue, { color: theme.colors.text }]}>
            {operator.blocks.toLocaleString()}
          </Text>
        </View>
        <View style={styles.cardStat}>
          <Text style={[styles.cardStatLabel, { color: theme.colors.textSecondary }]}>Fees</Text>
          <Text style={[styles.cardStatValue, { color: theme.colors.text }]}>
            {operator.fees.toFixed(4)}%
          </Text>
        </View>
        <View style={styles.cardStat}>
          <Text style={[styles.cardStatLabel, { color: theme.colors.textSecondary }]}>Chains</Text>
          <Text style={[styles.cardStatValue, { color: theme.colors.text }]}>
            {operator.chains.join(', ')}
          </Text>
        </View>
        <View style={styles.cardStat}>
          <Text style={[styles.cardStatLabel, { color: theme.colors.textSecondary }]}>qp</Text>
          <Text style={[styles.cardStatValue, { color: theme.colors.text }]}>
            {operator.qp.toLocaleString()}
          </Text>
        </View>
        <View style={styles.cardStat}>
          <Text style={[styles.cardStatLabel, { color: theme.colors.textSecondary }]}>Coins Earned</Text>
          <Text style={[styles.cardStatValue, { color: theme.colors.text }]}>
            {operator.coinsEarned.toLocaleString()}
          </Text>
        </View>
        <View style={styles.cardStat}>
          <Text style={[styles.cardStatLabel, { color: theme.colors.textSecondary }]}>Airdrops Validated</Text>
          <Text style={[styles.cardStatValue, { color: theme.colors.text }]}>
            {operator.airdropsValidated.toLocaleString()}
          </Text>
        </View>
      </View>
    </View>
  );
};

interface ServiceCardProps {
  service: ServiceBreakdown;
}

const ServiceCard: React.FC<ServiceCardProps> = ({ service }) => {
  const { theme } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.cardTitle, { color: theme.colors.text }]}>{service.serviceName}</Text>
      <View style={styles.serviceStats}>
        <View style={styles.serviceStat}>
          <Text style={[styles.serviceStatLabel, { color: theme.colors.textSecondary }]}>Shared Amount</Text>
          <Text style={[styles.serviceStatValue, { color: theme.colors.text }]}>
            ${service.sharedAmount.toLocaleString()}
          </Text>
        </View>
        <View style={styles.serviceStat}>
          <Text style={[styles.serviceStatLabel, { color: theme.colors.textSecondary }]}>Chain Share (5+ for chain)</Text>
          <Text style={[styles.serviceStatValue, { color: theme.colors.text }]}>
            {service.chainShare.toFixed(2)}%
          </Text>
        </View>
        <View style={styles.serviceStat}>
          <Text style={[styles.serviceStatLabel, { color: theme.colors.textSecondary }]}>Chains</Text>
          <Text style={[styles.serviceStatValue, { color: theme.colors.text }]}>
            {service.chains.join(', ')}
          </Text>
        </View>
        <View style={styles.serviceStat}>
          <Text style={[styles.serviceStatLabel, { color: theme.colors.textSecondary }]}>qp Generated</Text>
          <Text style={[styles.serviceStatValue, { color: theme.colors.text }]}>
            {service.qpGenerated.toLocaleString()}
          </Text>
        </View>
        <View style={styles.serviceStat}>
          <Text style={[styles.serviceStatLabel, { color: theme.colors.textSecondary }]}>Revenue</Text>
          <Text style={[styles.serviceStatValue, { color: theme.colors.text }]}>
            ${service.revenue.toLocaleString()}
          </Text>
        </View>
      </View>
    </View>
  );
};

interface ProviderTotalCardProps {
  provider: UserProviderTotals['providers'][0];
}

const ProviderTotalCard: React.FC<ProviderTotalCardProps> = ({ provider }) => {
  const { theme } = useTheme();

  return (
    <View style={[styles.card, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.cardTitle, { color: theme.colors.text }]}>{provider.providerName}</Text>
      <View style={styles.providerStats}>
        <View style={styles.providerStat}>
          <Text style={[styles.providerStatLabel, { color: theme.colors.textSecondary }]}>Total Revenue</Text>
          <Text style={[styles.providerStatValue, { color: theme.colors.text }]}>
            ${provider.totalRevenue.toLocaleString()}
          </Text>
        </View>
        <View style={styles.providerStat}>
          <Text style={[styles.providerStatLabel, { color: theme.colors.textSecondary }]}>Total qp</Text>
          <Text style={[styles.providerStatValue, { color: theme.colors.text }]}>
            {provider.totalQP.toLocaleString()}
          </Text>
        </View>
        <View style={styles.providerStat}>
          <Text style={[styles.providerStatLabel, { color: theme.colors.textSecondary }]}>Downtime</Text>
          <Text style={[styles.providerStatValue, { color: theme.colors.text }]}>
            {provider.totalDowntime.toFixed(2)}%
          </Text>
        </View>
        <View style={styles.providerStat}>
          <Text style={[styles.providerStatLabel, { color: theme.colors.textSecondary }]}>Chains</Text>
          <Text style={[styles.providerStatValue, { color: theme.colors.text }]}>
            {provider.chains.join(', ')}
          </Text>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  section: {
    padding: 16,
    margin: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  card: {
    padding: 12,
    marginBottom: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  cardTitle: {
    fontSize: 16,
    fontWeight: '600',
  },
  rankBadge: {
    fontSize: 12,
    fontWeight: '600',
  },
  cardStats: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  cardStat: {
    flex: 1,
    minWidth: '45%',
  },
  cardStatLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  cardStatValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  serviceStats: {
    gap: 8,
  },
  serviceStat: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  serviceStatLabel: {
    fontSize: 12,
  },
  serviceStatValue: {
    fontSize: 14,
    fontWeight: '600',
  },
  totalsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  totalItem: {
    flex: 1,
    minWidth: '45%',
    padding: 12,
    borderRadius: 8,
    backgroundColor: '#F9FAFB',
  },
  totalLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  totalValue: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  providerStats: {
    gap: 8,
  },
  providerStat: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 4,
  },
  providerStatLabel: {
    fontSize: 12,
  },
  providerStatValue: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default CloudExpansionView;

