/**
 * Queue Events Icon
 * 
 * Displays icon next to queue showing personal calendar events (birthdays, etc.)
 * On hover, shows all events (global + personal)
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import PersonalCalendarService, { PersonalCalendarEvent } from '../../services/PersonalCalendarService';
import CustomQueueService from '../../services/CustomQueueService';

interface QueueEventsIconProps {
  queueId: string;
  regionCode?: string;
}

const QueueEventsIcon: React.FC<QueueEventsIconProps> = ({
  queueId,
  regionCode,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showTooltip, setShowTooltip] = useState(false);
  const [personalEvents, setPersonalEvents] = useState<PersonalCalendarEvent[]>([]);
  const [globalEvents, setGlobalEvents] = useState<PersonalCalendarEvent[]>([]);
  const [showPersonal, setShowPersonal] = useState(true);
  const [showGlobal, setShowGlobal] = useState(false);

  const personalCalendarService = PersonalCalendarService.getInstance();
  const customQueueService = CustomQueueService.getInstance();

  useEffect(() => {
    if (user?.userId) {
      loadEvents();
      loadPreferences();
    }
  }, [user?.userId]);

  const loadEvents = async () => {
    if (!user?.userId) return;

    try {
      // Load personal events for today
      const todayEvents = await personalCalendarService.getTodayEvents(user.userId);
      setPersonalEvents(todayEvents);

      // Load upcoming events (next 7 days) for tooltip
      const upcomingEvents = await personalCalendarService.getUpcomingEvents(user.userId, 7);
      
      // Get global events (this would need to fetch from other users - simplified for now)
      // In a real implementation, you'd fetch global events from a shared service
      setGlobalEvents([]);
    } catch (error) {
      console.error('Error loading events:', error);
    }
  };

  const loadPreferences = async () => {
    if (!user?.userId) return;

    try {
      const prefs = await personalCalendarService.getDisplayPreference(user.userId);
      setShowPersonal(prefs.showPersonalEvents);
      setShowGlobal(prefs.showGlobalEvents);
    } catch (error) {
      console.error('Error loading preferences:', error);
    }
  };

  const toggleGlobalDisplay = async () => {
    if (!user?.userId) return;

    const newValue = !showGlobal;
    await personalCalendarService.setDisplayPreference(user.userId, {
      showGlobalEvents: newValue,
    });
    setShowGlobal(newValue);
  };

  // Get active special day from CustomQueueService (global events)
  const activeSpecialDay = customQueueService.getActiveSpecialDay(queueId, regionCode);

  // Determine if icon should be visible
  const hasPersonalEvents = showPersonal && personalEvents.length > 0;
  const hasGlobalEvents = showGlobal && activeSpecialDay !== null;
  const shouldShowIcon = hasPersonalEvents || hasGlobalEvents;

  // Get all events for tooltip (personal + global)
  const allEventsForTooltip = [
    ...personalEvents,
    // Add global special day as an event
    ...(activeSpecialDay ? [{
      id: `global_${activeSpecialDay.id}`,
      title: activeSpecialDay.name,
      description: activeSpecialDay.description,
      start: new Date(activeSpecialDay.startDate),
      end: new Date(activeSpecialDay.endDate),
      allDay: true,
      eventType: 'custom' as const,
      isRecurring: false,
      showGlobally: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    }] : []),
    ...globalEvents,
  ].sort((a, b) => a.start.getTime() - b.start.getTime());

  if (!shouldShowIcon && !showTooltip) {
    return null;
  }

  const styles = createStyles(theme);

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.iconContainer,
          { backgroundColor: hasPersonalEvents ? theme.colors.primary : theme.colors.surface }
        ]}
        onPress={toggleGlobalDisplay}
        onMouseEnter={() => setShowTooltip(true)}
        onMouseLeave={() => setShowTooltip(false)}
      >
        <Ionicons
          name="calendar"
          size={16}
          color={hasPersonalEvents ? "#FFFFFF" : theme.colors.text}
        />
        {hasPersonalEvents && (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{personalEvents.length}</Text>
          </View>
        )}
      </TouchableOpacity>

      {/* Tooltip showing all events */}
      {showTooltip && allEventsForTooltip.length > 0 && (
        <View style={styles.tooltip}>
          <View style={styles.tooltipHeader}>
            <Text style={[styles.tooltipTitle, { color: theme.colors.text }]}>
              Upcoming Events
            </Text>
            <TouchableOpacity
              onPress={toggleGlobalDisplay}
              style={styles.toggleButton}
            >
              <Ionicons
                name={showGlobal ? "eye" : "eye-off"}
                size={14}
                color={theme.colors.primary}
              />
              <Text style={[styles.toggleText, { color: theme.colors.primary }]}>
                {showGlobal ? 'Hide' : 'Show'} Global
              </Text>
            </TouchableOpacity>
          </View>
          
          <View style={styles.eventsList}>
            {allEventsForTooltip.slice(0, 10).map((event) => (
              <View key={event.id} style={styles.eventItem}>
                <View style={styles.eventIcon}>
                  {event.eventType === 'birthday' ? (
                    <Ionicons name="gift" size={14} color="#FF6B9D" />
                  ) : (
                    <Ionicons name="calendar-outline" size={14} color={theme.colors.primary} />
                  )}
                </View>
                <View style={styles.eventDetails}>
                  <Text style={[styles.eventTitle, { color: theme.colors.text }]}>
                    {event.title}
                  </Text>
                  <Text style={[styles.eventDate, { color: theme.colors.textSecondary }]}>
                    {formatEventDate(event.start)}
                  </Text>
                </View>
                {event.showGlobally && (
                  <Ionicons name="globe" size={12} color={theme.colors.textSecondary} />
                )}
              </View>
            ))}
          </View>

          {allEventsForTooltip.length === 0 && (
            <Text style={[styles.emptyText, { color: theme.colors.textSecondary }]}>
              No upcoming events
            </Text>
          )}
        </View>
      )}
    </View>
  );
};

