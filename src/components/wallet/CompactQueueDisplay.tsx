/**
 * Compact Queue Display Component
 * Smaller version for Wallet screen's Windows tab showing queue summary and position
 */

import React, { useState, useEffect } from 'react';
import { View, Text, TouchableOpacity, Modal, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import LiveQueueService from '../../services/LiveQueueService';
import LiveQueueDisplay from './LiveQueueDisplay';
import SoundCustomizationModal from '../queue/SoundCustomizationModal';

interface CompactQueueDisplayProps {
  currentUserId?: string;
}

const CompactQueueDisplay: React.FC<CompactQueueDisplayProps> = ({ currentUserId }) => {
  const { theme } = useTheme();
  const [queueSummary, setQueueSummary] = useState<any>(null);
  const [showFullModal, setShowFullModal] = useState(false);
  const [tooltip, setTooltip] = useState<{
    visible: boolean;
    position: { x: number; y: number };
    text: string;
  }>({
    visible: false,
    position: { x: 0, y: 0 },
    text: ''
  });
  const [showSoundModal, setShowSoundModal] = useState(false);

  const liveQueueService = LiveQueueService.getInstance();

  useEffect(() => {
    loadCompactQueue();
    
    // Auto-refresh every 10 seconds (less frequent than full)
    const interval = setInterval(() => {
      if (liveQueueService.needsRefresh()) {
        loadCompactQueue();
      }
    }, 10000);

    return () => clearInterval(interval);
  }, [currentUserId]);

  const loadCompactQueue = async () => {
    try {
      const summary = await liveQueueService.getCompactQueue(currentUserId);
      setQueueSummary(summary);
      liveQueueService.markRefreshed();
    } catch (error) {
      console.error('Error loading compact queue:', error);
    }
  };

  const handleHoverIn = (event: any, text: string) => {
    setTooltip({
      visible: true,
      position: { x: event.nativeEvent.pageX, y: event.nativeEvent.pageY },
      text
    });
  };

  const handleHoverOut = () => {
    setTooltip({
      visible: false,
      position: { x: 0, y: 0 },
      text: ''
    });
  };

  const styles = createStyles(theme);

  if (!queueSummary) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading queue...</Text>
      </View>
    );
  }

  return (
    <>
      <View style={styles.container}>
        {/* Queue Summary */}
        <TouchableOpacity
          style={styles.summaryCard}
          onPress={() => setShowFullModal(true)}
          onLayout={() => {}}
        >
          <View style={styles.summaryHeader}>
            <Ionicons name="list" size={20} color={theme.colors.primary} />
            <Text style={styles.summaryTitle}>Live Queue</Text>
            <TouchableOpacity 
              onPress={() => setShowSoundModal(true)}
              style={styles.soundButton}
            >
              <Ionicons name="musical-notes" size={18} color={theme.colors.primary} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.summaryStats}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {queueSummary.totalPlayers}
              </Text>
              <Text style={styles.statLabel}>Players</Text>
            </View>
            
            {queueSummary.userPosition !== -1 && (
              <View style={[styles.statItem, styles.statItemHighlighted]}>
                <Text style={[styles.statValue, styles.statValueHighlighted]}>
                  #{queueSummary.userPosition}
                </Text>
                <Text style={styles.statLabel}>Your Position / {queueSummary.totalPlayers}</Text>
              </View>
            )}
            
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {queueSummary.onlinePlayers}
              </Text>
              <Text style={styles.statLabel}>Online</Text>
            </View>
          </View>

          {/* Mini Queue Preview */}
          {queueSummary.queueEntries.length > 0 && (
            <View style={styles.miniQueue}>
              {queueSummary.queueEntries.map((entry: any, index: number) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.miniQueueItem,
                    entry.isYou && styles.miniQueueItemYou
                  ]}
                  onPress={() => {}}
                  onLayout={() => {}}
                >
                  <View style={[
                    styles.miniPositionBadge,
                    entry.isYou && styles.miniPositionBadgeYou
                  ]}>
                    <Text style={styles.miniPositionNumber}>#{entry.position}</Text>
                  </View>
                  <Text style={[
                    styles.miniWalletAddress,
                    entry.isYou && styles.miniWalletAddressYou
                  ]}>
                    {entry.walletShort}
                  </Text>
                  {entry.isYou && (
                    <Ionicons name="person" size={16} color="#10B981" />
                  )}
                </TouchableOpacity>
              ))}
            </View>
          )}
        </TouchableOpacity>
      </View>

      {/* Tooltip */}
      {tooltip.visible && (
        <View style={[styles.tooltip, { left: tooltip.position.x, top: tooltip.position.y }]}>
          <Text style={styles.tooltipText}>{tooltip.text}</Text>
        </View>
      )}

      {/* Full Modal */}
      <Modal
        visible={showFullModal}
        animationType="slide"
        transparent={false}
        onRequestClose={() => setShowFullModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              style={styles.modalCloseButton}
              onPress={() => setShowFullModal(false)}
            >
              <Ionicons name="close" size={28} color={theme.colors.text} />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Live Airdrop Queue</Text>
          </View>
          <LiveQueueDisplay currentUserId={currentUserId} onRefresh={loadCompactQueue} />
        </View>
      </Modal>

      {/* Sound Customization Modal */}
      <SoundCustomizationModal
        visible={showSoundModal}
        onClose={() => setShowSoundModal(false)}
        type="queue"
      />
    </>
  );
};

const createStyles = (theme: any) => StyleSheet.create({
  container: {
    marginVertical: 8
  },
  summaryCard: {
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  summaryHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
    gap: 8
  },
  soundButton: {
    padding: 4
  },
  summaryTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: theme.colors.text
  },
  summaryStats: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    padding: 12
  },
  statItemHighlighted: {
    backgroundColor: '#0047FF20',
    borderColor: '#0047FF',
    borderWidth: 2
  },
  statValue: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.text
  },
  statValueHighlighted: {
    color: '#0047FF'
  },
  statLabel: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 4
  },
  miniQueue: {
    gap: 6
  },
  miniQueueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.background,
    borderRadius: 6,
    padding: 8,
    gap: 8
  },
  miniQueueItemYou: {
    backgroundColor: '#10B98120',
    borderColor: '#10B981',
    borderWidth: 1
  },
  miniPositionBadge: {
    backgroundColor: theme.colors.primary,
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 3,
    minWidth: 35
  },
  miniPositionBadgeYou: {
    backgroundColor: '#10B981'
  },
  miniPositionNumber: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center'
  },
  miniWalletAddress: {
    flex: 1,
    fontSize: 12,
    color: theme.colors.text,
    fontFamily: 'monospace'
  },
  miniWalletAddressYou: {
    fontWeight: '600',
    color: '#10B981'
  },
  loadingText: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    textAlign: 'center'
  },
  tooltip: {
    position: 'absolute',
    backgroundColor: theme.colors.surface,
    borderRadius: 6,
    paddingHorizontal: 12,
    paddingVertical: 6,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1000
  },
  tooltipText: {
    fontSize: 11,
    color: theme.colors.text
  },
  modalContainer: {
    flex: 1,
    backgroundColor: theme.colors.background
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: theme.colors.border
  },
  modalCloseButton: {
    marginRight: 12
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text
  }
});

export default CompactQueueDisplay;
