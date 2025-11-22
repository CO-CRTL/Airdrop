import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import BaseWidget from './BaseWidget';
import { Widget, WidgetType, WidgetConfig } from '../../types/customPages';
import WidgetAlgoSettings from './WidgetAlgoSettings';

interface WidgetFactoryProps {
  widget: Widget;
  onPress?: () => void;
  onLongPress?: () => void;
  onRemove?: () => void;
  isEditing?: boolean;
}

// Individual widget components
const CalendarWidget: React.FC<{ config: WidgetConfig }> = ({ config }) => {
  const { theme } = useTheme();
  return (
    <View style={styles.widgetContent}>
      <Ionicons name="calendar" size={24} color={theme.colors.primary} />
      <Text style={[styles.widgetText, { color: theme.colors.text }]}>
        {config.calendar?.viewMode || 'month'} view
      </Text>
    </View>
  );
};

const AlarmWidget: React.FC<{ config: WidgetConfig }> = ({ config }) => {
  const { theme } = useTheme();
  return (
    <View style={styles.widgetContent}>
      <Ionicons name="alarm" size={24} color={theme.colors.primary} />
      <Text style={[styles.widgetText, { color: theme.colors.text }]}>
        {config.alarm?.time || 'No alarm set'}
      </Text>
    </View>
  );
};

const WeatherWidget: React.FC<{ config: WidgetConfig }> = ({ config }) => {
  const { theme } = useTheme();
  return (
    <View style={styles.widgetContent}>
      <Ionicons name="partly-sunny" size={24} color={theme.colors.primary} />
      <Text style={[styles.widgetText, { color: theme.colors.text }]}>
        Weather
      </Text>
      <Text style={[styles.widgetSubtext, { color: theme.colors.textSecondary }]}>
        {config.weather?.location || 'Current location'}
      </Text>
    </View>
  );
};

const MapWidget: React.FC<{ config: WidgetConfig }> = ({ config }) => {
  const { theme } = useTheme();
  return (
    <View style={styles.widgetContent}>
      <Ionicons name="map" size={24} color={theme.colors.primary} />
      <Text style={[styles.widgetText, { color: theme.colors.text }]}>
        Map
      </Text>
      {config.map?.markers && config.map.markers.length > 0 && (
        <Text style={[styles.widgetSubtext, { color: theme.colors.textSecondary }]}>
          {config.map.markers.length} markers
        </Text>
      )}
    </View>
  );
};

const BTCPriceWidget: React.FC<{ config: WidgetConfig }> = ({ config }) => {
  const { theme } = useTheme();
  // In real implementation, fetch from API
  const price = '$43,250.00';
  return (
    <View style={styles.widgetContent}>
      <Ionicons name="logo-bitcoin" size={24} color="#F59E0B" />
      <Text style={[styles.widgetText, { color: theme.colors.text }]}>BTC</Text>
      <Text style={[styles.widgetPrice, { color: theme.colors.text }]}>{price}</Text>
    </View>
  );
};

const WorkMessagesWidget: React.FC<{ config: WidgetConfig }> = ({ config }) => {
  const { theme } = useTheme();
  return (
    <View style={styles.widgetContent}>
      <Ionicons name="chatbubbles" size={24} color={theme.colors.primary} />
      <Text style={[styles.widgetText, { color: theme.colors.text }]}>
        Messages
      </Text>
      <Text style={[styles.widgetSubtext, { color: theme.colors.textSecondary }]}>
        No new messages
      </Text>
    </View>
  );
};

const RestaurantWidget: React.FC<{ config: WidgetConfig }> = ({ config }) => {
  const { theme } = useTheme();
  return (
    <View style={styles.widgetContent}>
      <Ionicons name="restaurant" size={24} color={theme.colors.primary} />
      <Text style={[styles.widgetText, { color: theme.colors.text }]}>
        Restaurants
      </Text>
      <Text style={[styles.widgetSubtext, { color: theme.colors.textSecondary }]}>
        Near {config.restaurant?.location || 'you'}
      </Text>
    </View>
  );
};

const TodoWidget: React.FC<{ config: WidgetConfig }> = ({ config }) => {
  const { theme } = useTheme();
  return (
    <View style={styles.widgetContent}>
      <Ionicons name="checkbox" size={24} color={theme.colors.primary} />
      <Text style={[styles.widgetText, { color: theme.colors.text }]}>Todos</Text>
    </View>
  );
};

