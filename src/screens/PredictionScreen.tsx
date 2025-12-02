/**
 * Prediction Screen
 * - Dedicated page for predictions
 * - Sitting nicely between Analytics and Settings
 * - 0 fees means everyone can do it
 * - Any amount above on-chain fees
 * - Just Yes and No
 * - Any data from platform can be predicted on
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  RefreshControl,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import PredictionPageService, { Prediction } from '../services/PredictionPageService';
import RaidButton from '../components/raiding/RaidButton';
import { useNavigation } from '@react-navigation/native';
import { openChatWithChartShare, generatePredictionDeepLink } from '../utils/chatSharing';

const PredictionScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const navigation = useNavigation();
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [newPrediction, setNewPrediction] = useState({
    dataSource: '',
    question: '',
    stake: '',
    timeframe: '24h',
  });

  const predictionService = PredictionPageService;

  useEffect(() => {
    loadPredictions();
  }, []);

  const loadPredictions = async () => {
    try {
      setLoading(true);
      // Load user's predictions
      // Implementation depends on your data storage
    } catch (error) {
      console.error('Error loading predictions:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSharePrediction = (prediction: Prediction) => {
    openChatWithChartShare(navigation, {
      kind: 'prediction',
      id: prediction.predictionId,
      title: prediction.question,
      timeframe: prediction.timeframe as '24h' | '7d' | '30d' | '1M' | 'ALL',
      deepLink: generatePredictionDeepLink(prediction.predictionId),
    });
  };

  const createPrediction = async () => {
    if (!user) {
      Alert.alert('Error', 'Please log in to create predictions');
      return;
    }

    if (!newPrediction.question || !newPrediction.dataSource || !newPrediction.stake) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    try {
      const result = await predictionService.createPrediction({
        walletAddress: user.userId,
        dataSource: newPrediction.dataSource,
        question: newPrediction.question,
        stake: parseFloat(newPrediction.stake),
        timeframe: newPrediction.timeframe,
      });

      if (result.success) {
        Alert.alert('Success', 'Prediction created!');
        setShowCreateModal(false);
        setNewPrediction({ dataSource: '', question: '', stake: '', timeframe: '24h' });
        loadPredictions();
      } else {
        Alert.alert('Error', result.error || 'Failed to create prediction');
      }
    } catch (error) {
      console.error('Error creating prediction:', error);
      Alert.alert('Error', 'Failed to create prediction');
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { borderBottomColor: theme.colors.border }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>Predictions</Text>
        <TouchableOpacity
          onPress={() => setShowCreateModal(true)}
          style={[styles.createButton, { backgroundColor: theme.colors.primary }]}
        >
          <Ionicons name="add" size={20} color="#fff" />
          <Text style={styles.createButtonText}>Create</Text>
        </TouchableOpacity>
      </View>

      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={loadPredictions} />
        }
      >
        {predictions.length === 0 ? (
          <View style={styles.emptyState}>
            <Ionicons name="analytics-outline" size={48} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No predictions yet
            </Text>
            <Text style={[styles.emptySubtext, { color: theme.colors.textSecondary }]}>
              Create your first prediction on any data from the platform
            </Text>
          </View>
        ) : (
          predictions.map((prediction) => (
            <View
              key={prediction.predictionId}
              style={[styles.predictionCard, { backgroundColor: theme.colors.surface }]}
            >
              <View style={styles.predictionHeader}>
                <Text style={[styles.predictionQuestion, { color: theme.colors.text }]}>
                  {prediction.question}
                </Text>
                <View style={styles.predictionHeaderRight}>
                  <TouchableOpacity
                    style={styles.shareButton}
                    onPress={() => handleSharePrediction(prediction)}
                  >
                    <Ionicons name="share-outline" size={18} color={theme.colors.textSecondary} />
                  </TouchableOpacity>
                  <View style={styles.predictionBadge}>
                    <Text style={[styles.badgeText, { color: theme.colors.primary }]}>
                      {prediction.outcome || 'Pending'}
                    </Text>
                  </View>
                </View>
              </View>
              <Text style={[styles.dataSource, { color: theme.colors.textSecondary }]}>
                Data: {prediction.dataSource}
              </Text>
              <View style={styles.predictionInfo}>
                <View style={styles.infoItem}>
                  <Ionicons name="cash" size={16} color={theme.colors.textSecondary} />
                  <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                    {prediction.stake} ADA
                  </Text>
                </View>
                <View style={styles.infoItem}>
                  <Ionicons name="time" size={16} color={theme.colors.textSecondary} />
                  <Text style={[styles.infoText, { color: theme.colors.textSecondary }]}>
                    {prediction.timeframe}
                  </Text>
                </View>
              </View>
              <View style={styles.optionsContainer}>
                <TouchableOpacity
                  style={[styles.optionButton, { backgroundColor: '#10B981' + '20' }]}
                >
                  <Text style={[styles.optionText, { color: '#10B981' }]}>Yes</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.optionButton, { backgroundColor: '#EF4444' + '20' }]}
                >
                  <Text style={[styles.optionText, { color: '#EF4444' }]}>No</Text>
                </TouchableOpacity>
              </View>
              
              {/* Raid Button for Predictions */}
              {user?.userId && (
                <View style={styles.raidContainer}>
                  <RaidButton
                    targetId={prediction.predictionId}
                    targetType="prediction"
                    targetTitle={prediction.question}
                    metadata={{
                      side: 'yes', // Default, user can change
                      amount: prediction.stake,
                    }}
                  />
                </View>
              )}
            </View>
          ))
        )}
      </ScrollView>

      {/* Create Prediction Modal */}
      {showCreateModal && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Create Prediction
              </Text>
              <TouchableOpacity onPress={() => setShowCreateModal(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              placeholder="Data Source (e.g., ADA Price)"
              placeholderTextColor={theme.colors.textSecondary}
              value={newPrediction.dataSource}
              onChangeText={(text) => setNewPrediction({ ...newPrediction, dataSource: text })}
            />

            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              placeholder="Question (e.g., Will ADA reach $1 by end of month?)"
              placeholderTextColor={theme.colors.textSecondary}
              value={newPrediction.question}
              onChangeText={(text) => setNewPrediction({ ...newPrediction, question: text })}
              multiline
            />

            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              placeholder="Stake (ADA) - Minimum: On-chain fees (dynamic)"
              placeholderTextColor={theme.colors.textSecondary}
              value={newPrediction.stake}
              onChangeText={(text) => setNewPrediction({ ...newPrediction, stake: text })}
              keyboardType="numeric"
            />

            <Text style={[styles.note, { color: theme.colors.textSecondary }]}>
              Note: 0% platform fees. Only on-chain fees apply (fees are dictated on-chain, not by platform).
              {'\n'}Yes/No predictions are enhanced coin flips backed by real markets and data-driven results.
            </Text>

            <TouchableOpacity
              style={[styles.submitButton, { backgroundColor: theme.colors.primary }]}
              onPress={createPrediction}
            >
              <Text style={styles.submitButtonText}>Create Prediction</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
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
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  createButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  createButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    gap: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
  },
  predictionCard: {
    margin: 16,
    padding: 16,
    borderRadius: 12,
    gap: 12,
  },
  predictionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  predictionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  shareButton: {
    padding: 4,
  },
  predictionQuestion: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  predictionBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    backgroundColor: '#10B981' + '20',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  dataSource: {
    fontSize: 12,
  },
  predictionInfo: {
    flexDirection: 'row',
    gap: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  infoText: {
    fontSize: 12,
  },
  optionsContainer: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  optionButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  optionText: {
    fontSize: 14,
    fontWeight: '600',
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modal: {
    width: '90%',
    maxWidth: 500,
    padding: 24,
    borderRadius: 16,
    gap: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  input: {
    padding: 12,
    borderRadius: 8,
    fontSize: 16,
  },
  note: {
    fontSize: 12,
    fontStyle: 'italic',
  },
  submitButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  raidContainer: {
    marginTop: 12,
    alignItems: 'flex-end',
  },
});

export default PredictionScreen;

