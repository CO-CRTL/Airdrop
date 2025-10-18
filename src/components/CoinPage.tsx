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
import CoinAnalysisModal from './CoinAnalysisModal';
import InvestmentDisclaimer from './InvestmentDisclaimer';
import EducationalLabel from './EducationalLabel';
import KOTLHighlights from './KOTLHighlights';

interface CoinPageProps {
  coinSymbol: string;
  coinName: string;
  price: number;
  change24h: number;
  changePercent24h: number;
  marketCap: number;
  volume24h: number;
  rank: number;
  category?: 'ALL' | 'CO' | 'PY' | 'FUN';
  isKOTL?: boolean;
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
  category = 'ALL',
  isKOTL = false,
  onBack,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showAnalysisModal, setShowAnalysisModal] = useState(false);
  const [analysis, setAnalysis] = useState<CoinAnalysis | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isAdult, setIsAdult] = useState(false);
  const [aiBalance, setAiBalance] = useState(0);
  const [showTicker, setShowTicker] = useState(true);

  useEffect(() => {
    if (user?.userId) {
      loadUserData();
    }
  }, [user?.userId]);

  const loadUserData = async () => {
    try {
      // Check age (simulated)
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
      Alert.alert('Insufficient Credits', 'You need at least 1 Credit for analysis');
      return;
    }

    // Analysis feature temporarily disabled
    Alert.alert('Coming Soon', 'Coin analysis feature will be available soon');
  };

  const handleExternalTrading = () => {
    Alert.alert(
      'External Trading Platforms',
      'For cryptocurrency trading, please use external platforms like Coinbase, Binance, or other regulated exchanges. This app provides educational content only.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Open Coinbase', onPress: () => {
          // In a real app, this would open the Coinbase app or website
          console.log('Opening Coinbase...');
        }},
        { text: 'Open Binance', onPress: () => {
          // In a real app, this would open the Binance app or website
          console.log('Opening Binance...');
        }}
      ]
    );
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
    tickerToggleContainer: {
      marginBottom: 16,
      alignItems: 'center',
    },
    tickerToggle: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 20,
      backgroundColor: theme.colors.background,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    tickerToggleActive: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    tickerToggleText: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.textSecondary,
      marginLeft: 6,
    },
    tickerToggleTextActive: {
      color: '#FFFFFF',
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
        {/* KOTL Highlights */}
        {isKOTL && (
          <KOTLHighlights
            coinSymbol={coinSymbol}
            rank={rank}
            category={category}
            isKOTL={isKOTL}
            onPress={() => {}}
          />
        )}

        {/* Ticker Toggle */}
        <View style={styles.tickerToggleContainer}>
          <TouchableOpacity
            style={[styles.tickerToggle, showTicker && styles.tickerToggleActive]}
            onPress={() => setShowTicker(!showTicker)}
          >
            <Ionicons
              name="pulse"
              size={16}
              color={showTicker ? '#FFFFFF' : theme.colors.textSecondary}
            />
            <Text style={[styles.tickerToggleText, showTicker && styles.tickerToggleTextActive]}>
              Ticker
            </Text>
          </TouchableOpacity>
        </View>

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
            <Text style={styles.buttonText}>Analysis (1 Credit)</Text>
          </TouchableOpacity>
          <EducationalLabel compact />
          
          <TouchableOpacity
            style={[styles.actionButton, styles.tradingButton]}
            onPress={handleExternalTrading}
            disabled={!isAdult}
          >
            <Ionicons name="trending-up" size={20} color="#FFFFFF" />
            <Text style={styles.buttonText}>External Trading (18+)</Text>
          </TouchableOpacity>
        </View>

        <InvestmentDisclaimer />

        <View style={styles.requirements}>
          <Text style={styles.requirementsTitle}>External Trading Requirements</Text>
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
              name="information-circle" 
              size={16} 
              color={theme.colors.textSecondary} 
            />
            <Text style={styles.requirementText}>
              Use external regulated exchanges for actual trading
            </Text>
          </View>
          <View style={styles.requirement}>
            <Ionicons 
              name="school" 
              size={16} 
              color={theme.colors.primary} 
            />
            <Text style={styles.requirementText}>
              This app provides educational content only
            </Text>
          </View>
        </View>
      </ScrollView>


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

