import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert
} from 'react-native';
import { useTheme } from '../../context/ThemeContext';
import ClaudePositioningService from '../../services/ClaudePositioningService';
import CoinSwapService from '../../services/CoinSwapService';

interface ClaudePositioningComponentProps {
  onClaudePress: (mode: 'claude' | 'claude_plus') => void;
  onCoinSwap: (fromCoin: string, toCoin: string, amount: number) => void;
  userCredits: number;
  isOnline: boolean;
}

const ClaudePositioningComponent: React.FC<ClaudePositioningComponentProps> = ({
  onClaudePress,
  onCoinSwap,
  userCredits,
  isOnline
}) => {
  const { theme } = useTheme();
  const [selectedMode, setSelectedMode] = useState<'claude' | 'claude_plus' | null>(null);
  const [showCoinSwap, setShowCoinSwap] = useState(false);
  const [swapFromCoin, setSwapFromCoin] = useState('ADA');
  const [swapToCoin, setSwapToCoin] = useState('USDC');
  const [swapAmount, setSwapAmount] = useState('');

  const claudeService = ClaudePositioningService.getInstance();
  const coinSwapService = CoinSwapService.getInstance();

  const claudeModes = claudeService.getAllClaudeModes();
  const supportedCoins = coinSwapService.getSupportedCoins();

  const handleClaudePress = (mode: 'claude' | 'claude_plus') => {
    const validation = claudeService.validateClaudeUsage(mode, userCredits, isOnline);
    
    if (!validation.canUse) {
      Alert.alert(
        'Cannot Use Claude',
        validation.reason || 'Unknown error',
        [
          { text: 'OK' },
          ...(validation.suggestions ? [{ text: 'Get Help', onPress: () => {} }] : [])
        ]
      );
      return;
    }

    setSelectedMode(mode);
    onClaudePress(mode);
  };

  const handleCoinSwap = () => {
    if (!swapAmount || isNaN(Number(swapAmount))) {
      Alert.alert('Invalid Amount', 'Please enter a valid amount');
      return;
    }

    onCoinSwap(swapFromCoin, swapToCoin, Number(swapAmount));
    setShowCoinSwap(false);
  };

  const renderClaudeMode = (mode: any) => {
    const isSelected = selectedMode === mode.id;
    const validation = claudeService.validateClaudeUsage(mode.id, userCredits, isOnline);
    const canUse = validation.canUse;

    return (
      <TouchableOpacity
        key={mode.id}
        style={[
          styles.claudeModeCard,
          {
            backgroundColor: isSelected 
              ? theme.colors.primary 
              : canUse 
                ? theme.colors.surface 
                : theme.colors.background,
            borderColor: isSelected 
              ? theme.colors.primary 
              : canUse 
                ? theme.colors.border 
                : theme.colors.border,
            opacity: canUse ? 1 : 0.6
          }
        ]}
        onPress={() => canUse && handleClaudePress(mode.id)}
        disabled={!canUse}
      >
        <View style={styles.modeHeader}>
          <Text style={[
            styles.modeName,
            {
              color: isSelected 
                ? theme.colors.background 
                : theme.colors.text
            }
          ]}>
            {mode.name}
          </Text>
          <Text style={[
            styles.modePosition,
            {
              color: isSelected 
                ? theme.colors.background 
                : theme.colors.textSecondary
            }
          ]}>
            {mode.position === 'before_play' ? 'Before Play' : 'After Play'}
          </Text>
        </View>

        <Text style={[
          styles.modeDescription,
          {
            color: isSelected 
              ? theme.colors.background 
              : theme.colors.textSecondary
          }
        ]}>
          {mode.description}
        </Text>

        <View style={styles.modeFeatures}>
          <View style={styles.featureRow}>
            <Text style={[
              styles.featureLabel,
              {
                color: isSelected 
                  ? theme.colors.background 
                  : theme.colors.textSecondary
              }
            ]}>
              Credits:
            </Text>
            <Text style={[
              styles.featureValue,
              {
                color: isSelected 
                  ? theme.colors.background 
                  : theme.colors.text
              }
            ]}>
              {mode.creditsRequired === 0 ? 'Free' : `${mode.creditsRequired} credit`}
            </Text>
          </View>

          <View style={styles.featureRow}>
            <Text style={[
              styles.featureLabel,
              {
                color: isSelected 
                  ? theme.colors.background 
                  : theme.colors.textSecondary
              }
            ]}>
              Offline:
            </Text>
            <Text style={[
              styles.featureValue,
              {
                color: isSelected 
                  ? theme.colors.background 
                  : theme.colors.text
              }
            ]}>
              {mode.offlineCapable ? 'Yes' : 'No'}
            </Text>
          </View>

          <View style={styles.featureRow}>
            <Text style={[
              styles.featureLabel,
              {
                color: isSelected 
                  ? theme.colors.background 
                  : theme.colors.textSecondary
              }
            ]}>
              Coin Swap:
            </Text>
            <Text style={[
              styles.featureValue,
              {
                color: isSelected 
                  ? theme.colors.background 
                  : theme.colors.text
              }
            ]}>
              {mode.coinSwapEnabled ? 'Yes' : 'No'}
            </Text>
          </View>
        </View>

        {!canUse && (
          <Text style={[styles.errorText, { color: theme.colors.error }]}>
            {validation.reason}
          </Text>
        )}

        {isSelected && (
          <View style={[styles.initialMessage, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.initialMessageText, { color: theme.colors.text }]}>
              {mode.initialMessage}
            </Text>
          </View>
        )}
      </TouchableOpacity>
    );
  };

  const renderCoinSwapModal = () => {
    if (!showCoinSwap) return null;

    return (
      <View style={[styles.coinSwapModal, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
          Swap Coins
        </Text>

        <View style={styles.swapForm}>
          <View style={styles.swapRow}>
            <Text style={[styles.swapLabel, { color: theme.colors.text }]}>
              From:
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {supportedCoins.map((coin) => (
                <TouchableOpacity
                  key={coin.symbol}
                  style={[
                    styles.coinButton,
                    {
                      backgroundColor: swapFromCoin === coin.symbol 
                        ? theme.colors.primary 
                        : theme.colors.background,
                      borderColor: swapFromCoin === coin.symbol 
                        ? theme.colors.primary 
                        : theme.colors.border
                    }
                  ]}
                  onPress={() => setSwapFromCoin(coin.symbol)}
                >
                  <Text style={styles.coinIcon}>{coin.icon}</Text>
                  <Text style={[
                    styles.coinSymbol,
                    {
                      color: swapFromCoin === coin.symbol 
                        ? theme.colors.background 
                        : theme.colors.text
                    }
                  ]}>
                    {coin.symbol}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.swapRow}>
            <Text style={[styles.swapLabel, { color: theme.colors.text }]}>
              To:
            </Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {supportedCoins.map((coin) => (
                <TouchableOpacity
                  key={coin.symbol}
                  style={[
                    styles.coinButton,
                    {
                      backgroundColor: swapToCoin === coin.symbol 
                        ? theme.colors.primary 
                        : theme.colors.background,
                      borderColor: swapToCoin === coin.symbol 
                        ? theme.colors.primary 
                        : theme.colors.border
                    }
                  ]}
                  onPress={() => setSwapToCoin(coin.symbol)}
                >
                  <Text style={styles.coinIcon}>{coin.icon}</Text>
                  <Text style={[
                    styles.coinSymbol,
                    {
                      color: swapToCoin === coin.symbol 
                        ? theme.colors.background 
                        : theme.colors.text
                    }
                  ]}>
                    {coin.symbol}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          <View style={styles.swapRow}>
            <Text style={[styles.swapLabel, { color: theme.colors.text }]}>
              Amount:
            </Text>
            <TouchableOpacity
              style={[styles.amountInput, { 
                backgroundColor: theme.colors.background,
                borderColor: theme.colors.border,
                color: theme.colors.text
              }]}
              onPress={() => {
                Alert.prompt(
                  'Enter Amount',
                  `Amount in ${swapFromCoin}`,
                  (text) => setSwapAmount(text || '')
                );
              }}
            >
              <Text style={[
                styles.amountText,
                { color: swapAmount ? theme.colors.text : theme.colors.textSecondary }
              ]}>
                {swapAmount || 'Enter amount...'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.modalActions}>
          <TouchableOpacity
            style={[styles.cancelButton, { borderColor: theme.colors.border }]}
            onPress={() => setShowCoinSwap(false)}
          >
            <Text style={[styles.cancelButtonText, { color: theme.colors.text }]}>
              Cancel
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.swapButton, { backgroundColor: theme.colors.primary }]}
            onPress={handleCoinSwap}
          >
            <Text style={[styles.swapButtonText, { color: theme.colors.background }]}>
              Swap Coins
            </Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <Text style={[styles.title, { color: theme.colors.text }]}>
        Choose Your Claude Assistant
      </Text>

      <View style={styles.claudeModes}>
        {claudeModes.map(renderClaudeMode)}
      </View>

      {selectedMode && (
        <View style={[styles.selectedModeInfo, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.infoTitle, { color: theme.colors.text }]}>
            {claudeService.getClaudeMode(selectedMode)?.name} Features
          </Text>
          
          <View style={styles.capabilities}>
            {claudeService.getClaudeMode(selectedMode)?.capabilities.map((capability, index) => (
              <Text key={index} style={[styles.capability, { color: theme.colors.textSecondary }]}>
                • {capability}
              </Text>
            ))}
          </View>

          {claudeService.getClaudeMode(selectedMode)?.coinSwapEnabled && (
            <TouchableOpacity
              style={[styles.coinSwapButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => setShowCoinSwap(true)}
            >
              <Text style={[styles.coinSwapButtonText, { color: theme.colors.background }]}>
                💱 Swap Coins
              </Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {renderCoinSwapModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  claudeModes: {
    gap: 16,
  },
  claudeModeCard: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
  },
  modeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  modeName: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modePosition: {
    fontSize: 12,
    fontWeight: '500',
  },
  modeDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  modeFeatures: {
    gap: 4,
  },
  featureRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  featureLabel: {
    fontSize: 12,
  },
  featureValue: {
    fontSize: 12,
    fontWeight: '500',
  },
  errorText: {
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
  initialMessage: {
    marginTop: 12,
    padding: 12,
    borderRadius: 8,
  },
  initialMessageText: {
    fontSize: 14,
    fontStyle: 'italic',
    textAlign: 'center',
  },
  selectedModeInfo: {
    marginTop: 20,
    padding: 16,
    borderRadius: 12,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  capabilities: {
    marginBottom: 16,
  },
  capability: {
    fontSize: 14,
    marginBottom: 4,
  },
  coinSwapButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  coinSwapButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  coinSwapModal: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    padding: 20,
    justifyContent: 'center',
    zIndex: 1000,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
  },
  swapForm: {
    gap: 16,
  },
  swapRow: {
    gap: 8,
  },
  swapLabel: {
    fontSize: 16,
    fontWeight: '500',
  },
  coinButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    marginRight: 8,
    borderRadius: 8,
    borderWidth: 1,
    minWidth: 80,
  },
  coinIcon: {
    fontSize: 16,
    marginRight: 4,
  },
  coinSymbol: {
    fontSize: 14,
    fontWeight: '500',
  },
  amountInput: {
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
  },
  amountText: {
    fontSize: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
  },
  cancelButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '500',
  },
  swapButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  swapButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ClaudePositioningComponent;