const formatEventDate = (date: Date): string => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const eventDate = new Date(date);
  eventDate.setHours(0, 0, 0, 0);

  const diffTime = eventDate.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays === 0) {
    return 'Today';
  } else if (diffDays === 1) {
    return 'Tomorrow';
  } else if (diffDays === -1) {
    return 'Yesterday';
  } else if (diffDays > 0 && diffDays <= 7) {
    return `In ${diffDays} days`;
  } else {
    return eventDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }
};

const createStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      position: 'relative',
      marginLeft: 8,
    },
    iconContainer: {
      width: 32,
      height: 32,
      borderRadius: 16,
      justifyContent: 'center',
      alignItems: 'center',
      position: 'relative',
    },
    badge: {
      position: 'absolute',
      top: -4,
      right: -4,
      backgroundColor: '#EF4444',
      borderRadius: 8,
      minWidth: 16,
      height: 16,
      justifyContent: 'center',
      alignItems: 'center',
      paddingHorizontal: 4,
      borderWidth: 2,
      borderColor: theme.colors.background,
    },
    badgeText: {
      color: '#FFFFFF',
      fontSize: 10,
      fontWeight: 'bold',
    },
    tooltip: {
      position: 'absolute',
      top: 40,
      left: 0,
      width: 280,
      backgroundColor: theme.colors.surface,
      borderRadius: 12,
      padding: 12,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
      zIndex: 1000,
    },
    tooltipHeader: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      marginBottom: 8,
      paddingBottom: 8,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    tooltipTitle: {
      fontSize: 14,
      fontWeight: 'bold',
    },
    toggleButton: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 4,
    },
    toggleText: {
      fontSize: 11,
      fontWeight: '600',
    },
    eventsList: {
      maxHeight: 300,
    },
    eventItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 6,
      gap: 8,
    },
    eventIcon: {
      width: 20,
      alignItems: 'center',
    },
    eventDetails: {
      flex: 1,
    },
    eventTitle: {
      fontSize: 13,
      fontWeight: '600',
    },
    eventDate: {
      fontSize: 11,
      marginTop: 2,
    },
    emptyText: {
      fontSize: 12,
      textAlign: 'center',
      padding: 8,
    },
  });

export default QueueEventsIcon;

