import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Modal,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { WidgetType, WidgetStyle, WidgetConfig } from '../../types/customPages';
import WidgetAlgoSettings from './WidgetAlgoSettings';

interface WidgetSidebarProps {
  visible: boolean;
  selectedWidget?: { id: string; type: WidgetType } | null;
  onClose: () => void;
  onSelectWidget: (type: WidgetType) => void;
  onUpdateWidgetStyle?: (style: Partial<WidgetStyle>) => void;
  onUpdateWidgetConfig?: (config: Partial<WidgetConfig>) => void;
}

const WIDGET_CATEGORIES = [
  {
    name: 'Time & Calendar',
    widgets: [
      { type: 'calendar' as WidgetType, icon: 'calendar', label: 'Calendar' },
      { type: 'alarm' as WidgetType, icon: 'alarm', label: 'Alarm' },
      { type: 'timer' as WidgetType, icon: 'timer', label: 'Timer' },
    ],
  },
  {
    name: 'Finance',
    widgets: [
      { type: 'btc-price' as WidgetType, icon: 'logo-bitcoin', label: 'BTC Price' },
      { type: 'wallet' as WidgetType, icon: 'wallet', label: 'Wallet' },
    ],
  },
  {
    name: 'Location & Travel',
    widgets: [
      { type: 'map' as WidgetType, icon: 'map', label: 'Map' },
      { type: 'restaurant' as WidgetType, icon: 'restaurant', label: 'Restaurants' },
      { type: 'travel' as WidgetType, icon: 'airplane', label: 'Travel' },
    ],
  },
  {
    name: 'Communication',
    widgets: [
      { type: 'work-messages' as WidgetType, icon: 'chatbubbles', label: 'Messages' },
      { type: 'social' as WidgetType, icon: 'people', label: 'Social' },
    ],
  },
  {
    name: 'Information',
    widgets: [
      { type: 'weather' as WidgetType, icon: 'partly-sunny', label: 'Weather' },
      { type: 'news' as WidgetType, icon: 'newspaper', label: 'News' },
      { type: 'analytics' as WidgetType, icon: 'analytics', label: 'Analytics' },
    ],
  },
  {
    name: 'Productivity',
    widgets: [
      { type: 'todo' as WidgetType, icon: 'checkbox', label: 'Todos' },
      { type: 'notes' as WidgetType, icon: 'document-text', label: 'Notes' },
    ],
  },
  {
    name: 'Health & Wellness',
    widgets: [
      { type: 'health' as WidgetType, icon: 'heart', label: 'Health' },
    ],
  },
  {
    name: 'Entertainment',
    widgets: [
      { type: 'music' as WidgetType, icon: 'musical-notes', label: 'Music' },
      { type: 'gaming' as WidgetType, icon: 'game-controller', label: 'Gaming' },
      { type: 'feed' as WidgetType, icon: 'grid', label: 'Feed' },
    ],
  },
  {
    name: 'Settings',
    widgets: [
      { type: 'algo-settings' as WidgetType, icon: 'options', label: 'ALGO Settings' },
    ],
  },
];

