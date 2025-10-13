import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
// import { PieChart } from 'react-native-chart-kit';
import PortfolioService from '../../services/PortfolioService';

interface DailyBreakdownItem {
  id: string;
  label: string;
  adaAmount: number;
  by?: string;
  at: string;
  type?: 'mining' | 'airdrop' | 'claim' | 'bonus' | 'other';
  token?: string;
  description?: string;
}

interface DailyBreakdownData {
  dateUtc: string;
  totalAda: number;
  items: DailyBreakdownItem[];
}

interface DailyBreakdownModalProps {
  isVisible: boolean;
  onClose: () => void;
  userId: string;
  selectedDate?: string; // YYYY-MM-DD format
}

const screenWidth = 350; // Fixed width for now

const DailyBreakdownModal: React.FC<DailyBreakdownModalProps> = ({
  isVisible,
  onClose,
  userId,
  selectedDate,
}) => {
  const [loading, setLoading] = useState(false);
  const [breakdownData, setBreakdownData] = useState<DailyBreakdownData[]>([]);
  const [selectedDay, setSelectedDay] = useState<DailyBreakdownData | null>(null);
  const [viewMode, setViewMode] = useState<'overview' | 'detailed'>('overview');
  const [timeframe, setTimeframe] = useState<'7d' | '30d' | '90d' | 'all'>('7d');

  useEffect(() => {
    if (isVisible && userId) {
      loadBreakdownData();
    }
  }, [isVisible, userId, timeframe]);

  const loadBreakdownData = async () => {
    try {
      setLoading(true);
      const data = await PortfolioService.getDailyBreakdown(userId);
      
      // Filter by timeframe
      const filteredData = filterByTimeframe(data, timeframe);
      
      // Process and enhance the data
      const processedData = filteredData.map(day => ({
        ...day,
        items: day.items.map(item => ({
          ...item,
          type: categorizeItemType(item.label),
          token: extractTokenFromLabel(item.label),
          description: generateDescription(item)
        }))
      })) as DailyBreakdownData[];

      setBreakdownData(processedData);
      
      // Set selected day (most recent or specified date)
      if (selectedDate) {
        const day = processedData.find(d => d.dateUtc === selectedDate);
        setSelectedDay(day || processedData[0] || null);
      } else {
        setSelectedDay(processedData[0] || null);
      }
    } catch (error) {
      console.error('Error loading breakdown data:', error);
    } finally {
      setLoading(false);
    }
  };

  const filterByTimeframe = (data: DailyBreakdownData[], timeframe: string): DailyBreakdownData[] => {
    const now = new Date();
    const cutoffDate = new Date();
    
    switch (timeframe) {
      case '7d':
        cutoffDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        cutoffDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        cutoffDate.setDate(now.getDate() - 90);
        break;
      case 'all':
      default:
        return data;
    }
    
    return data.filter(day => new Date(day.dateUtc) >= cutoffDate);
  };

  const categorizeItemType = (label: string): DailyBreakdownItem['type'] => {
    const lower = label.toLowerCase();
    if (lower.includes('mining') || lower.includes('play')) return 'mining';
    if (lower.includes('airdrop')) return 'airdrop';
    if (lower.includes('claim')) return 'claim';
    if (lower.includes('bonus')) return 'bonus';
    return 'other';
  };

  const extractTokenFromLabel = (label: string): string => {
    const lower = label.toLowerCase();
    if (lower.includes('py')) return 'Py';
    if (lower.includes('co')) return 'CO';
    if (lower.includes('ada')) return 'ADA';
    return 'Unknown';
  };

  const generateDescription = (item: any): string => {
    return item.label || 'Transaction';
  };

  const formatAda = (value: number) => {
    if (value >= 1) return `${value.toFixed(2)} ADA`;
    return `${(value * 1000).toFixed(0)} mADA`;
  };

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    // Always use US English format
    return date.toLocaleDateString('en-US', { 
      month: 'short', 
      day: 'numeric',
      year: date.getFullYear() !== new Date().getFullYear() ? 'numeric' : undefined
    });
  };

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'mining': return '#10B981';
      case 'airdrop': return '#3B82F6';
      case 'claim': return '#F59E0B';
      case 'bonus': return '#8B5CF6';
      default: return '#6B7280';
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'mining': return 'hammer-outline';
      case 'airdrop': return 'gift-outline';
      case 'claim': return 'checkmark-circle-outline';
      case 'bonus': return 'star-outline';
      default: return 'ellipse-outline';
    }
  };

  const calculateTotalByType = (items: DailyBreakdownItem[]) => {
    const totals: Record<string, number> = {};
    items.forEach(item => {
      totals[item.type] = (totals[item.type] || 0) + item.adaAmount;
    });
    return totals;
  };

  const preparePieChartData = (items: DailyBreakdownItem[]) => {
    const totals = calculateTotalByType(items);
    return Object.entries(totals).map(([type, amount], index) => ({
      name: type.charAt(0).toUpperCase() + type.slice(1),
      population: Math.abs(amount),
      color: getTypeColor(type),
      legendFontColor: '#7F7F7F',
      legendFontSize: 12,
    }));
  };

  const renderOverview = () => {
    if (!selectedDay) return null;

    const pieData = preparePieChartData(selectedDay.items);
    const totals = calculateTotalByType(selectedDay.items);

    return (
      <View style={styles.overviewContainer}>
        {/* Date Header */}
        <View style={styles.dateHeader}>
          <Text style={styles.dateText}>{formatDate(selectedDay.dateUtc)}</Text>
          <Text style={styles.totalAdaText}>
            Total: {formatAda(selectedDay.totalAda)}
          </Text>
        </View>

        {/* Pie Chart */}
        {pieData.length > 0 && (
          <View style={styles.chartContainer}>
            {/* TODO: Implement pie chart with react-native-chart-kit */}
            <View style={styles.placeholderChart}>
              <Text style={styles.placeholderChartText}>Pie Chart Placeholder</Text>
              <Text style={styles.placeholderChartSubtext}>
                {pieData.map(item => `${item.name}: ${item.population}`).join('\n')}
              </Text>
            </View>
          </View>
        )}

        {/* Type Breakdown */}
        <View style={styles.typeBreakdown}>
          {Object.entries(totals).map(([type, amount]) => (
            <View key={type} style={styles.typeRow}>
              <View style={styles.typeLeft}>
                <Ionicons 
                  name={getTypeIcon(type)} 
                  size={16} 
                  color={getTypeColor(type)} 
                />
                <Text style={styles.typeLabel}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Text>
              </View>
              <Text style={styles.typeAmount}>{formatAda(amount)}</Text>
            </View>
          ))}
        </View>
      </View>
    );
  };

  const renderDetailed = () => {
    if (!selectedDay) return null;

    return (
      <View style={styles.detailedContainer}>
        <View style={styles.detailedHeader}>
          <Text style={styles.detailedTitle}>Transaction Details</Text>
          <Text style={styles.detailedDate}>{formatDate(selectedDay.dateUtc)}</Text>
        </View>

        <ScrollView style={styles.transactionsList}>
          {selectedDay.items.map((item, index) => (
            <View key={item.id || index} style={styles.transactionItem}>
              <View style={styles.transactionLeft}>
                <View style={[styles.transactionIcon, { backgroundColor: getTypeColor(item.type) + '20' }]}>
                  <Ionicons 
                    name={getTypeIcon(item.type)} 
                    size={16} 
                    color={getTypeColor(item.type)} 
                  />
                </View>
                <View style={styles.transactionInfo}>
                  <Text style={styles.transactionLabel}>{item.description}</Text>
                  <Text style={styles.transactionMeta}>
                    {item.token && `${item.token} • `}
                    {new Date(item.at).toLocaleTimeString('en-US', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    })}
                  </Text>
                </View>
              </View>
              <View style={styles.transactionRight}>
                <Text style={[
                  styles.transactionAmount,
                  { color: item.adaAmount >= 0 ? '#10B981' : '#EF4444' }
                ]}>
                  {item.adaAmount >= 0 ? '+' : ''}{formatAda(item.adaAmount)}
                </Text>
              </View>
            </View>
          ))}
        </ScrollView>
      </View>
    );
  };

  return (
    <Modal
      visible={isVisible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.overlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={styles.headerLeft}>
              <Ionicons name="analytics" size={24} color="#3154A5" />
              <Text style={styles.title}>Daily Breakdown</Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          {/* Timeframe Selector */}
          <View style={styles.timeframeSelector}>
            {(['7d', '30d', '90d', 'all'] as const).map((tf) => (
              <TouchableOpacity
                key={tf}
                style={[styles.timeframeButton, timeframe === tf && styles.timeframeButtonActive]}
                onPress={() => setTimeframe(tf)}
              >
                <Text style={[
                  styles.timeframeButtonText,
                  timeframe === tf && styles.timeframeButtonTextActive
                ]}>
                  {tf === 'all' ? 'All Time' : tf.toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>

          {/* View Mode Toggle */}
          <View style={styles.viewModeSelector}>
            <TouchableOpacity
              style={[styles.viewModeButton, viewMode === 'overview' && styles.viewModeButtonActive]}
              onPress={() => setViewMode('overview')}
            >
              <Ionicons name="pie-chart" size={16} color={viewMode === 'overview' ? '#fff' : '#6B7280'} />
              <Text style={[
                styles.viewModeButtonText,
                viewMode === 'overview' && styles.viewModeButtonTextActive
              ]}>
                Overview
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.viewModeButton, viewMode === 'detailed' && styles.viewModeButtonActive]}
              onPress={() => setViewMode('detailed')}
            >
              <Ionicons name="list" size={16} color={viewMode === 'detailed' ? '#fff' : '#6B7280'} />
              <Text style={[
                styles.viewModeButtonText,
                viewMode === 'detailed' && styles.viewModeButtonTextActive
              ]}>
                Details
              </Text>
            </TouchableOpacity>
          </View>

          {/* Day Selector */}
          {breakdownData.length > 1 && (
            <ScrollView horizontal style={styles.daySelector} showsHorizontalScrollIndicator={false}>
              {breakdownData.map((day) => (
                <TouchableOpacity
                  key={day.dateUtc}
                  style={[
                    styles.dayButton,
                    selectedDay?.dateUtc === day.dateUtc && styles.dayButtonActive
                  ]}
                  onPress={() => setSelectedDay(day)}
                >
                  <Text style={[
                    styles.dayButtonText,
                    selectedDay?.dateUtc === day.dateUtc && styles.dayButtonTextActive
                  ]}>
                    {formatDate(day.dateUtc)}
                  </Text>
                  <Text style={[
                    styles.dayButtonAmount,
                    selectedDay?.dateUtc === day.dateUtc && styles.dayButtonAmountActive
                  ]}>
                    {formatAda(day.totalAda)}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          )}

          {/* Content */}
          <View style={styles.content}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3154A5" />
                <Text style={styles.loadingText}>Loading breakdown data...</Text>
              </View>
            ) : selectedDay ? (
              viewMode === 'overview' ? renderOverview() : renderDetailed()
            ) : (
              <View style={styles.emptyContainer}>
                <Ionicons name="analytics-outline" size={48} color="#D1D5DB" />
                <Text style={styles.emptyText}>No data available</Text>
                <Text style={styles.emptySubtext}>
                  No transactions found for the selected timeframe
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContainer: {
    backgroundColor: '#fff',
    borderRadius: 16,
    width: '95%',
    maxHeight: '90%',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 8,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    marginLeft: 8,
  },
  closeButton: {
    padding: 4,
  },
  timeframeSelector: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingVertical: 12,
    gap: 8,
  },
  timeframeButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
  },
  timeframeButtonActive: {
    backgroundColor: '#3154A5',
  },
  timeframeButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  timeframeButtonTextActive: {
    color: '#fff',
  },
  viewModeSelector: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    paddingBottom: 12,
    gap: 8,
  },
  viewModeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    gap: 6,
  },
  viewModeButtonActive: {
    backgroundColor: '#3154A5',
  },
  viewModeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  viewModeButtonTextActive: {
    color: '#fff',
  },
  daySelector: {
    paddingHorizontal: 20,
    paddingBottom: 12,
  },
  dayButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
    alignItems: 'center',
  },
  dayButtonActive: {
    backgroundColor: '#10B981',
  },
  dayButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  dayButtonTextActive: {
    color: '#fff',
  },
  dayButtonAmount: {
    fontSize: 10,
    color: '#9CA3AF',
    marginTop: 2,
  },
  dayButtonAmountActive: {
    color: '#fff',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 12,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
    textAlign: 'center',
  },
  overviewContainer: {
    flex: 1,
  },
  dateHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  dateText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  totalAdaText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#10B981',
  },
  chartContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  placeholderChart: {
    width: screenWidth * 0.7,
    height: 200,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  placeholderChartText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
  },
  placeholderChartSubtext: {
    fontSize: 12,
    color: '#9CA3AF',
    textAlign: 'center',
  },
  typeBreakdown: {
    gap: 8,
  },
  typeRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
  },
  typeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  typeLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  typeAmount: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
  },
  detailedContainer: {
    flex: 1,
  },
  detailedHeader: {
    marginBottom: 16,
  },
  detailedTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  detailedDate: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  transactionsList: {
    flex: 1,
  },
  transactionItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    marginBottom: 8,
  },
  transactionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  transactionIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 2,
  },
  transactionMeta: {
    fontSize: 12,
    color: '#6B7280',
  },
  transactionRight: {
    alignItems: 'flex-end',
  },
  transactionAmount: {
    fontSize: 14,
    fontWeight: '700',
  },
});

export default DailyBreakdownModal;
