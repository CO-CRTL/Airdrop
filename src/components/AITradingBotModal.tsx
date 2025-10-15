import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AITradingBotService from '../services/AITradingBotService';
import AITokenService from '../services/AITokenService';
import { TradingBot, CoinAnalysis, TradingPosition } from '../types/aiTradingBot';

interface AITradingBotModalProps {
  visible: boolean;
  onClose: () => void;
  coinSymbol: string;
  onAnalysisPress?: (analysis: CoinAnalysis) => void;
}

const AITradingBotModal: React.FC<AITradingBotModalProps> = ({
  visible,
  onClose,
  coinSymbol,
  onAnalysisPress,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [mode, setMode] = useState<'auto' | 'manual'>('manual');
  const [budget, setBudget] = useState(100);
  const [isLoading, setIsLoading] = useState(false);
  const [aiBalance, setAiBalance] = useState(0);
  const [hasInvestorTest, setHasInvestorTest] = useState(false);
  const [isAdult, setIsAdult] = useState(false);
  const [showAutoWarning, setShowAutoWarning] = useState(true);
  const [dontRemindAgain, setDontRemindAgain] = useState(false);
  const [currentBot, setCurrentBot] = useState<TradingBot | null>(null);
  const [currentPosition, setCurrentPosition] = useState<TradingPosition | null>(null);

  useEffect(() => {
    if (visible && user?.userId) {
      loadData();
    }
  }, [visible, user?.userId]);

  const loadData = async () => {
    try {
      setIsLoading(true);
      
      // Load AI balance
      const aiTokenService = AITokenService.getInstance();
      const balance = await aiTokenService.getAITokenBalanceSummary(user!.userId);
      setAiBalance(balance.totalAi);

      // Check investor test and age (simulated)
      setHasInvestorTest(true);
      setIsAdult(true);

      // Load existing bot for this coin
      const tradingBotService = AITradingBotService.getInstance();
      const bots = await tradingBotService.getTradingBots(user!.userId);
      const existingBot = bots.find(bot => bot.coinSymbol === coinSymbol);
      
      if (existingBot) {
        setCurrentBot(existingBot);
        setMode(existingBot.mode);
        setBudget(existingBot.budget);
        if (existingBot.currentPosition) {
          setCurrentPosition(existingBot.currentPosition);
        }
      }
    } catch (error) {
      console.error('Error loading trading bot data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleAnalysis = async () => {
    if (aiBalance < 1) {
      Alert.alert('Insufficient AI Tokens', 'You need at least 1 AI token for analysis');
      return;
    }

    try {
      setIsLoading(true);
      const tradingBotService = AITradingBotService.getInstance();
      const result = await tradingBotService.getCoinAnalysis(coinSymbol, user!.userId);
      
      if (result.success && result.analysis) {
        onAnalysisPress?.(result.analysis);
        Alert.alert('Analysis Complete', 'Coin analysis has been generated');
      } else {
        Alert.alert('Error', result.error || 'Failed to get analysis');
      }
    } catch (error) {
      console.error('Error getting analysis:', error);
      Alert.alert('Error', 'Failed to get analysis');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStartTrading = async () => {
    if (!hasInvestorTest) {
      Alert.alert('Investor Test Required', 'You must complete the Investor Test before trading');
      return;
    }

    if (!isAdult) {
      Alert.alert('Age Requirement', 'You must be 18+ to use the trading bot');
      return;
    }

    if (aiBalance < 10) {
      Alert.alert('Insufficient AI Tokens', 'You need at least 10 AI tokens to start trading');
      return;
    }

    if (mode === 'auto' && showAutoWarning && !dontRemindAgain) {
      Alert.alert(
        'Auto Trading Warning',
        'Auto trading involves significant risks. The bot will make automated decisions based on AI analysis. You may lose money. Do you understand the risks?',
        [
          { text: 'Cancel', style: 'cancel' },
          { 
            text: 'I Understand', 
            onPress: () => {
              setShowAutoWarning(false);
              if (dontRemindAgain) {
                // Save preference
              }
              proceedWithTrading();
            }
          }
        ]
      );
      return;
    }

    proceedWithTrading();
  };

  const proceedWithTrading = async () => {
    try {
      setIsLoading(true);
      const tradingBotService = AITradingBotService.getInstance();
      
      if (currentBot) {
        // Resume existing bot
        const result = await tradingBotService.startTrading(currentBot.id, user!.userId, coinSymbol, budget);
        if (result.success) {
          Alert.alert('Trading Started', 'Your trading bot is now active');
          onClose();
        } else {
          Alert.alert('Error', result.error || 'Failed to start trading');
        }
      } else {
        // Create new bot
        const result = await tradingBotService.createTradingBot(user!.userId, coinSymbol, mode, budget);
        if (result.success && result.botId) {
          // Start trading with new bot
          const startResult = await tradingBotService.startTrading(result.botId, user!.userId, coinSymbol, budget);
          if (startResult.success) {
            Alert.alert('Trading Started', 'Your trading bot is now active');
            onClose();
          } else {
            Alert.alert('Error', startResult.error || 'Failed to start trading');
          }
        } else {
          Alert.alert('Error', result.error || 'Failed to create trading bot');
        }
      }
    } catch (error) {
      console.error('Error starting trading:', error);
      Alert.alert('Error', 'Failed to start trading');
    } finally {
      setIsLoading(false);
    }
  };

  const handleStopTrading = async () => {
    if (!currentBot || !currentPosition) return;

    Alert.alert(
      'Stop Trading',
      'Are you sure you want to stop trading? This will close your current position.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Stop', 
          style: 'destructive',
          onPress: async () => {
            try {
              setIsLoading(true);
              const tradingBotService = AITradingBotService.getInstance();
              const result = await tradingBotService.stopTrading(currentBot.id, currentPosition!.id, 'manual');
              
              if (result.success) {
                setCurrentPosition(null);
                Alert.alert('Trading Stopped', `Position closed. ${result.profitLoss! >= 0 ? 'Profit' : 'Loss'}: $${Math.abs(result.profitLoss!).toFixed(2)}`);
              } else {
                Alert.alert('Error', result.error || 'Failed to stop trading');
              }
            } catch (error) {
              console.error('Error stopping trading:', error);
              Alert.alert('Error', 'Failed to stop trading');
            } finally {
              setIsLoading(false);
            }
          }
        }
      ]
    );
  };

  const styles = StyleSheet.create({
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalContent: {
      backgroundColor: theme.colors.card,
      borderRadius: 16,
      padding: 24,
      width: '95%',
      maxWidth: 500,
      maxHeight: '90%',
    },
    modalHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    modalTitle: {
      fontSize: 20,
      fontWeight: '600',
      color: theme.colors.text,
    },
    closeButton: {
      padding: 4,
    },
    coinInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      marginBottom: 20,
    },
    coinSymbol: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      marginLeft: 8,
    },
    balanceInfo: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 20,
    },
    balanceItem: {
      alignItems: 'center',
    },
    balanceValue: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.primary,
    },
    balanceLabel: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginTop: 2,
    },
    modeSelector: {
      marginBottom: 20,
    },
    modeTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 12,
    },
    modeButtons: {
      flexDirection: 'row',
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 4,
    },
    modeButton: {
      flex: 1,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 6,
      alignItems: 'center',
    },
    modeButtonActive: {
      backgroundColor: theme.colors.primary,
    },
    modeButtonText: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
    },
    modeButtonTextActive: {
      color: '#FFFFFF',
    },
    budgetInput: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 12,
      fontSize: 16,
      color: theme.colors.text,
      borderWidth: 1,
      borderColor: theme.colors.border,
      marginBottom: 20,
    },
    riskSelector: {
      marginBottom: 20,
    },
    riskTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 12,
    },
    riskButtons: {
      flexDirection: 'row',
      gap: 8,
    },
    riskButton: {
      flex: 1,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 8,
      alignItems: 'center',
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    riskButtonActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    riskButtonText: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
    },
    riskButtonTextActive: {
      color: '#FFFFFF',
    },
    actionButtons: {
      flexDirection: 'row',
      gap: 12,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 16,
      paddingHorizontal: 24,
      borderRadius: 8,
      alignItems: 'center',
    },
    primaryButton: {
      backgroundColor: theme.colors.primary,
    },
    secondaryButton: {
      backgroundColor: theme.colors.secondary,
    },
    dangerButton: {
      backgroundColor: theme.colors.error || '#FF4444',
    },
    buttonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
    },
    warningBox: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 16,
      marginBottom: 20,
      borderLeftWidth: 4,
      borderLeftColor: theme.colors.warning || '#FFA500',
    },
    warningText: {
      fontSize: 14,
      color: theme.colors.text,
      lineHeight: 20,
      marginBottom: 12,
    },
    checkboxContainer: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    checkboxText: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      marginLeft: 8,
    },
    loadingContainer: {
      alignItems: 'center',
      padding: 32,
    },
    loadingText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginTop: 8,
    },
    positionInfo: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 16,
      marginBottom: 20,
    },
    positionTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 8,
    },
    positionRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      marginBottom: 4,
    },
    positionLabel: {
      fontSize: 14,
      color: theme.colors.textSecondary,
    },
    positionValue: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
    },
    profitValue: {
      color: theme.colors.success || '#00AA00',
    },
    lossValue: {
      color: theme.colors.error || '#FF4444',
    },
  });

  if (isLoading) {
    return (
      <Modal visible={visible} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.loadingContainer}>
              <ActivityIndicator size="large" color={theme.colors.primary} />
              <Text style={styles.loadingText}>Loading trading bot...</Text>
            </View>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContent}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>AI Trading Bot</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView showsVerticalScrollIndicator={false}>
            <View style={styles.coinInfo}>
              <Ionicons name="trending-up" size={24} color={theme.colors.primary} />
              <Text style={styles.coinSymbol}>{coinSymbol}</Text>
            </View>

            <View style={styles.balanceInfo}>
              <View style={styles.balanceItem}>
                <Text style={styles.balanceValue}>{aiBalance.toFixed(2)}</Text>
                <Text style={styles.balanceLabel}>AI Balance</Text>
              </View>
              <View style={styles.balanceItem}>
                <Text style={styles.balanceValue}>${budget}</Text>
                <Text style={styles.balanceLabel}>Budget</Text>
              </View>
            </View>

            {currentPosition && (
              <View style={styles.positionInfo}>
                <Text style={styles.positionTitle}>Current Position</Text>
                <View style={styles.positionRow}>
                  <Text style={styles.positionLabel}>Entry Price:</Text>
                  <Text style={styles.positionValue}>${currentPosition.entryPrice.toFixed(2)}</Text>
                </View>
                <View style={styles.positionRow}>
                  <Text style={styles.positionLabel}>Current Price:</Text>
                  <Text style={styles.positionValue}>${currentPosition.currentPrice.toFixed(2)}</Text>
                </View>
                <View style={styles.positionRow}>
                  <Text style={styles.positionLabel}>P&L:</Text>
                  <Text style={[
                    styles.positionValue,
                    currentPosition.profitLoss >= 0 ? styles.profitValue : styles.lossValue
                  ]}>
                    ${currentPosition.profitLoss.toFixed(2)} ({currentPosition.profitLossPercent.toFixed(2)}%)
                  </Text>
                </View>
              </View>
            )}

            {mode === 'auto' && showAutoWarning && !dontRemindAgain && (
              <View style={styles.warningBox}>
                <Text style={styles.warningText}>
                  ⚠️ Auto trading involves significant risks. The bot will make automated decisions based on AI analysis. 
                  You may lose money. The bot will automatically close positions when AI tokens are low (1-10).
                </Text>
                <View style={styles.checkboxContainer}>
                  <Switch
                    value={dontRemindAgain}
                    onValueChange={setDontRemindAgain}
                    trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                    thumbColor={dontRemindAgain ? '#FFFFFF' : theme.colors.textSecondary}
                  />
                  <Text style={styles.checkboxText}>Don't remind me again</Text>
                </View>
              </View>
            )}

            <View style={styles.modeSelector}>
              <Text style={styles.modeTitle}>Trading Mode</Text>
              <View style={styles.modeButtons}>
                <TouchableOpacity
                  style={[styles.modeButton, mode === 'manual' && styles.modeButtonActive]}
                  onPress={() => setMode('manual')}
                >
                  <Text style={[styles.modeButtonText, mode === 'manual' && styles.modeButtonTextActive]}>
                    Manual
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[styles.modeButton, mode === 'auto' && styles.modeButtonActive]}
                  onPress={() => setMode('auto')}
                >
                  <Text style={[styles.modeButtonText, mode === 'auto' && styles.modeButtonTextActive]}>
                    Auto
                  </Text>
                </TouchableOpacity>
              </View>
            </View>

            {mode === 'auto' && (
              <View style={styles.riskSelector}>
                <Text style={styles.riskTitle}>Risk Level</Text>
                <View style={styles.riskButtons}>
                  <TouchableOpacity
                    style={[styles.riskButton, currentBot?.settings.autoMode.riskLevel === 'station' && styles.riskButtonActive]}
                    onPress={() => {/* Update risk level */}}
                  >
                    <Text style={[styles.riskButtonText, currentBot?.settings.autoMode.riskLevel === 'station' && styles.riskButtonTextActive]}>
                      🚀 Rocket
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.riskButton, currentBot?.settings.autoMode.riskLevel === 'rocket' && styles.riskButtonActive]}
                    onPress={() => {/* Update risk level */}}
                  >
                    <Text style={[styles.riskButtonText, currentBot?.settings.autoMode.riskLevel === 'rocket' && styles.riskButtonTextActive]}>
                      🛸 Station
                    </Text>
                  </TouchableOpacity>
                </View>
              </View>
            )}
          </ScrollView>

          <View style={styles.actionButtons}>
            <TouchableOpacity
              style={[styles.actionButton, styles.secondaryButton]}
              onPress={handleAnalysis}
              disabled={aiBalance < 1}
            >
              <Text style={styles.buttonText}>Analysis (1 AI)</Text>
            </TouchableOpacity>
            
            {currentPosition ? (
              <TouchableOpacity
                style={[styles.actionButton, styles.dangerButton]}
                onPress={handleStopTrading}
              >
                <Text style={styles.buttonText}>Stop Trading</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={[styles.actionButton, styles.primaryButton]}
                onPress={handleStartTrading}
                disabled={aiBalance < 10}
              >
                <Text style={styles.buttonText}>Start Trading (10 AI)</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

export default AITradingBotModal;