const NotesWidget: React.FC<{ config: WidgetConfig }> = ({ config }) => {
  const { theme } = useTheme();
  return (
    <View style={styles.widgetContent}>
      <Ionicons name="document-text" size={24} color={theme.colors.primary} />
      <Text style={[styles.widgetText, { color: theme.colors.text }]}>Notes</Text>
    </View>
  );
};

const TimerWidget: React.FC<{ config: WidgetConfig }> = ({ config }) => {
  const { theme } = useTheme();
  return (
    <View style={styles.widgetContent}>
      <Ionicons name="timer" size={24} color={theme.colors.primary} />
      <Text style={[styles.widgetText, { color: theme.colors.text }]}>Timer</Text>
    </View>
  );
};

const renderWidgetContent = (widget: Widget) => {
  switch (widget.type) {
    case 'calendar':
      return <CalendarWidget config={widget.config} />;
    case 'alarm':
      return <AlarmWidget config={widget.config} />;
    case 'weather':
      return <WeatherWidget config={widget.config} />;
    case 'map':
      return <MapWidget config={widget.config} />;
    case 'btc-price':
      return <BTCPriceWidget config={widget.config} />;
    case 'work-messages':
      return <WorkMessagesWidget config={widget.config} />;
    case 'restaurant':
      return <RestaurantWidget config={widget.config} />;
    case 'todo':
      return <TodoWidget config={widget.config} />;
    case 'notes':
      return <NotesWidget config={widget.config} />;
    case 'timer':
      return <TimerWidget config={widget.config} />;
    case 'algo-settings':
      return <WidgetAlgoSettings pageId={widget.config.pageId as string} compact={true} />;
    case 'app':
      return <AppWidget config={widget.config} />;
    default:
      return (
        <View style={styles.widgetContent}>
          <Text style={styles.widgetText}>{widget.type}</Text>
        </View>
      );
  }
};

// App Widget - Apps as web components in custom widget screens
const AppWidget: React.FC<{ config: WidgetConfig }> = ({ config }) => {
  const { theme } = useTheme();
  const AppsService = require('../../services/AppsService').default;
  const appsService = AppsService.getInstance();
  
  const appId = config.app?.appId;
  const app = appId ? appsService.getAppById(appId) : null;

  if (!app) {
    return (
      <View style={styles.widgetContent}>
        <Ionicons name="apps-outline" size={24} color={theme.colors.textSecondary} />
        <Text style={[styles.widgetText, { color: theme.colors.textSecondary }]}>
          App not found
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.widgetContent}>
      <View style={[styles.appWidgetIcon, { backgroundColor: app.color }]}>
        <Ionicons name={app.icon as any} size={20} color="#FFFFFF" />
      </View>
      <Text style={[styles.widgetText, { color: theme.colors.text }]}>{app.name}</Text>
      {app.liveFrom && (
        <View style={styles.liveIndicator}>
          <Ionicons name="radio" size={10} color="#10B981" />
          <Text style={[styles.widgetSubtext, { color: '#10B981' }]}>
            Live from {app.liveFrom}
          </Text>
        </View>
      )}
      {config.app?.showStats && (
        <View style={styles.appWidgetStats}>
          {app.totalDownloads !== undefined && (
            <Text style={[styles.widgetSubtext, { color: theme.colors.textSecondary }]}>
              {app.totalDownloads.toLocaleString()} downloads
            </Text>
          )}
        </View>
      )}
    </View>
  );
};
<｜tool▁calls▁begin｜><｜tool▁call▁begin｜>
read_lints

const WidgetFactory: React.FC<WidgetFactoryProps> = ({
  widget,
  onPress,
  onLongPress,
  onRemove,
  isEditing = false,
}) => {
  return (
    <BaseWidget
      widget={widget}
      onPress={onPress}
      onLongPress={onLongPress}
      onRemove={onRemove}
      isEditing={isEditing}
    >
      {renderWidgetContent(widget)}
    </BaseWidget>
  );
};

const styles = StyleSheet.create({
  widgetContent: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  widgetText: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  widgetSubtext: {
    fontSize: 10,
    marginTop: 2,
  },
  widgetPrice: {
    fontSize: 16,
    fontWeight: '700',
    marginTop: 4,
  },
});

export default WidgetFactory;

