/**
 * Play Button Chain Dropdown
 * 
 * Dropdown by play button to deselect favorited queues
 * Due to funds or supporting issues
 * Keep favorite for later
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import ChainSelectionService from '../../services/ChainSelectionService';
import QueueFavoriteService from '../../services/QueueFavoriteService';
import { useAuth } from '../../context/UnifiedAuthContext';

interface PlayButtonChainDropdownProps {
  visible: boolean;
  onClose: () => void;
  onChainSelect?: (chain: string) => void;
}

const PlayButtonChainDropdown: React.FC<PlayButtonChainDropdownProps> = ({
  visible,
  onClose,
  onChainSelect,
}) => {
  const { user } = useAuth();
  const [selectedChain, setSelectedChain] = useState<string>('ada+iag');
  const [favoriteQueues, setFavoriteQueues] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const chainService = ChainSelectionService.getInstance();
  const queueService = QueueFavoriteService.getInstance();

  React.useEffect(() => {
    if (visible && user?.userId) {
      loadData();
    }
  }, [visible, user?.userId]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (!user?.userId) return;

      // Load chain selection
      const chainSelection = await chainService.getChainSelection(user.userId);
      setSelectedChain(chainSelection.selected);

      // Load favorite queues
      const favorites = await queueService.getActiveFavorites(user.userId);
      setFavoriteQueues(favorites);
    } catch (error) {
      console.error('Error loading chain dropdown data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleChainSelect = async (chain: string) => {
    if (!user?.userId) return;

    setSelectedChain(chain);
    await chainService.selectChain(user.userId, chain);
    onChainSelect?.(chain);
  };

  const handleDeselectQueue = async (queueId: string, reason: 'funds' | 'supporting_issues' | 'other') => {
    if (!user?.userId) return;

    await queueService.deselectFavorite(user.userId, queueId, reason);
    await loadData(); // Refresh
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <TouchableOpacity
        style={styles.overlay}
        activeOpacity={1}
        onPress={onClose}
      >
        <View style={styles.container} onStartShouldSetResponder={() => true}>
          <View style={styles.header}>
            <Text style={styles.title}>Chain Selection & Queues</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#111827" />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {/* Main Chain Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Select Chain</Text>
              <Text style={styles.sectionSubtitle}>
                ADA+IAG (Default): All transactions go through IAG and settle on Cardano
              </Text>
              <View style={styles.chainOptions}>
                {['ada+iag', 'erg', 'ada'].map((chain) => (
                  <TouchableOpacity
                    key={chain}
                    style={[
                      styles.chainOption,
                      selectedChain === chain && styles.chainOptionSelected,
                    ]}
                    onPress={() => handleChainSelect(chain)}
                  >
                    <Text
                      style={[
                        styles.chainOptionText,
                        selectedChain === chain && styles.chainOptionTextSelected,
                      ]}
                    >
                      {chain.toUpperCase()}
                    </Text>
                    {selectedChain === chain && (
                      <Ionicons name="checkmark" size={20} color="#10B981" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Cloud Options */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Cloud Options</Text>
              <Text style={styles.sectionSubtitle}>
                FIL and IAG for cloud storage and backup
              </Text>
              <View style={styles.chainOptions}>
                {['fil', 'iag'].map((cloud) => (
                  <TouchableOpacity
                    key={cloud}
                    style={[
                      styles.chainOption,
                      selectedChain === cloud && styles.chainOptionSelected,
                    ]}
                    onPress={() => handleChainSelect(cloud)}
                  >
                    <Text
                      style={[
                        styles.chainOptionText,
                        selectedChain === cloud && styles.chainOptionTextSelected,
                      ]}
                    >
                      {cloud.toUpperCase()}
                    </Text>
                    {selectedChain === cloud && (
                      <Ionicons name="checkmark" size={20} color="#10B981" />
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Favorite Queues */}
            {favoriteQueues.length > 0 && (
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Favorite Queues</Text>
                <Text style={styles.sectionSubtitle}>
                  Deselect if funds or supporting issues - keep for later
                </Text>
                {favoriteQueues.map((queue) => (
                  <View key={queue.queueId} style={styles.queueItem}>
                    <View style={styles.queueInfo}>
                      <Text style={styles.queueName}>{queue.queueName}</Text>
                      <Ionicons name="star" size={16} color="#F59E0B" />
                    </View>
                    <View style={styles.queueActions}>
                      <TouchableOpacity
                        style={styles.deselectButton}
                        onPress={() => handleDeselectQueue(queue.queueId, 'funds')}
                      >
                        <Text style={styles.deselectButtonText}>Deselect (Funds)</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.deselectButton}
                        onPress={() => handleDeselectQueue(queue.queueId, 'supporting_issues')}
                      >
                        <Text style={styles.deselectButtonText}>Deselect (Issues)</Text>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>
        </View>
      </TouchableOpacity>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  container: {
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
    padding: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  content: {
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 12,
  },
  chainOptions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chainOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
    minWidth: 100,
  },
  chainOptionSelected: {
    borderColor: '#10B981',
    backgroundColor: '#F0FDF4',
  },
  chainOptionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginRight: 8,
  },
  chainOptionTextSelected: {
    color: '#10B981',
  },
  queueItem: {
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  queueInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  queueName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  queueActions: {
    flexDirection: 'row',
    gap: 8,
  },
  deselectButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#FEF3C7',
  },
  deselectButtonText: {
    fontSize: 12,
    color: '#92400E',
    fontWeight: '600',
  },
});

export default PlayButtonChainDropdown;

