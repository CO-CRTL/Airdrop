import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { TripWidget as TripWidgetType } from '../../types/travel';

interface TripWidgetProps {
  widget: TripWidgetType;
  trip?: any;
  onConfigure?: (widgetId: string) => void;
  onRemove?: (widgetId: string) => void;
}

const TripWidget: React.FC<TripWidgetProps> = ({ widget, trip, onConfigure, onRemove }) => {
  const { theme } = useTheme();

  const renderWidgetContent = () => {
    switch (widget.widgetType) {
      case 'countdown':
        if (!trip) return null;
        const daysUntil = Math.ceil((trip.startDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24));
        return (
          <View style={styles.widgetContent}>
            <Text style={[styles.countdownNumber, { color: theme.primary }]}>
              {daysUntil > 0 ? daysUntil : 0}
            </Text>
            <Text style={[styles.countdownLabel, { color: theme.textSecondary }]}>
              {daysUntil > 0 ? 'days until trip' : 'trip started'}
            </Text>
          </View>
        );

      case 'weather':
        return (
          <View style={styles.widgetContent}>
            <Ionicons name="partly-sunny" size={32} color={theme.primary} />
            <Text style={[styles.widgetText, { color: theme.textSecondary }]}>
              Weather forecast
            </Text>
          </View>
        );

      case 'calendar':
        return (
          <View style={styles.widgetContent}>
            <Ionicons name="calendar" size={32} color={theme.primary} />
            <Text style={[styles.widgetText, { color: theme.textSecondary }]}>
              Trip calendar
            </Text>
          </View>
        );

      case 'map':
        return (
          <View style={styles.widgetContent}>
            <Ionicons name="map" size={32} color={theme.primary} />
            <Text style={[styles.widgetText, { color: theme.textSecondary }]}>
              Trip map
            </Text>
          </View>
        );

      case 'itinerary':
        return (
          <View style={styles.widgetContent}>
            <Ionicons name="list" size={32} color={theme.primary} />
            <Text style={[styles.widgetText, { color: theme.textSecondary }]}>
              {trip?.flights?.length || 0} flights • {trip?.hotels?.length || 0} hotels
            </Text>
          </View>
        );

      case 'expenses':
        const total = trip?.totalCost?.amount || 0;
        const currency = trip?.totalCost?.currency || 'USD';
        return (
          <View style={styles.widgetContent}>
            <Ionicons name="wallet" size={32} color={theme.primary} />
            <Text style={[styles.widgetText, { color: theme.text }]}>
              {currency} {total.toFixed(2)}
            </Text>
          </View>
        );

      case 'checklist':
        return (
          <View style={styles.widgetContent}>
            <Ionicons name="checkmark-circle" size={32} color={theme.primary} />
            <Text style={[styles.widgetText, { color: theme.textSecondary }]}>
              Trip checklist
            </Text>
          </View>
        );

      default:
        return null;
    }
  };

  return (
    <View style={[styles.widgetContainer, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <View style={styles.widgetHeader}>
        <Text style={[styles.widgetTitle, { color: theme.text }]}>
          {widget.widgetType.charAt(0).toUpperCase() + widget.widgetType.slice(1)}
        </Text>
        <View style={styles.widgetActions}>
          {onConfigure && (
            <TouchableOpacity onPress={() => onConfigure(widget.id)}>
              <Ionicons name="settings-outline" size={16} color={theme.textSecondary} />
            </TouchableOpacity>
          )}
          {onRemove && (
            <TouchableOpacity onPress={() => onRemove(widget.id)}>
              <Ionicons name="close-circle-outline" size={16} color={theme.textSecondary} />
            </TouchableOpacity>
          )}
        </View>
      </View>
      {renderWidgetContent()}
    </View>
  );
};

const styles = StyleSheet.create({
  widgetContainer: {
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    marginBottom: 12,
  },
  widgetHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  widgetTitle: {
    fontSize: 14,
    fontWeight: '600',
  },
  widgetActions: {
    flexDirection: 'row',
    gap: 8,
  },
  widgetContent: {
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 60,
  },
  countdownNumber: {
    fontSize: 48,
    fontWeight: 'bold',
  },
  countdownLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  widgetText: {
    fontSize: 14,
    marginTop: 8,
    textAlign: 'center',
  },
});

export default TripWidget;


