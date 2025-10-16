import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  TouchableOpacity,
  ScrollView,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { CoinAnalysis, NewsItem } from '../types/aiTradingBot';

interface CoinAnalysisModalProps {
  visible: boolean;
  onClose: () => void;
  analysis: CoinAnalysis;
}

const CoinAnalysisModal: React.FC<CoinAnalysisModalProps> = ({
  visible,
  onClose,
  analysis,
}) => {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState<'overview' | 'technical' | 'news'>('overview');

  const formatNumber = (num: number): string => {
    if (num >= 1e9) return `${(num / 1e9).toFixed(2)}B`;
    if (num >= 1e6) return `${(num / 1e6).toFixed(2)}M`;
    if (num >= 1e3) return `${(num / 1e3).toFixed(2)}K`;
    return num.toFixed(2);
  };

  const getTrendColor = (trend: string): string => {
    switch (trend) {
      case 'bullish': return theme.colors.success || '#00AA00';
      case 'bearish': return theme.colors.error || '#FF4444';
      default: return theme.colors.textSecondary;
    }
  };

  const getTrendIcon = (trend: string): string => {
    switch (trend) {
      case 'bullish': return 'trending-up';
      case 'bearish': return 'trending-down';
      default: return 'trending-flat';
    }
  };

  const getSentimentColor = (sentiment: string): string => {
    switch (sentiment) {
      case 'positive': return theme.colors.success || '#00AA00';
      case 'negative': return theme.colors.error || '#FF4444';
      default: return theme.colors.textSecondary;
    }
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
      maxWidth: 600,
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
    priceSection: {
      alignItems: 'center',
      marginBottom: 24,
    },
    coinSymbol: {
      fontSize: 24,
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: 8,
    },
    price: {
      fontSize: 32,
      fontWeight: '700',
      color: theme.colors.primary,
      marginBottom: 4,
    },
    priceChange: {
      fontSize: 16,
      fontWeight: '500',
      color: analysis.changePercent24h >= 0 ? (theme.colors.success || '#00AA00') : (theme.colors.error || '#FF4444'),
    },
    tabContainer: {
      flexDirection: 'row',
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 4,
      marginBottom: 20,
    },
    tab: {
      flex: 1,
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 6,
      alignItems: 'center',
    },
    activeTab: {
      backgroundColor: theme.colors.primary,
    },
    tabText: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.textSecondary,
    },
    activeTabText: {
      color: '#FFFFFF',
    },
    section: {
      marginBottom: 20,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 12,
    },
    metricRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 8,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    metricLabel: {
      fontSize: 14,
      color: theme.colors.textSecondary,
    },
    metricValue: {
      fontSize: 14,
      fontWeight: '500',
      color: theme.colors.text,
    },
    customMetrics: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 16,
      marginBottom: 16,
    },
    metricGrid: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 12,
    },
    metricCard: {
      flex: 1,
      minWidth: '45%',
      backgroundColor: theme.colors.card,
      borderRadius: 8,
      padding: 12,
      alignItems: 'center',
    },
    metricCardValue: {
      fontSize: 18,
      fontWeight: '600',
      color: theme.colors.primary,
      marginBottom: 4,
    },
    metricCardLabel: {
      fontSize: 12,
      color: theme.colors.textSecondary,
      textAlign: 'center',
    },
    technicalSection: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 16,
    },
    trendIndicator: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    trendText: {
      fontSize: 16,
      fontWeight: '500',
      marginLeft: 8,
    },
    newsItem: {
      backgroundColor: theme.colors.background,
      borderRadius: 8,
      padding: 16,
      marginBottom: 12,
    },
    newsTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 8,
    },
    newsSummary: {
      fontSize: 14,
      color: theme.colors.textSecondary,
      lineHeight: 20,
      marginBottom: 8,
    },
    newsMeta: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
    },
    newsSource: {
      fontSize: 12,
      color: theme.colors.textSecondary,
    },
    newsSentiment: {
      fontSize: 12,
      fontWeight: '500',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 12,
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

  const renderOverview = () => (
    <ScrollView showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Market Data</Text>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Market Cap</Text>
          <Text style={styles.metricValue}>${formatNumber(analysis.marketCap)}</Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>24h Volume</Text>
          <Text style={styles.metricValue}>${formatNumber(analysis.volume24h)}</Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Rank</Text>
          <Text style={styles.metricValue}>#{analysis.marketData.rank}</Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>Circulating Supply</Text>
          <Text style={styles.metricValue}>{formatNumber(analysis.marketData.circulatingSupply)}</Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>All-Time High</Text>
          <Text style={styles.metricValue}>${analysis.marketData.ath.toFixed(2)}</Text>
        </View>
        <View style={styles.metricRow}>
          <Text style={styles.metricLabel}>All-Time Low</Text>
          <Text style={styles.metricValue}>${analysis.marketData.atl.toFixed(2)}</Text>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Platform Metrics</Text>
        <View style={styles.customMetrics}>
          <View style={styles.metricGrid}>
            <View style={styles.metricCard}>
              <Text style={styles.metricCardValue}>{analysis.customMetrics.platformScore.toFixed(1)}</Text>
              <Text style={styles.metricCardLabel}>Platform Score</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricCardValue}>{analysis.customMetrics.communityActivity.toFixed(1)}</Text>
              <Text style={styles.metricCardLabel}>Community Activity</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricCardValue}>{analysis.customMetrics.developmentActivity.toFixed(1)}</Text>
              <Text style={styles.metricCardLabel}>Development Activity</Text>
            </View>
            <View style={styles.metricCard}>
              <Text style={styles.metricCardValue}>{analysis.customMetrics.adoptionRate.toFixed(1)}</Text>
              <Text style={styles.metricCardLabel}>Adoption Rate</Text>
            </View>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderTechnical = () => (
    <ScrollView showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Technical Analysis</Text>
        <View style={styles.technicalSection}>
          <View style={styles.trendIndicator}>
            <Ionicons 
              name={getTrendIcon(analysis.technicalAnalysis.trend)} 
              size={20} 
              color={getTrendColor(analysis.technicalAnalysis.trend)} 
            />
            <Text style={[styles.trendText, { color: getTrendColor(analysis.technicalAnalysis.trend) }]}>
              {analysis.technicalAnalysis.trend.toUpperCase()} TREND
            </Text>
          </View>
          
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Support Level</Text>
            <Text style={styles.metricValue}>${analysis.technicalAnalysis.support.toFixed(2)}</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>Resistance Level</Text>
            <Text style={styles.metricValue}>${analysis.technicalAnalysis.resistance.toFixed(2)}</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>RSI (14)</Text>
            <Text style={styles.metricValue}>{analysis.technicalAnalysis.rsi.toFixed(2)}</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>MACD</Text>
            <Text style={[styles.metricValue, { color: getTrendColor(analysis.technicalAnalysis.macd) }]}>
              {analysis.technicalAnalysis.macd.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Moving Averages</Text>
        <View style={styles.technicalSection}>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>SMA 20</Text>
            <Text style={styles.metricValue}>${analysis.technicalAnalysis.movingAverages.sma20.toFixed(2)}</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>SMA 50</Text>
            <Text style={styles.metricValue}>${analysis.technicalAnalysis.movingAverages.sma50.toFixed(2)}</Text>
          </View>
          <View style={styles.metricRow}>
            <Text style={styles.metricLabel}>SMA 200</Text>
            <Text style={styles.metricValue}>${analysis.technicalAnalysis.movingAverages.sma200.toFixed(2)}</Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );

  const renderNews = () => (
    <ScrollView showsVerticalScrollIndicator={false}>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Latest News</Text>
        {analysis.news.map((item: NewsItem) => (
          <View key={item.id} style={styles.newsItem}>
            <Text style={styles.newsTitle}>{item.title}</Text>
            <Text style={styles.newsSummary}>{item.summary}</Text>
            <View style={styles.newsMeta}>
              <Text style={styles.newsSource}>{item.source}</Text>
              <Text style={[
                styles.newsSentiment,
                { 
                  backgroundColor: getSentimentColor(item.sentiment) + '20',
                  color: getSentimentColor(item.sentiment)
                }
              ]}>
                {item.sentiment.toUpperCase()}
              </Text>
            </View>
          </View>
        ))}
      </View>
    </ScrollView>
  );

  const renderCurrentContent = () => {
    switch (activeTab) {
      case 'overview': return renderOverview();
      case 'technical': return renderTechnical();
      case 'news': return renderNews();
      default: return renderOverview();
    }
  };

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
            <Text style={styles.modalTitle}>Coin Analysis</Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <View style={styles.priceSection}>
            <Text style={styles.coinSymbol}>{analysis.coinSymbol}</Text>
            <Text style={styles.price}>${analysis.price.toFixed(2)}</Text>
            <Text style={styles.priceChange}>
              {analysis.changePercent24h >= 0 ? '+' : ''}{analysis.changePercent24h.toFixed(2)}% 
              ({analysis.change24h >= 0 ? '+' : ''}${analysis.change24h.toFixed(2)})
            </Text>
          </View>

          <View style={styles.tabContainer}>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'overview' && styles.activeTab]}
              onPress={() => setActiveTab('overview')}
            >
              <Text style={[styles.tabText, activeTab === 'overview' && styles.activeTabText]}>
                Overview
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'technical' && styles.activeTab]}
              onPress={() => setActiveTab('technical')}
            >
              <Text style={[styles.tabText, activeTab === 'technical' && styles.activeTabText]}>
                Technical
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.tab, activeTab === 'news' && styles.activeTab]}
              onPress={() => setActiveTab('news')}
            >
              <Text style={[styles.tabText, activeTab === 'news' && styles.activeTabText]}>
                News
              </Text>
            </TouchableOpacity>
          </View>

          {renderCurrentContent()}
        </View>
      </View>
    </Modal>
  );
};

export default CoinAnalysisModal;


