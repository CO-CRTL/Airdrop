/**
 * Prediction Icon Button
 * - Information icon (ⓘ) in component titles
 * - Shows related predictions when clicked
 * - Similar to Jobs and Raid lists
 */

import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, Modal, FlatList } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import PredictionPageService, { Prediction } from '../services/PredictionPageService';

interface PredictionIconButtonProps {
  componentId: string;
  dataSource: string;
}

const PredictionIconButton: React.FC<PredictionIconButtonProps> = ({
  componentId,
  dataSource,
}) => {
  const { theme } = useTheme();
  const [showPredictions, setShowPredictions] = useState(false);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(false);

  const predictionService = PredictionPageService;

  const loadRelatedPredictions = async () => {
    try {
      setLoading(true);
      const result = await predictionService.getRelatedPredictions(componentId);
      setPredictions(result.predictions);
      setShowPredictions(true);
    } catch (error) {
      console.error('Error loading related predictions:', error);
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <TouchableOpacity
        onPress={loadRelatedPredictions}
        style={styles.iconButton}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
      >
        <Text style={[styles.iconText, { color: theme.colors.primary }]}>ⓘ</Text>
      </TouchableOpacity>

      <Modal
        visible={showPredictions}
        transparent
        animationType="slide"
        onRequestClose={() => setShowPredictions(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: theme.colors.surface }]}>
            <View style={[styles.modalHeader, { borderBottomColor: theme.colors.border }]}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Related Predictions
              </Text>
              <TouchableOpacity onPress={() => setShowPredictions(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            {loading ? (
              <View style={styles.loadingContainer}>
                <Text style={[styles.loadingText, { color: theme.colors.textSecondary }]}>
                  Loading predictions...
                </Text>
              </View>
            ) : predictions.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
                  No predictions yet for this data source
                </Text>
              </View>
            ) : (
              <FlatList
                data={predictions}
                keyExtractor={(item) => item.predictionId}
                renderItem={({ item }) => (
                  <View
                    style={[styles.predictionItem, { borderBottomColor: theme.colors.border }]}
                  >
                    <Text style={[styles.predictionQuestion, { color: theme.colors.text }]}>
                      {item.question}
                    </Text>
                    <View style={styles.predictionMeta}>
                      <Text style={[styles.metaText, { color: theme.colors.textSecondary }]}>
                        {item.stake} ADA • {item.timeframe}
                      </Text>
                      <Text
                        style={[
                          styles.statusText,
                          {
                            color:
                              item.outcome === 'yes'
                                ? '#10B981'
                                : item.outcome === 'no'
                                ? '#EF4444'
                                : theme.colors.textSecondary,
                          },
                        ]}
                      >
                        {item.outcome || 'Pending'}
                      </Text>
                    </View>
                  </View>
                )}
              />
            )}
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  iconButton: {
    padding: 4,
  },
  iconText: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modal: {
    maxHeight: '80%',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  loadingContainer: {
    padding: 32,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 14,
  },
  emptyContainer: {
    padding: 32,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
    textAlign: 'center',
  },
  predictionItem: {
    padding: 16,
    borderBottomWidth: 1,
  },
  predictionQuestion: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  predictionMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  metaText: {
    fontSize: 12,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
  },
});

export default PredictionIconButton;

