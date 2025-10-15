import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import AITradingBotModal from './AITradingBotModal';
import CoinAnalysisModal from './CoinAnalysisModal';
import { CoinAnalysis } from '../types/aiTradingBot';
import AITradingBotService from '../services/AITradingBotService';

interface CoinPageProps {
  coinSymbol: string;
  coinName: string;
  price: number;
  change24h: number;
  changePercent24h: number;
  marketCap: number;
  volume24h: number;
  rank: number;
  onBack?: () => void;
}

const CoinPage: React.FC<CoinPageProps> = ({
  coinSymbol,
  coinName,
  price,
  change24h,
  changePercent24h,
  marketCap,
  volume24h,
  rank,
  onBack,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showTradingModal, setShowTradingModal] = useState(false);
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [analysis, setAnalysis] = useState<CoinAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [hasInvestorTest, setHasInvestorTest] = useState(false);
  const [isAdult, setIsAdult] = useState(false);
  const [aiBalance, setAiBalance] = useState(0);

  useEffect(() => {
    if (user?.userId) {
      loadUserData();
    }
  }, [user?.userId]);

  const loadUserData = async () => {
    try {
      // Check investor test and age (simulated)
      setHasInvestorTest(true);
      setIsAdult(true);
      
      // Load AI balance
      const AITokenService = (await import('../services/AITokenService')).default;
      const aiTokenService = AITokenService.getInstance();
      const balance = await aiTokenService.getAITokenBalanceSummary(user!.userId);
      setAiBalance(balance.totalAi);
    } catch (error) {
      console.error('Error loading user data:', error);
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
        setAnalysis(result.analysis);
        setShowAnalysisModal(true);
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

  const handleTrading = () => {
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

    setShowTradingModal(true);
  };

  const formatNumber = (num: number): string => {
    if (num >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `${(num / 1e3).toFixed(2)}K`;
    return num.toFixed(2);
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    backButton: {
      padding: 8,
      marginRight: 8,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
    },
    content: {
      flex: 1,
      padding: 16,
    },
    coinInfo: {
      alignItems: 'center',
      marginBottom: 24,
    },
    coinSymbol: {
      fontSize: 28,
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: 4,
    },
    coinName: {
      fontSize: 16,
      color: theme.colors.textSecondary,
      marginBottom: 12,
    },
    price: {
      fontSize: 36,
      fontWeight: '700',
      color: theme.colors.primary,
      marginBottom: 4,
    },
    priceChange: {
      fontSize: 18,
      fontWeight: '500',
      color: changePercent24h >= 0 ? (theme.colors.success || '#00AA00') : (theme.colors.error || '#FF4444'),
    },
    statsContainer: {
      backgroundColor: theme.colors.card,
      borderRadius: 12,
      padding: 16,
      marginBottom: 24,
    },
    statsTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 16,
    },
    statRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    statLabel: {
      fontSize: 14,
      color: theme.colors.textSecondary,
    },
    statValue: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
    },
    actionButtons: {
      flexDirection: 'row',
      gap: 12,
      marginBottom: 24,
    },
    actionButton: {
      flex: 1,
      paddingVertical: 16,
      paddingHorizontal: 24,
      borderRadius: 12,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
    },
    analysisButton: {
      backgroundColor: theme.colors.secondary,
    },
    tradingButton: {
      backgroundColor: theme.colors.primary,
    },
    buttonText: {
      fontSize: 16,
      fontWeight: '600',
      color: '#FFFFFF',
      marginLeft: 8,
    },
    requirements: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 16,
      marginBottom: 16,
    },
    requirementsTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 8,
    },
    requirement: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 4,
    },
    requirementText: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      marginLeft: 8,
    },
    requirementMet: {
      color: theme.colors.success || '#00AA00',
    },
    requirementNotMet: {
      color: theme.colors.error || '#FF4444',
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
  });

  if (isLoading) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          {onBack && (
            <TouchableOpacity onPress={onBack} style={styles.backButton}>
              <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          )}
          <Text style={styles.headerTitle}>{coinSymbol}</Text>
        </View>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
          <Text style={styles.loadingText}>Loading analysis...</Text>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        {onBack && (
          <TouchableOpacity onPress={onBack} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        )}
        <Text style={styles.headerTitle}>{coinSymbol}</Text>
      </View>

      <ScrollView style={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.coinInfo}>
          <Text style={styles.coinSymbol}>{coinSymbol}</Text>
          <Text style={styles.coinName}>{coinName}</Text>
          <Text style={styles.price}>${price.toFixed(2)}</Text>
          <Text style={styles.priceChange}>
            {changePercent24h >= 0 ? '+' : ''}{changePercent24h.toFixed(2)}% 
            ({change24h >= 0 ? '+' : ''}${change24h.toFixed(2)})
          </Text>
        </View>

        <View style={styles.statsContainer}>
          <Text style={styles.statsTitle}>Market Data</Text>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Market Cap</Text>
            <Text style={styles.statValue}>${formatNumber(marketCap)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>24h Volume</Text>
            <Text style={styles.statValue}>${formatNumber(volume24h)}</Text>
          </View>
          <View style={styles.statRow}>
            <Text style={styles.statLabel}>Rank</Text>
            <Text style={styles.statValue}>#{rank}</Text>
          </View>
        </View>

        <View style={styles.actionButtons}>
          <TouchableOpacity
            style={[styles.actionButton, styles.analysisButton]}
            onPress={handleAnalysis}
            disabled={aiBalance < 1}
          >
            <Ionicons name="analytics" size={20} color="#FFFFFF" />
            <Text style={styles.buttonText}>Analysis (1 AI)</Text>
          </TouchableOpacity>
          
          <TouchableOpacity
            style={[styles.actionButton, styles.tradingButton]}
            onPress={handleTrading}
            disabled={!hasInvestorTest || !isAdult || aiBalance < 10}
          >
            <Ionicons name="trending-up" size={20} color="#FFFFFF" />
            <Text style={styles.buttonText}>Trade (10 AI)</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.requirements}>
          <Text style={styles.requirementsTitle}>Trading Requirements</Text>
          <View style={styles.requirement}>
            <Ionicons 
              name={hasInvestorTest ? "checkmark-circle" : "close-circle"} 
              size={16} 
              color={hasInvestorTest ? (theme.colors.success || '#00AA00') : (theme.colors.error || '#FF4444')} 
            />
            <Text style={[styles.requirementText, hasInvestorTest ? styles.requirementMet : styles.requirementNotMet]}>
              Investor Test Completed
            </Text>
          </View>
          <View style={styles.requirement}>
            <Ionicons 
              name={isAdult ? "checkmark-circle" : "close-circle"} 
              size={16} 
              color={isAdult ? (theme.colors.success || '#00AA00') : (theme.colors.error || '#FF4444')} 
            />
            <Text style={[styles.requirementText, isAdult ? styles.requirementMet : styles.requirementNotMet]}>
              18+ Age Requirement
            </Text>
          </View>
          <View style={styles.requirement}>
            <Ionicons 
              name={aiBalance >= 10 ? "checkmark-circle" : "close-circle"} 
              size={16} 
              color={aiBalance >= 10 ? (theme.colors.success || '#00AA00') : (theme.colors.error || '#FF4444')} 
            />
            <Text style={[styles.requirementText, aiBalance >= 10 ? styles.requirementMet : styles.requirementNotMet]}>
              AI Tokens: {aiBalance.toFixed(2)}/10
            </Text>
          </View>
        </View>
      </ScrollView>

      <AITradingBotModal
        visible={showTradingModal}
        onClose={() => setShowTradingModal(false)}
        coinSymbol={coinSymbol}
        onAnalysisPress={(analysis) => {
          setAnalysis(analysis);
          setShowAnalysisModal(true);
        }}
      />

      {analysis && (
        <CoinAnalysisModal
          visible={showAnalysisModal}
          onClose={() => setShowAnalysisModal(false)}
          analysis={analysis}
        />
      )}
    </View>
  );
};

export default CoinPage;
