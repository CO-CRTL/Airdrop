/**
 * CoinMarketCustomizationEditor - Customize coin market displays
 * Allows users to select coins and configure their visualization
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  Switch,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import CoinMarketCustomizationService, {
  CoinCustomization,
  VisualizationType,
  APIDataField,
} from '../../services/CoinMarketCustomizationService';

interface CoinMarketCustomizationEditorProps {
  visible: boolean;
  onClose: () => void;
}

const CoinMarketCustomizationEditor: React.FC<CoinMarketCustomizationEditorProps> = ({
  visible,
  onClose,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [selectedCoin, setSelectedCoin] = useState<string | null>(null);
  const [coinSearch, setCoinSearch] = useState('');
  const [customizations, setCustomizations] = useState<Map<string, CoinCustomization>>(new Map());
  const [availableCoins, setAvailableCoins] = useState<Array<{ id: string; symbol: string; name: string }>>([]);

  const service = CoinMarketCustomizationService.getInstance();

  useEffect(() => {
    if (visible && user?.userId) {
      loadCustomizations();
      loadAvailableCoins();
    }
  }, [visible, user?.userId]);

  const loadCustomizations = async () => {
    if (!user?.userId) return;
    try {
      const settings = await service.getUserSettings(user.userId);
      setCustomizations(settings.coinCustomizations);
    } catch (error) {
      console.error('Error loading customizations:', error);
    }
  };

  const loadAvailableCoins = async () => {
    // Load coins from CoinGecko or other sources
    try {
      const CoinGeckoService = (await import('../../services/CoinGeckoService')).default;
      const gecko = CoinGeckoService.getInstance();
      const coins = await gecko.getTokenList(1, 100);
      setAvailableCoins(
        coins.data.map((coin: any) => ({
          id: coin.id,
          symbol: coin.symbol.toUpperCase(),
          name: coin.name,
        }))
      );
    } catch (error) {
      console.error('Error loading available coins:', error);
    }
  };

  const handleCustomizeCoin = (coinId: string, coinSymbol: string) => {
    setSelectedCoin(coinId);
  };

  const handleSaveCustomization = async (coinId: string, coinSymbol: string, customization: Partial<CoinCustomization>) => {
    if (!user?.userId) return;
    setLoading(true);
    try {
      const result = await service.customizeCoin(user.userId, coinId, coinSymbol, customization);
      if (result.success) {
        await loadCustomizations();
        setSelectedCoin(null);
        Alert.alert('Success', 'Coin customization saved!');
      } else {
        Alert.alert('Error', result.error || 'Failed to save customization');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to save customization');
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveCustomization = async (coinId: string) => {
    if (!user?.userId) return;
    Alert.alert(
      'Remove Customization',
      'Are you sure you want to remove this customization?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            const result = await service.removeCoinCustomization(user.userId, coinId);
            if (result.success) {
              await loadCustomizations();
            }
          },
        },
      ]
    );
  };

  const filteredCoins = availableCoins.filter(
    (coin) =>
      coin.name.toLowerCase().includes(coinSearch.toLowerCase()) ||
      coin.symbol.toLowerCase().includes(coinSearch.toLowerCase())
  );

  const customizedCoinsList = Array.from(customizations.values());

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Customize Coin Market
            </Text>
            <TouchableOpacity onPress={onClose} style={styles.closeButton}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {/* Search for coins */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Add Coin to Customize
              </Text>
              <TextInput
                style={[styles.searchInput, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
                placeholder="Search coins..."
                placeholderTextColor={theme.colors.textSecondary}
                value={coinSearch}
                onChangeText={setCoinSearch}
              />
              <ScrollView style={styles.coinList} nestedScrollEnabled>
                {filteredCoins.slice(0, 20).map((coin) => (
                  <TouchableOpacity
                    key={coin.id}
                    style={[styles.coinItem, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
                    onPress={() => handleCustomizeCoin(coin.id, coin.symbol)}
                  >
                    <Text style={[styles.coinSymbol, { color: theme.colors.text }]}>
                      {coin.symbol}
                    </Text>
                    <Text style={[styles.coinName, { color: theme.colors.textSecondary }]}>
                      {coin.name}
                    </Text>
                    <Ionicons name="chevron-forward" size={20} color={theme.colors.textSecondary} />
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>

            {/* Customized coins */}
            {customizedCoinsList.length > 0 && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Customized Coins ({customizedCoinsList.length})
                </Text>
                {customizedCoinsList.map((customization) => (
                  <View
                    key={customization.coinId}
                    style={[styles.customizedCoinCard, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
                  >
                    <View style={styles.customizedCoinHeader}>
                      <View>
                        <Text style={[styles.coinSymbol, { color: theme.colors.text }]}>
                          {customization.coinSymbol}
                        </Text>
                        <Text style={[styles.visualizationType, { color: theme.colors.textSecondary }]}>
                          {customization.visualizationType.replace('_', ' ')}
                        </Text>
                      </View>
                      <View style={styles.customizedCoinActions}>
                        <TouchableOpacity
                          onPress={() => handleCustomizeCoin(customization.coinId, customization.coinSymbol)}
                          style={[styles.actionButton, { backgroundColor: theme.colors.primary }]}
                        >
                          <Ionicons name="create-outline" size={18} color="#FFF" />
                        </TouchableOpacity>
                        <TouchableOpacity
                          onPress={() => handleRemoveCustomization(customization.coinId)}
                          style={[styles.actionButton, { backgroundColor: theme.colors.error }]}
                        >
                          <Ionicons name="trash-outline" size={18} color="#FFF" />
                        </TouchableOpacity>
                      </View>
                    </View>
                    <Text style={[styles.apiFieldsText, { color: theme.colors.textSecondary }]}>
                      API Fields: {customization.apiFields.join(', ')}
                    </Text>
                  </View>
                ))}
              </View>
            )}
          </ScrollView>

          {/* Coin Customization Modal */}
          {selectedCoin && (
            <CoinCustomizationModal
              visible={!!selectedCoin}
              coinId={selectedCoin}
              coinSymbol={availableCoins.find(c => c.id === selectedCoin)?.symbol || selectedCoin}
              existingCustomization={customizations.get(selectedCoin)}
              onSave={(customization) => {
                const coin = availableCoins.find(c => c.id === selectedCoin);
                if (coin) {
                  handleSaveCustomization(selectedCoin, coin.symbol, customization);
                }
              }}
              onClose={() => setSelectedCoin(null)}
            />
          )}
        </View>
      </View>
    </Modal>
  );
};

interface CoinCustomizationModalProps {
  visible: boolean;
  coinId: string;
  coinSymbol: string;
  existingCustomization?: CoinCustomization;
  onSave: (customization: Partial<CoinCustomization>) => void;
  onClose: () => void;
}

const CoinCustomizationModal: React.FC<CoinCustomizationModalProps> = ({
  visible,
  coinId,
  coinSymbol,
  existingCustomization,
  onSave,
  onClose,
}) => {
  const { theme } = useTheme();
  const [visualizationType, setVisualizationType] = useState<VisualizationType>(
    existingCustomization?.visualizationType || 'line_chart'
  );
  const [selectedApiFields, setSelectedApiFields] = useState<Set<APIDataField>>(
    new Set(existingCustomization?.apiFields || ['price', 'volume_24h', 'market_cap'])
  );
  const [chartConfig, setChartConfig] = useState(
    existingCustomization?.chartConfig || {
      showGrid: true,
      showLabels: true,
      showLegend: true,
      animationEnabled: true,
    }
  );
  const [pieChartConfig, setPieChartConfig] = useState(
    existingCustomization?.pieChartConfig || {
      showPercentages: true,
      showLabels: true,
      startAngle: 0,
    }
  );
  const [heatmapConfig, setHeatmapConfig] = useState(
    existingCustomization?.heatmapConfig || {
      colorScale: 'linear' as const,
      minColor: '#10B981',
      maxColor: '#EF4444',
    }
  );

  const visualizationTypes: VisualizationType[] = [
    'line_chart',
    'pie_chart',
    'heatmap',
    '3d_model',
    'candlestick',
    'area_chart',
  ];

  const apiFields: APIDataField[] = [
    'price',
    'volume_24h',
    'market_cap',
    'price_change_24h',
    'price_change_7d',
    'price_change_1h',
    'high_24h',
    'low_24h',
    'circulating_supply',
    'total_supply',
  ];

  const toggleApiField = (field: APIDataField) => {
    const newSet = new Set(selectedApiFields);
    if (newSet.has(field)) {
      newSet.delete(field);
    } else {
      newSet.add(field);
    }
    setSelectedApiFields(newSet);
  };

  const handleSave = () => {
    onSave({
      visualizationType,
      apiFields: Array.from(selectedApiFields),
      chartConfig,
      pieChartConfig: visualizationType === 'pie_chart' ? pieChartConfig : undefined,
      heatmapConfig: visualizationType === 'heatmap' ? heatmapConfig : undefined,
    });
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, styles.customizationModal, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Customize {coinSymbol}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            {/* Visualization Type */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Visualization Type
              </Text>
              <View style={styles.typeGrid}>
                {visualizationTypes.map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeButton,
                      {
                        backgroundColor:
                          visualizationType === type ? theme.colors.primary : theme.colors.background,
                        borderColor: theme.colors.border,
                      },
                    ]}
                    onPress={() => setVisualizationType(type)}
                  >
                    <Text
                      style={[
                        styles.typeButtonText,
                        {
                          color: visualizationType === type ? '#FFF' : theme.colors.text,
                        },
                      ]}
                    >
                      {type.replace('_', ' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* API Fields */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                API Information to Display
              </Text>
              <View style={styles.apiFieldsGrid}>
                {apiFields.map((field) => (
                  <TouchableOpacity
                    key={field}
                    style={[
                      styles.apiFieldButton,
                      {
                        backgroundColor: selectedApiFields.has(field)
                          ? theme.colors.primary
                          : theme.colors.background,
                        borderColor: theme.colors.border,
                      },
                    ]}
                    onPress={() => toggleApiField(field)}
                  >
                    <Text
                      style={[
                        styles.apiFieldText,
                        {
                          color: selectedApiFields.has(field) ? '#FFF' : theme.colors.text,
                        },
                      ]}
                    >
                      {field.replace('_', ' ')}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            {/* Chart Config */}
            {visualizationType !== '3d_model' && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Chart Settings
                </Text>
                <View style={styles.configRow}>
                  <Text style={[styles.configLabel, { color: theme.colors.text }]}>Show Grid</Text>
                  <Switch
                    value={chartConfig.showGrid}
                    onValueChange={(value) => setChartConfig({ ...chartConfig, showGrid: value })}
                    trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                  />
                </View>
                <View style={styles.configRow}>
                  <Text style={[styles.configLabel, { color: theme.colors.text }]}>Show Labels</Text>
                  <Switch
                    value={chartConfig.showLabels}
                    onValueChange={(value) => setChartConfig({ ...chartConfig, showLabels: value })}
                    trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                  />
                </View>
                <View style={styles.configRow}>
                  <Text style={[styles.configLabel, { color: theme.colors.text }]}>Show Legend</Text>
                  <Switch
                    value={chartConfig.showLegend}
                    onValueChange={(value) => setChartConfig({ ...chartConfig, showLegend: value })}
                    trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                  />
                </View>
                <View style={styles.configRow}>
                  <Text style={[styles.configLabel, { color: theme.colors.text }]}>Animation</Text>
                  <Switch
                    value={chartConfig.animationEnabled}
                    onValueChange={(value) => setChartConfig({ ...chartConfig, animationEnabled: value })}
                    trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                  />
                </View>
              </View>
            )}

            {/* Pie Chart Config */}
            {visualizationType === 'pie_chart' && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Pie Chart Settings
                </Text>
                <View style={styles.configRow}>
                  <Text style={[styles.configLabel, { color: theme.colors.text }]}>Show Percentages</Text>
                  <Switch
                    value={pieChartConfig.showPercentages}
                    onValueChange={(value) => setPieChartConfig({ ...pieChartConfig, showPercentages: value })}
                    trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                  />
                </View>
                <View style={styles.configRow}>
                  <Text style={[styles.configLabel, { color: theme.colors.text }]}>Show Labels</Text>
                  <Switch
                    value={pieChartConfig.showLabels}
                    onValueChange={(value) => setPieChartConfig({ ...pieChartConfig, showLabels: value })}
                    trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                  />
                </View>
              </View>
            )}

            {/* Heatmap Config */}
            {visualizationType === 'heatmap' && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Heatmap Settings
                </Text>
                <View style={styles.configRow}>
                  <Text style={[styles.configLabel, { color: theme.colors.text }]}>Color Scale</Text>
                  <View style={styles.colorScaleButtons}>
                    <TouchableOpacity
                      style={[
                        styles.colorScaleButton,
                        {
                          backgroundColor:
                            heatmapConfig.colorScale === 'linear' ? theme.colors.primary : theme.colors.background,
                          borderColor: theme.colors.border,
                        },
                      ]}
                      onPress={() => setHeatmapConfig({ ...heatmapConfig, colorScale: 'linear' })}
                    >
                      <Text
                        style={{
                          color: heatmapConfig.colorScale === 'linear' ? '#FFF' : theme.colors.text,
                        }}
                      >
                        Linear
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      style={[
                        styles.colorScaleButton,
                        {
                          backgroundColor:
                            heatmapConfig.colorScale === 'logarithmic' ? theme.colors.primary : theme.colors.background,
                          borderColor: theme.colors.border,
                        },
                      ]}
                      onPress={() => setHeatmapConfig({ ...heatmapConfig, colorScale: 'logarithmic' })}
                    >
                      <Text
                        style={{
                          color: heatmapConfig.colorScale === 'logarithmic' ? '#FFF' : theme.colors.text,
                        }}
                      >
                        Logarithmic
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              </View>
            )}
          </ScrollView>

          <View style={styles.modalFooter}>
            <TouchableOpacity
              style={[styles.saveButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleSave}
            >
              <Text style={styles.saveButtonText}>Save Customization</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.cancelButton, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
              onPress={onClose}
            >
              <Text style={[styles.cancelButtonText, { color: theme.colors.text }]}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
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
    width: '90%',
    maxWidth: 600,
    maxHeight: '90%',
    borderRadius: 12,
    padding: 20,
  },
  customizationModal: {
    maxHeight: '85%',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  searchInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  coinList: {
    maxHeight: 200,
  },
  coinItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
  },
  coinSymbol: {
    fontSize: 16,
    fontWeight: '600',
    marginRight: 8,
  },
  coinName: {
    fontSize: 14,
    flex: 1,
  },
  customizedCoinCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
    borderWidth: 1,
  },
  customizedCoinHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  customizedCoinActions: {
    flexDirection: 'row',
    gap: 8,
  },
  actionButton: {
    padding: 8,
    borderRadius: 6,
  },
  visualizationType: {
    fontSize: 12,
    marginTop: 4,
    textTransform: 'capitalize',
  },
  apiFieldsText: {
    fontSize: 12,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  apiFieldsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  apiFieldButton: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  apiFieldText: {
    fontSize: 12,
    fontWeight: '500',
    textTransform: 'capitalize',
  },
  configRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  configLabel: {
    fontSize: 14,
  },
  colorScaleButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  colorScaleButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    borderWidth: 1,
  },
  modalFooter: {
    marginTop: 20,
    gap: 12,
  },
  saveButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#FFF',
    fontSize: 16,
    fontWeight: '600',
  },
  cancelButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
});

export default CoinMarketCustomizationEditor;

