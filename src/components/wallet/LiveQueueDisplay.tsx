/**
 * Live Queue Display Component
 * Full version for airdrop/dispenser page showing real-time queue with position highlighting
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, StyleSheet, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import LiveQueueService from '../../services/LiveQueueService';
import { LiveQueueEntry } from '../../services/LiveQueueService';
import LiveAirdropsDisplay from '../LiveAirdropsDisplay';
import AirdropVisualizationBar from '../AirdropVisualizationBar';
import QueueTimerService from '../../services/QueueTimerService';
import { MainQueueTimerStatus } from '../../services/QueueTimerService';

interface LiveQueueDisplayProps {
  currentUserId?: string;
  onRefresh?: () => void;
}

interface QueueTooltipState {
  visible: boolean;
  position: { x: number; y: number };
  entry: LiveQueueEntry | null;
  details: any;
  timerInfo?: {
    timeRemaining: string;
    exactTime: string;
    isReady: boolean;
  };
}

const LiveQueueDisplay: React.FC<LiveQueueDisplayProps> = ({ currentUserId, onRefresh }) => {
  const { theme } = useTheme();
  const [queueData, setQueueData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [secretSignVerified, setSecretSignVerified] = useState(false);
  const [tooltip, setTooltip] = useState<QueueTooltipState>({
    visible: false,
    position: { x: 0, y: 0 },
    entry: null,
    details: null
  });
  const [mainQueueTimerStatus, setMainQueueTimerStatus] = useState<MainQueueTimerStatus | null>(null);

  const liveQueueService = LiveQueueService.getInstance();
  const queueTimerService = QueueTimerService.getInstance();

  useEffect(() => {
    checkSecretSignStatus();
    loadQueueData();
    loadMainQueueTimer();
    
    // Auto-refresh every 5 seconds
    const interval = setInterval(() => {
      if (liveQueueService.needsRefresh()) {
        loadQueueData();
      }
      loadMainQueueTimer();
    }, 5000);

    return () => clearInterval(interval);
  }, [currentUserId]);

  const checkSecretSignStatus = async () => {
    if (!currentUserId) return;
    const verified = await liveQueueService.checkSecretSignVerified(currentUserId);
    setSecretSignVerified(verified);
  };

  const loadQueueData = async () => {
    try {
      setLoading(true);
      const data = await liveQueueService.getLiveQueue(currentUserId);
      setQueueData(data);
      liveQueueService.markRefreshed();
    } catch (error) {
      console.error('Error loading queue data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadMainQueueTimer = async () => {
    try {
      if (!currentUserId) return;
      // Get wallet address from queue data or user context
      const queueData = await liveQueueService.getLiveQueue(currentUserId);
      const userEntry = queueData.entries.find((e: LiveQueueEntry) => e.isCurrentUser);
      if (userEntry) {
        const walletAddress = userEntry.preferredChain === 'ergo' ? userEntry.ergoAddress : userEntry.cardanoAddress;
        const status = await queueTimerService.getMainQueueTimerStatus(walletAddress);
        setMainQueueTimerStatus(status);
      } else {
        // User not in queue yet, but we can still check timer status
        // Try to get wallet from user context or set default status
        const status = await queueTimerService.getMainQueueTimerStatus('');
        setMainQueueTimerStatus(status);
      }
    } catch (error) {
      console.error('Error loading main queue timer:', error);
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadQueueData();
    setRefreshing(false);
    onRefresh?.();
  };

  const handleVerifySecretSign = async () => {
    if (!currentUserId) return;

    const result = await liveQueueService.verifySecretSign(currentUserId);
    
    if (result.verified) {
      setSecretSignVerified(true);
      Alert.alert('Verified', result.message);
    } else {
      Alert.alert('Verification Failed', result.message);
    }
  };

  const handleWalletHover = async (entry: LiveQueueEntry, event: any) => {
    const { pageX, pageY } = event.nativeEvent;
    const details = await liveQueueService.getWalletDetails(entry.userId);
    
    // Get timer info for this queue entry
    let timerInfo = undefined;
    try {
      const walletAddress = entry.preferredChain === 'ergo' ? entry.ergoAddress : entry.cardanoAddress;
      const customQueueService = await import('../../services/CustomQueueService').then(m => m.default.getInstance());
      const mainQueueId = customQueueService.getMainQueueId();
      
      // Check if this is main queue or get queue ID
      const queueId = mainQueueId || 'main_queue_default';
      const timer = await queueTimerService.getQueueTimer(queueId, walletAddress);
      
      if (timer) {
        timerInfo = {
          timeRemaining: queueTimerService.formatTimeRemaining(timer.timeRemainingMs),
          exactTime: queueTimerService.formatExactTimeRemaining(timer.timeRemainingMs),
          isReady: timer.isReady
        };
      }
    } catch (error) {
      console.error('Error getting timer info:', error);
    }

    setTooltip({
      visible: true,
      position: { x: pageX, y: pageY },
      entry,
      details,
      timerInfo
    });

    // Auto-hide after 5 seconds
    setTimeout(() => {
      setTooltip({
        visible: false,
        position: { x: 0, y: 0 },
        entry: null,
        details: null
      });
    }, 5000);
  };

  const handleWalletHoverOut = () => {
    setTooltip({
      visible: false,
      position: { x: 0, y: 0 },
      entry: null,
      details: null
    });
  };

  const styles = createStyles(theme);

  if (!secretSignVerified && currentUserId) {
    return (
      <View style={styles.container}>
        <View style={styles.gateContainer}>
          <Ionicons name="lock-closed" size={48} color={theme.colors.primary} />
          <Text style={styles.gateTitle}>Secret Sign Required</Text>
          <Text style={styles.gateDescription}>
            Sign Active to view the live queue and your position in real-time.
          </Text>
          <TouchableOpacity style={styles.verifyButton} onPress={handleVerifySecretSign}>
            <Ionicons name="finger-print" size={20} color="#FFFFFF" />
            <Text style={styles.verifyButtonText}>Verify Secret Sign</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  if (loading || !queueData) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={styles.loadingText}>Loading live queue...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="people" size={24} color={theme.colors.primary} />
          <View>
            <Text style={styles.headerTitle}>Live Airdrop Queue</Text>
            <Text style={styles.headerSubtitle}>
              {queueData.onlinePlayers} online • {queueData.totalPlayers} total
            </Text>
          </View>
        </View>
        <TouchableOpacity onPress={handleRefresh} disabled={refreshing} style={styles.refreshButton}>
          <Ionicons 
            name="refresh" 
            size={24} 
            color={refreshing ? theme.colors.textSecondary : theme.colors.primary} 
          />
        </TouchableOpacity>
      </View>

      {/* Queue List with Wallet Info */}

      {/* Live Airdrops Display - Rainbow Queue */}
      <AirdropVisualizationBar 
        userId={currentUserId}
        userQueuePosition={queueData.userPosition !== -1 ? queueData.userPosition : undefined}
        totalPlayers={queueData.totalPlayers}
        chain="all"
      />
      <LiveAirdropsDisplay 
        currentUserId={currentUserId}
        userQueuePosition={queueData.userPosition !== -1 ? queueData.userPosition : undefined}
        totalPlayers={queueData.totalPlayers}
      />

      {/* Queue List with Wallet Info */}
      <ScrollView style={styles.queueList} showsVerticalScrollIndicator={false}>
        {queueData.entries.map((entry: LiveQueueEntry, index: number) => {
          // Generate color based on position (rainbow gradient)
          const colorIndex = index % 7;
          const personColor = queueTimerService.getRainbowColor(colorIndex);
          
          return (
            <TouchableOpacity
              key={entry.userId}
              style={[
                styles.queueItem,
                entry.isCurrentUser && styles.queueItemHighlighted,
                { borderLeftWidth: 4, borderLeftColor: personColor }
              ]}
              onPress={() => handleWalletHover(entry, { nativeEvent: { pageX: 0, pageY: 0 } })}
              onLongPress={() => handleWalletHoverOut()}
            >
              <View style={styles.queueItemLeft}>
                <View style={[
                  styles.positionBadge,
                  entry.isCurrentUser && styles.positionBadgeYou,
                  { backgroundColor: personColor }
                ]}>
                  <Text style={styles.positionNumber}>#{entry.position}</Text>
                </View>
                <View style={styles.walletInfoContainer}>
                  <View style={styles.walletInfoRow}>
                    <Text style={styles.walletLabel}>Addy:</Text>
                    <Text style={[styles.walletValue, { color: personColor }]}>
                      {entry.walletShort}
                    </Text>
                  </View>
                  <View style={styles.walletInfoRow}>
                    <Text style={styles.walletLabel}>Name:</Text>
                    <Text style={[styles.walletValue, { color: personColor }]}>
                      {entry.userName || 'Unknown'}
                    </Text>
                  </View>
                  {entry.handle && (
                    <View style={styles.walletInfoRow}>
                      <Text style={styles.walletLabel}>$handle:</Text>
                      <Text style={[styles.walletValue, { color: personColor }]}>
                        {entry.handle}
                      </Text>
                    </View>
                  )}
                  <View style={styles.walletInfoRow}>
                    <Text style={styles.walletLabel}>Airdropped:</Text>
                    <Text style={[styles.walletValue, { color: personColor }]}>
                      {entry.airdropAmount || 0} {entry.preferredChain === 'ergo' ? 'ERG' : 'ADA'}
                    </Text>
                  </View>
                </View>
              </View>
              <View style={styles.queueItemRight}>
                <Ionicons 
                  name={entry.preferredChain === 'ergo' ? 'flash' : 'logo-bitcoin'} 
                  size={20} 
                  color={entry.preferredChain === 'ergo' ? '#FF6B35' : '#0047FF'} 
                />
                {entry.isOnline && (
                  <View style={[styles.onlineDot, { backgroundColor: personColor }]} />
                )}
              </View>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Your Position at Bottom */}
      {queueData.isUserInQueue && queueData.userPosition !== -1 && (
        <View style={styles.userPositionCardBottom}>
          <Ionicons name="pulse" size={20} color="#10B981" />
          <View style={styles.userPositionInfo}>
            <Text style={styles.userPositionText}>
              Your Position: <Text style={styles.userPositionNumber}>#{queueData.userPosition}</Text> / {queueData.totalPlayers}
            </Text>
            {mainQueueTimerStatus && (
              <View style={styles.timerContainer}>
                {mainQueueTimerStatus.isReady ? (
                  <View style={[styles.rainbowIndicator, { backgroundColor: queueTimerService.getRainbowColor(mainQueueTimerStatus.rainbowColorIndex) }]}>
                    <Text style={styles.timerText}>Main Queue Ready</Text>
                  </View>
                ) : (
                  <Text style={styles.timerText}>
                    Timer: {queueTimerService.formatTimeRemaining(mainQueueTimerStatus.timeRemainingMs)}
                  </Text>
                )}
              </View>
            )}
          </View>
        </View>
      )}

      {/* Tooltip */}
      {tooltip.visible && tooltip.entry && tooltip.details && (
        <View style={[styles.tooltip, { left: tooltip.position.x, top: tooltip.position.y }]}>
          <Text style={styles.tooltipTitle}>Wallet Details</Text>
          
          {/* Visual Queue Position Bar */}
          {tooltip.details.position > 0 && queueData.totalPlayers > 0 && (
            <View style={styles.tooltipSection}>
              <View style={styles.queuePositionBarContainer}>
                <View style={styles.queuePositionBar}>
                  <View
                    style={[
                      styles.queuePositionFill,
                      {
                        width: `${(tooltip.details.position / queueData.totalPlayers) * 100}%`,
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.queuePositionMarker,
                      {
                        left: `${((tooltip.details.position - 1) / queueData.totalPlayers) * 100}%`,
                      },
                    ]}
                  >
                    <View style={styles.queuePositionDot} />
                    <Text style={styles.queuePositionLabel}>
                      #{tooltip.details.position}
                    </Text>
                  </View>
                </View>
                <View style={styles.queuePositionLabels}>
                  <Text style={styles.queuePositionLabelText}>Start</Text>
                  <Text style={styles.queuePositionLabelText}>End</Text>
                </View>
              </View>
            </View>
          )}

          <View style={styles.tooltipSection}>
            <Text style={styles.tooltipLabel}>Position:</Text>
            <Text style={styles.tooltipValue}>#{tooltip.details.position} / {queueData.totalPlayers}</Text>
          </View>
          
          {tooltip.timerInfo && (
            <View style={styles.tooltipSection}>
              <Text style={styles.tooltipLabel}>Queue Timer:</Text>
              <Text style={styles.tooltipValue}>
                {tooltip.timerInfo.exactTime}
              </Text>
              {tooltip.timerInfo.timeRemainingMs > 0 && (
                <View style={styles.timerProgressContainer}>
                  <View style={styles.timerProgressBar}>
                    <View
                      style={[
                        styles.timerProgressFill,
                        {
                          width: `${((24 * 60 * 60 * 1000 - tooltip.timerInfo.timeRemainingMs) / (24 * 60 * 60 * 1000)) * 100}%`,
                        },
                      ]}
                    />
                  </View>
                </View>
              )}
            </View>
          )}
          
          <View style={styles.tooltipSection}>
            <Text style={styles.tooltipLabel}>Cardano:</Text>
            <Text style={styles.tooltipValue} numberOfLines={1}>
              {tooltip.details.cardano || 'N/A'}
            </Text>
          </View>
          <View style={styles.tooltipSection}>
            <Text style={styles.tooltipLabel}>ERGO:</Text>
            <Text style={styles.tooltipValue} numberOfLines={1}>
              {tooltip.details.ergo || 'N/A'}
            </Text>
          </View>
          <View style={styles.tooltipSection}>
            <Text style={styles.tooltipLabel}>Joined:</Text>
            <Text style={styles.tooltipValue}>
              {new Date(tooltip.details.joinedAt).toLocaleDateString()}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

const createStyles = (theme: any) => StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    padding: 16
  },
  gateContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24
  },
  gateTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: theme.colors.text,
    marginTop: 16,
    marginBottom: 8
  },
  gateDescription: {
    fontSize: 14,
    color: theme.colors.textSecondary,
    textAlign: 'center',
    marginBottom: 24
  },
  verifyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: theme.colors.primary,
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    gap: 8
  },
  verifyButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF'
  },
  loadingContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: theme.colors.textSecondary
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 16
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: theme.colors.text
  },
  headerSubtitle: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginTop: 2
  },
  refreshButton: {
    padding: 8
  },
  userPositionCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B98120',
    borderColor: '#10B981',
    borderWidth: 2,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    gap: 8
  },
  userPositionCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#10B98120',
    borderColor: '#10B981',
    borderWidth: 2,
    borderRadius: 8,
    padding: 12,
    marginTop: 16,
    gap: 8
  },
  walletInfoContainer: {
    flex: 1,
    marginLeft: 12,
  },
  walletInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  walletLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginRight: 8,
    minWidth: 70,
  },
  walletValue: {
    fontSize: 12,
    fontWeight: '600',
    fontFamily: 'monospace',
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginLeft: 8,
  },
  userPositionInfo: {
    flex: 1
  },
  userPositionText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10B981'
  },
  userPositionNumber: {
    fontSize: 20,
    fontWeight: '700',
    color: '#10B981'
  },
  timerContainer: {
    marginTop: 4
  },
  timerText: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '500'
  },
  rainbowIndicator: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    alignSelf: 'flex-start'
  },
  queueList: {
    maxHeight: 400
  },
  queueItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: theme.colors.background,
    borderRadius: 8,
    padding: 12,
    marginBottom: 8
  },
  queueItemHighlighted: {
    backgroundColor: '#0047FF20',
    borderColor: '#0047FF',
    borderWidth: 2
  },
  queueItemLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1
  },
  positionBadge: {
    backgroundColor: theme.colors.primary,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 4,
    minWidth: 40
  },
  positionBadgeYou: {
    backgroundColor: '#10B981'
  },
  positionNumber: {
    fontSize: 12,
    fontWeight: '700',
    color: '#FFFFFF',
    textAlign: 'center'
  },
  walletAddress: {
    fontSize: 14,
    fontWeight: '600',
    color: theme.colors.text,
    fontFamily: 'monospace'
  },
  walletMeta: {
    fontSize: 11,
    color: theme.colors.textSecondary,
    marginTop: 2
  },
  onlineIndicator: {
    color: '#10B981'
  },
  queueItemRight: {
    marginLeft: 12
  },
  tooltip: {
    position: 'absolute',
    backgroundColor: theme.colors.surface,
    borderRadius: 8,
    padding: 12,
    minWidth: 250,
    maxWidth: 300,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 8,
    zIndex: 1000
  },
  tooltipTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: theme.colors.text,
    marginBottom: 8
  },
  tooltipSection: {
    marginBottom: 6
  },
  tooltipLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: theme.colors.textSecondary,
    marginBottom: 2
  },
  tooltipValue: {
    fontSize: 12,
    color: theme.colors.text,
    fontFamily: 'monospace'
  },
  queuePositionBarContainer: {
    marginTop: 8,
    marginBottom: 4
  },
  queuePositionBar: {
    height: 24,
    backgroundColor: theme.colors.surface,
    borderRadius: 12,
    position: 'relative',
    overflow: 'visible',
    borderWidth: 1,
    borderColor: theme.colors.border
  },
  queuePositionFill: {
    height: '100%',
    backgroundColor: theme.colors.primary + '40',
    borderRadius: 12,
    position: 'absolute',
    left: 0,
    top: 0
  },
  queuePositionMarker: {
    position: 'absolute',
    top: -8,
    transform: [{ translateX: -8 }],
    alignItems: 'center'
  },
  queuePositionDot: {
    width: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: theme.colors.primary,
    borderWidth: 2,
    borderColor: '#FFFFFF'
  },
  queuePositionLabel: {
    fontSize: 10,
    fontWeight: '700',
    color: theme.colors.text,
    marginTop: 2,
    backgroundColor: theme.colors.background,
    paddingHorizontal: 4,
    borderRadius: 4
  },
  queuePositionLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 4
  },
  queuePositionLabelText: {
    fontSize: 10,
    color: theme.colors.textSecondary
  },
  timerProgressContainer: {
    marginTop: 8
  },
  timerProgressBar: {
    height: 6,
    backgroundColor: theme.colors.surface,
    borderRadius: 3,
    overflow: 'hidden'
  },
  timerProgressFill: {
    height: '100%',
    backgroundColor: theme.colors.primary,
    borderRadius: 3
  }
});

export default LiveQueueDisplay;