const WidgetSidebar: React.FC<WidgetSidebarProps> = ({
  visible,
  selectedWidget,
  onClose,
  onSelectWidget,
  onUpdateWidgetStyle,
  onUpdateWidgetConfig,
}) => {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState<'widgets' | 'style' | 'config'>('widgets');
  const [styleConfig, setStyleConfig] = useState<Partial<WidgetStyle>>({
    backgroundColor: selectedWidget ? '#FFFFFF' : undefined,
    textColor: selectedWidget ? '#000000' : undefined,
    borderColor: selectedWidget ? theme.colors.border : undefined,
  });
  const [widgetConfig, setWidgetConfig] = useState<Partial<WidgetConfig>>({});

  const handleStyleChange = (key: keyof WidgetStyle, value: any) => {
    const newStyle = { ...styleConfig, [key]: value };
    setStyleConfig(newStyle);
    onUpdateWidgetStyle?.(newStyle);
  };

  const handleConfigChange = (key: string, value: any) => {
    const newConfig = { ...widgetConfig, [key]: value };
    setWidgetConfig(newConfig);
    onUpdateWidgetConfig?.(newConfig);
  };

  const renderWidgetsTab = () => (
    <ScrollView style={styles.tabContent}>
      {WIDGET_CATEGORIES.map((category) => (
        <View key={category.name} style={styles.category}>
          <Text style={[styles.categoryTitle, { color: theme.colors.text }]}>
            {category.name}
          </Text>
          <View style={styles.widgetGrid}>
            {category.widgets.map((widget) => (
              <TouchableOpacity
                key={widget.type}
                style={[
                  styles.widgetOption,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                  },
                ]}
                onPress={() => onSelectWidget(widget.type)}
              >
                <Ionicons
                  name={widget.icon as any}
                  size={24}
                  color={theme.colors.primary}
                />
                <Text style={[styles.widgetLabel, { color: theme.colors.text }]}>
                  {widget.label}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      ))}
    </ScrollView>
  );

  const renderStyleTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Colors</Text>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
            Background Color
          </Text>
          <TextInput
            style={[
              styles.colorInput,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              },
            ]}
            value={styleConfig.backgroundColor}
            onChangeText={(value) => handleStyleChange('backgroundColor', value)}
            placeholder="#FFFFFF"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
            Text Color
          </Text>
          <TextInput
            style={[
              styles.colorInput,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              },
            ]}
            value={styleConfig.textColor}
            onChangeText={(value) => handleStyleChange('textColor', value)}
            placeholder="#000000"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
            Border Color
          </Text>
          <TextInput
            style={[
              styles.colorInput,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              },
            ]}
            value={styleConfig.borderColor}
            onChangeText={(value) => handleStyleChange('borderColor', value)}
            placeholder="#E5E7EB"
          />
        </View>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Appearance</Text>
        
        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
            Border Radius
          </Text>
          <TextInput
            style={[
              styles.numberInput,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              },
            ]}
            value={styleConfig.borderRadius?.toString()}
            onChangeText={(value) =>
              handleStyleChange('borderRadius', parseInt(value) || 0)
            }
            keyboardType="numeric"
            placeholder="12"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
            Opacity
          </Text>
          <TextInput
            style={[
              styles.numberInput,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              },
            ]}
            value={styleConfig.opacity?.toString()}
            onChangeText={(value) =>
              handleStyleChange('opacity', parseFloat(value) || 1)
            }
            keyboardType="numeric"
            placeholder="1.0"
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
            Font Size
          </Text>
          <TextInput
            style={[
              styles.numberInput,
              {
                backgroundColor: theme.colors.surface,
                borderColor: theme.colors.border,
                color: theme.colors.text,
              },
            ]}
            value={styleConfig.fontSize?.toString()}
            onChangeText={(value) =>
              handleStyleChange('fontSize', parseInt(value) || 14)
            }
            keyboardType="numeric"
            placeholder="14"
          />
        </View>
      </View>
    </ScrollView>
  );

  const renderConfigTab = () => {
    if (!selectedWidget) {
      return (
        <View style={styles.emptyState}>
          <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
            Select a widget to configure
          </Text>
        </View>
      );
    }

    return (
      <ScrollView style={styles.tabContent}>
        {selectedWidget.type === 'calendar' && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Calendar Settings
            </Text>
            {/* Calendar-specific config */}
          </View>
        )}
        {selectedWidget.type === 'weather' && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Weather Settings
            </Text>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.colors.textSecondary }]}>
                Location
              </Text>
              <TextInput
                style={[
                  styles.textInput,
                  {
                    backgroundColor: theme.colors.surface,
                    borderColor: theme.colors.border,
                    color: theme.colors.text,
                  },
                ]}
                value={widgetConfig.weather?.location}
                onChangeText={(value) =>
                  handleConfigChange('weather', {
                    ...widgetConfig.weather,
                    location: value,
                  })
                }
                placeholder="Current location"
              />
            </View>
          </View>
        )}
        {/* Add more widget-specific configs */}
      </ScrollView>
    );
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        {/* Header */}
        <View
          style={[
            styles.header,
            { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
          ]}
        >
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Widget Library
          </Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
        </View>

        {/* Tabs */}
        <View
          style={[
            styles.tabs,
            { backgroundColor: theme.colors.surface, borderBottomColor: theme.colors.border },
          ]}
        >
          <TouchableOpacity
            style={[
              styles.tab,
              activeTab === 'widgets' && {
                borderBottomColor: theme.colors.primary,
                borderBottomWidth: 2,
              },
            ]}
            onPress={() => setActiveTab('widgets')}
          >
            <Text
              style={[
                styles.tabText,
                {
                  color:
                    activeTab === 'widgets'
                      ? theme.colors.primary
                      : theme.colors.textSecondary,
                },
              ]}
            >
              Widgets
            </Text>
          </TouchableOpacity>
          {selectedWidget && (
            <>
              <TouchableOpacity
                style={[
                  styles.tab,
                  activeTab === 'style' && {
                    borderBottomColor: theme.colors.primary,
                    borderBottomWidth: 2,
                  },
                ]}
                onPress={() => setActiveTab('style')}
              >
                <Text
                  style={[
                    styles.tabText,
                    {
                      color:
                        activeTab === 'style'
                          ? theme.colors.primary
                          : theme.colors.textSecondary,
                    },
                  ]}
                >
                  Style
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.tab,
                  activeTab === 'config' && {
                    borderBottomColor: theme.colors.primary,
                    borderBottomWidth: 2,
                  },
                ]}
                onPress={() => setActiveTab('config')}
              >
                <Text
                  style={[
                    styles.tabText,
                    {
                      color:
                        activeTab === 'config'
                          ? theme.colors.primary
                          : theme.colors.textSecondary,
                    },
                  ]}
                >
                  Config
                </Text>
              </TouchableOpacity>
            </>
          )}
        </View>

        {/* Tab Content */}
        {activeTab === 'widgets' && renderWidgetsTab()}
        {activeTab === 'style' && renderStyleTab()}
        {activeTab === 'config' && renderConfigTab()}
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '700',
  },
  closeButton: {
    padding: 4,
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  tabContent: {
    flex: 1,
    padding: 16,
  },
  category: {
    marginBottom: 24,
  },
  categoryTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  widgetGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  widgetOption: {
    width: '30%',
    aspectRatio: 1,
    borderRadius: 12,
    borderWidth: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  widgetLabel: {
    fontSize: 12,
    marginTop: 8,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    marginBottom: 8,
  },
  textInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
  },
  colorInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
  },
  numberInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 14,
  },
});

export default WidgetSidebar;

