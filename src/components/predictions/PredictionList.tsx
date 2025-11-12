/**
 * PredictionList - Display predictions (Your predictions + Available)
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import TMPredictionService, { TMPrediction } from '../../services/TMPredictionService';
import MatchPredictionModal from './MatchPredictionModal';

interface PredictionListProps {
  userId: string;
  userAddress: string;
  mode: 'your' | 'available';
}

const PredictionList: React.FC<PredictionListProps> = ({
  userId,
  userAddress,
  mode,
}) => {
  const { theme } = useTheme();
  const [predictions, setPredictions] = useState<TMPrediction[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedPrediction, setSelectedPrediction] = useState<TMPrediction | null>(null);
  const [showMatchModal, setShowMatchModal] = useState(false);

  useEffect(() => {
    loadPredictions();
  }, [mode, userId]);

  const loadPredictions = async () => {
    setLoading(true);
    try {
      if (mode === 'your') {
        const data = await TMPredictionService.getUserPredictions(userId);
        setPredictions(data);
      } else {
        const data = await TMPredictionService.getAvailablePredictions();
        setPredictions(data);
      }
    } catch (error) {
      console.error('Error loading predictions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleMatch = (prediction: TMPrediction) => {
    setSelectedPrediction(prediction);
    setShowMatchModal(true);
  };

  const renderPrediction = ({ item }: { item: TMPrediction }) => (
    <View style={[styles.predictionCard, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.header}>
        <Text style={[styles.title, { color: theme.colors.text }]}>{item.title}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(item.status) }]}>
          <Text style={styles.statusText}>{item.status.toUpperCase()}</Text>
        </View>
      </View>

      <Text style={[styles.description, { color: theme.colors.textSecondary }]} numberOfLines={2}>
        {item.description}
      </Text>

      <View style={styles.details}>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>Category:</Text>
          <Text style={[styles.detailValue, { color: theme.colors.text }]}>{item.category}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>Target:</Text>
          <Text style={[styles.detailValue, { color: theme.colors.text }]}>
            {item.targetMetric} = {JSON.stringify(item.targetValue)}
          </Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>Stake:</Text>
          <Text style={[styles.detailValue, { color: theme.colors.text }]}>
            {item.stakeAmount} {item.stakeCurrency}
          </Text>
        </View>
        {item.isListed && (
          <View style={styles.detailRow}>
            <Text style={[styles.detailLabel, { color: theme.colors.textSecondary }]}>Listed:</Text>
            <Text style={[styles.detailValue, { color: theme.colors.text }]}>
              {item.listingType} - {item.listingPrice} {item.listingCurrency}
            </Text>
          </View>
        )}
      </View>

      {mode === 'available' && item.status === 'pending' && (
        <TouchableOpacity
          style={[styles.matchButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => handleMatch(item)}
        >
          <Text style={styles.matchButtonText}>Take the Other Side</Text>
        </TouchableOpacity>
      )}
    </View>
  );

  return (
    <View style={styles.container}>
      <FlatList
        data={predictions}
        renderItem={renderPrediction}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl refreshing={loading} onRefresh={loadPredictions} />
        }
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              {mode === 'your' ? 'No predictions yet' : 'No available predictions'}
            </Text>
          </View>
        }
      />

      {selectedPrediction && (
        <MatchPredictionModal
          visible={showMatchModal}
          onClose={() => {
            setShowMatchModal(false);
            setSelectedPrediction(null);
          }}
          prediction={selectedPrediction}
          userId={userId}
          userAddress={userAddress}
          onSuccess={() => {
            loadPredictions();
            setShowMatchModal(false);
          }}
        />
      )}
    </View>
  );
};

const getStatusColor = (status: string): string => {
  switch (status) {
    case 'pending':
      return '#fbbf24';
    case 'matched':
      return '#3b82f6';
    case 'active':
      return '#10b981';
    case 'resolved':
      return '#6b7280';
    default:
      return '#9ca3af';
  }
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  predictionCard: {
    padding: 16,
    margin: 12,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    flex: 1,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  description: {
    fontSize: 14,
    marginBottom: 12,
  },
  details: {
    gap: 6,
  },
  detailRow: {
    flexDirection: 'row',
    gap: 8,
  },
  detailLabel: {
    fontSize: 12,
    fontWeight: '600',
  },
  detailValue: {
    fontSize: 12,
    flex: 1,
  },
  matchButton: {
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  matchButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '600',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
  },
});

export default PredictionList;

