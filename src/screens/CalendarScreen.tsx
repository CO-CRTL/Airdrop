import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
  ScrollView,
  SafeAreaView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../context/UnifiedAuthContext';
import { useTheme } from '../context/ThemeContext';
import AppHeader from '../components/AppHeader';
import OutlookEmailService, { OutlookCalendarEvent } from '../services/OutlookEmailService';
import ZoomCalendarService, { ZoomCalendarEvent } from '../services/ZoomCalendarService';
import NotionCalendarService, { NotionCalendarEvent } from '../services/NotionCalendarService';
import AirtableCalendarService, { AirtableCalendarEvent } from '../services/AirtableCalendarService';
import SavingStateIndicator from '../components/SavingStateIndicator';
import SavingStateOverlay from '../components/SavingStateOverlay';
import EngagementStatsCard from '../components/calendar/EngagementStatsCard';

interface CalendarEvent {
  id: string;
  title: string;
  description?: string;
  start: Date;
  end: Date;
  allDay: boolean;
  location?: string;
  attendees: Array<{
    name: string;
    email: string;
    status: 'accepted' | 'declined' | 'tentative' | 'pending';
  }>;
  provider: 'google' | 'outlook' | 'calendly' | 'apple' | 'yahoo' | 'zoom' | 'notion' | 'airtable';
  color: string;
  isOnline: boolean;
  meetingUrl?: string;
  recurring?: {
    frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
    interval: number;
    endDate?: Date;
  };
}

interface CalendarProvider {
  id: string;
  name: string;
  icon: string;
  color: string;
  enabled: boolean;
  connected: boolean;
  features: string[];
  description: string;
}

interface CalendarScreenProps {}

const CalendarScreen: React.FC<CalendarScreenProps> = () => {
  const { theme } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [previewEvents, setPreviewEvents] = useState<CalendarEvent[]>([]); // For non-logged-in users
  const [providers, setProviders] = useState<CalendarProvider[]>([]);
  const [selectedDate, setSelectedDate] = useState(new Date());
  const [viewMode, setViewMode] = useState<'day' | 'week' | 'month'>('month');
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [showEventModal, setShowEventModal] = useState(false);
  const [showProviderModal, setShowProviderModal] = useState(false);
  const [showSaveOverlay, setShowSaveOverlay] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<CalendarEvent | null>(null);
  const [newEvent, setNewEvent] = useState({
    title: '',
    description: '',
    start: new Date(),
    end: new Date(Date.now() + 60 * 60 * 1000), // 1 hour later
    allDay: false,
    location: '',
    attendees: ''
  });

  const outlookService = OutlookEmailService.getInstance();
  const zoomService = ZoomCalendarService.getInstance();
  const notionService = NotionCalendarService.getInstance();
  const airtableService = AirtableCalendarService.getInstance();

  useEffect(() => {
    initializeProviders();
    loadEvents();
    loadWindows(); // Load Windows for calendar
  }, [user?.userId]);

  const initializeProviders = () => {
    const providerConfigs: CalendarProvider[] = [
      {
        id: 'google',
        name: 'Google Calendar',
        icon: 'logo-google',
        color: '#4285F4',
        enabled: true,
        connected: false,
        features: ['Sync', 'Sharing', 'Reminders', 'Recurring Events'],
        description: 'Google Calendar integration with full sync capabilities'
      },
      {
        id: 'outlook',
        name: 'Microsoft Outlook',
        icon: 'logo-microsoft',
        color: '#0078D4',
        enabled: true,
        connected: false,
        features: ['Office Integration', 'Teams Meetings', 'Sharing', 'Recurring Events'],
        description: 'Outlook calendar with Office 365 integration'
      },
      {
        id: 'calendly',
        name: 'Calendly',
        icon: 'calendar',
        color: '#0066FF',
        enabled: true,
        connected: false,
        features: ['Scheduling', 'Automated Booking', 'Time Zones', 'Integrations'],
        description: 'Automated scheduling and meeting booking'
      },
      {
        id: 'apple',
        name: 'Apple Calendar',
        icon: 'logo-apple',
        color: '#000000',
        enabled: true,
        connected: false,
        features: ['iCloud Sync', 'Siri Integration', 'Reminders', 'Family Sharing'],
        description: 'Apple Calendar with iCloud synchronization'
      },
      {
        id: 'yahoo',
        name: 'Yahoo Calendar',
        icon: 'logo-yahoo',
        color: '#6001D2',
        enabled: true,
        connected: false,
        features: ['Sync', 'Sharing', 'Reminders', 'Weather Integration'],
        description: 'Yahoo Calendar with weather and news integration'
      },
      {
        id: 'zoom',
        name: 'Zoom Calendar',
        icon: 'videocam',
        color: '#2D8CFF',
        enabled: true,
        connected: false,
        features: ['Meetings', 'Recordings', 'Scheduling', 'Webinars'],
        description: 'Zoom meetings and webinar scheduling'
      },
      {
        id: 'notion',
        name: 'Notion Calendar',
        icon: 'document-text',
        color: '#000000',
        enabled: true,
        connected: false,
        features: ['Database Views', 'Task Management', 'Team Collaboration', 'Templates'],
        description: 'Notion database as calendar with task management'
      },
      {
        id: 'airtable',
        name: 'Airtable Calendar',
        icon: 'grid',
        color: '#18BFFF',
        enabled: true,
        connected: false,
        features: ['Database Views', 'Automation', 'Collaboration', 'Integrations'],
        description: 'Airtable base as calendar with automation features'
      }
    ];

    setProviders(providerConfigs);
  };

  const loadWindows = async () => {
    if (!user?.userId) return;
    
    try {
      const CustomQueueService = require('../services/CustomQueueService').default;
      const queueService = CustomQueueService.getInstance();
      const windows = await queueService.getAllWindows();
      
      // Convert Windows to Calendar Events
      const windowEvents: CalendarEvent[] = windows.map((window) => {
        // Get queue entries for this window to show wallet addresses and amounts
        const queueEntries = queueService.getQueueEntries(window.queueId);
        const windowWallets = Array.from(window.uniqueWallets);
        const walletInfo = windowWallets.slice(0, 10).map(wallet => {
          const entry = queueEntries.find(e => 
            e.walletAddress === wallet
          );
          return {
            wallet,
            amount: 0, // Would need to get from entry if available
          };
        });
        
        // Format description with wallet addresses and amounts
        const description = `Queue: ${window.queueName || window.queueId}\n` +
          `Epoch: ${window.epochNumber} (Cardano)\n` +
          `UTC: ${window.windowStart.toISOString()}\n` +
          `Wallets: ${windowWallets.length}\n` +
          walletInfo.map(w => `${w.wallet.substring(0, 8)}...`).join(', ');
        
        // Use window times directly (they're already in UTC, will be displayed in user's timezone)
        const windowStart = new Date(window.windowStart);
        const windowEnd = new Date(window.windowEnd);
        
        return {
          id: `window_${window.queueId}_${window.windowNumber}`,
          title: `Window ${window.windowNumber} (Epoch ${window.epochNumber})`,
          description,
          start: windowStart,
          end: windowEnd,
          allDay: false,
          location: `Queue: ${window.queueName || window.queueId}`,
          attendees: [],
          provider: 'google' as const, // Windows use Google Calendar provider
          color: '#10B981',
          isOnline: false,
        };
      });
      
      setEvents(prev => {
        // Remove old window events and add new ones
        const nonWindowEvents = prev.filter(e => !e.id.startsWith('window_'));
        return [...nonWindowEvents, ...windowEvents];
      });
    } catch (error) {
      console.error('Error loading Windows:', error);
    }
  };

  const loadEvents = async () => {
    setIsLoading(true);
    try {
      const allEvents: CalendarEvent[] = [];

      // Load Outlook events if connected
      const outlookProvider = providers.find(p => p.id === 'outlook');
      if (outlookProvider?.connected) {
        try {
          const outlookEvents = await outlookService.getCalendarEvents();
          const convertedEvents = outlookEvents.map(event => ({
            id: event.id,
            title: event.subject,
            description: event.location?.displayName,
            start: event.start.dateTime,
            end: event.end.dateTime,
            allDay: event.isAllDay,
            location: event.location?.displayName,
            attendees: event.attendees.map(att => ({
              name: att.emailAddress.name,
              email: att.emailAddress.address,
              status: att.status.response as any
            })),
            provider: 'outlook' as const,
            color: '#0078D4',
            isOnline: event.isOnlineMeeting,
            meetingUrl: event.webLink,
            recurring: undefined // Would need to parse from Outlook data
          }));
          allEvents.push(...convertedEvents);
        } catch (error) {
          console.error('Error loading Outlook events:', error);
        }
      }

      // Load Google Calendar events (mock for now)
      const googleProvider = providers.find(p => p.id === 'google');
      if (googleProvider?.connected) {
        // Mock Google Calendar events
        const googleEvents: CalendarEvent[] = [
          {
            id: 'google-1',
            title: 'Team Meeting',
            description: 'Weekly team sync',
            start: new Date(Date.now() + 24 * 60 * 60 * 1000),
            end: new Date(Date.now() + 24 * 60 * 60 * 1000 + 60 * 60 * 1000),
            allDay: false,
            location: 'Conference Room A',
            attendees: [
              { name: 'John Doe', email: 'john@example.com', status: 'accepted' },
              { name: 'Jane Smith', email: 'jane@example.com', status: 'pending' }
            ],
            provider: 'google',
            color: '#4285F4',
            isOnline: false
          }
        ];
        allEvents.push(...googleEvents);
      }

      // Load Calendly events (mock for now)
      const calendlyProvider = providers.find(p => p.id === 'calendly');
      if (calendlyProvider?.connected) {
        // Mock Calendly events
        const calendlyEvents: CalendarEvent[] = [
          {
            id: 'calendly-1',
            title: 'Client Consultation',
            description: '30-minute consultation call',
            start: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000),
            end: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000 + 30 * 60 * 1000),
            allDay: false,
            attendees: [
              { name: 'Client Name', email: 'client@example.com', status: 'accepted' }
            ],
            provider: 'calendly',
            color: '#0066FF',
            isOnline: true,
            meetingUrl: 'https://calendly.com/meeting/123'
          }
        ];
        allEvents.push(...calendlyEvents);
      }

      // Load Zoom events
      const zoomProvider = providers.find(p => p.id === 'zoom');
      if (zoomProvider?.connected) {
        try {
          const zoomEvents = await zoomService.getCalendarEvents();
          const convertedEvents = zoomEvents.map(event => ({
            id: event.id,
            title: event.title,
            description: event.description,
            start: event.start,
            end: event.end,
            allDay: event.allDay,
            location: event.location,
            attendees: event.attendees,
            provider: 'zoom' as const,
            color: event.color,
            isOnline: event.isOnline,
            meetingUrl: event.meetingUrl
          }));
          allEvents.push(...convertedEvents);
        } catch (error) {
          console.error('Error loading Zoom events:', error);
        }
      }

      // Load Notion events
      const notionProvider = providers.find(p => p.id === 'notion');
      if (notionProvider?.connected) {
        try {
          const notionEvents = await notionService.getCalendarEvents();
          const convertedEvents = notionEvents.map(event => ({
            id: event.id,
            title: event.title,
            description: event.description,
            start: event.start,
            end: event.end,
            allDay: event.allDay,
            location: event.location,
            attendees: event.attendees,
            provider: 'notion' as const,
            color: event.color,
            isOnline: event.isOnline,
            meetingUrl: event.meetingUrl
          }));
          allEvents.push(...convertedEvents);
        } catch (error) {
          console.error('Error loading Notion events:', error);
        }
      }

      // Load Airtable events
      const airtableProvider = providers.find(p => p.id === 'airtable');
      if (airtableProvider?.connected) {
        try {
          const airtableEvents = await airtableService.getCalendarEvents();
          const convertedEvents = airtableEvents.map(event => ({
            id: event.id,
            title: event.title,
            description: event.description,
            start: event.start,
            end: event.end,
            allDay: event.allDay,
            location: event.location,
            attendees: event.attendees,
            provider: 'airtable' as const,
            color: event.color,
            isOnline: event.isOnline,
            meetingUrl: event.meetingUrl
          }));
          allEvents.push(...convertedEvents);
        } catch (error) {
          console.error('Error loading Airtable events:', error);
        }
      }

      setEvents(allEvents);
    } catch (error) {
      console.error('Error loading events:', error);
      Alert.alert('Error', 'Failed to load calendar events');
    } finally {
      setIsLoading(false);
    }
  };

  const onRefresh = useCallback(async () => {
    await loadEvents();
  }, [providers]);

  const handleConnectProvider = async (providerId: string) => {
    try {
      Alert.alert('Connect Provider', `Connecting to ${providers.find(p => p.id === providerId)?.name}...`);
      
      // Import OAuthService
      const OAuthService = (await import('../services/OAuthService')).default;
      const oauthService = OAuthService.getInstance();
      
      let result;
      
      // Handle different OAuth providers
      switch (providerId) {
        case 'zoom':
          result = await oauthService.signInWithZoom();
          break;
        case 'notion':
          result = await oauthService.signInWithNotion();
          break;
        case 'airtable':
          result = await oauthService.signInWithAirtable();
          break;
        default:
          // For existing providers (Google, Microsoft, etc.)
          Alert.alert('Info', `${providerId} OAuth integration coming soon`);
          return;
      }
      
      if (result.success) {
        // Set access token for the service
        switch (providerId) {
          case 'zoom':
            zoomService.setAccessToken('mock-token'); // In real implementation, store the actual token
            break;
          case 'notion':
            notionService.setAccessToken('mock-token');
            break;
          case 'airtable':
            airtableService.setAccessToken('mock-token');
            break;
        }
        
        // Update provider connection status
        setProviders(prev => prev.map(p => 
          p.id === providerId ? { ...p, connected: true } : p
        ));
        
        // Reload events after connection
        await loadEvents();
        
        Alert.alert('Success', `Successfully connected to ${providers.find(p => p.id === providerId)?.name}`);
      } else {
        Alert.alert('Error', result.error || 'Failed to connect to provider');
      }
    } catch (error) {
      console.error('Error connecting provider:', error);
      Alert.alert('Error', 'Failed to connect to calendar provider');
    }
  };

  const handleDisconnectProvider = (providerId: string) => {
    setProviders(prev => prev.map(p => 
      p.id === providerId ? { ...p, connected: false } : p
    ));
    
    // Remove events from this provider
    setEvents(prev => prev.filter(e => e.provider !== providerId));
  };

  const handleCreateEvent = async () => {
    if (!newEvent.title.trim()) {
      Alert.alert('Error', 'Please enter an event title');
      return;
    }

    try {
      // This would create the event in the appropriate calendar
      const event: CalendarEvent = {
        id: `event-${Date.now()}`,
        title: newEvent.title,
        description: newEvent.description,
        start: newEvent.start,
        end: newEvent.end,
        allDay: newEvent.allDay,
        location: newEvent.location,
        attendees: newEvent.attendees ? newEvent.attendees.split(',').map(email => ({
          name: email.trim(),
          email: email.trim(),
          status: 'pending' as const
        })) : [],
        provider: 'outlook', // Default to Outlook for now
        color: '#0078D4',
        isOnline: false
      };

      if (isAuthenticated) {
        // Save to actual calendar
        setEvents(prev => [...prev, event]);
      } else {
        // Preview mode - store in memory
        setPreviewEvents(prev => [...prev, event]);
        setShowSaveOverlay(true);
      }
      
      setShowEventModal(false);
      setNewEvent({
        title: '',
        description: '',
        start: new Date(),
        end: new Date(Date.now() + 60 * 60 * 1000),
        allDay: false,
        location: '',
        attendees: ''
      });
    } catch (error) {
      console.error('Error creating event:', error);
      Alert.alert('Error', 'Failed to create event');
    }
  };

  const handleLogin = () => {
    setShowSaveOverlay(false);
    // Trigger login modal from AppHeader
  };

  const displayEvents = isAuthenticated ? events : [...events, ...previewEvents];

  const handleDeleteEvent = async (eventId: string) => {
    try {
      setEvents(prev => prev.filter(e => e.id !== eventId));
    } catch (error) {
      console.error('Error deleting event:', error);
      Alert.alert('Error', 'Failed to delete event');
    }
  };

  const renderEvent = ({ item }: { item: CalendarEvent }) => (
    <TouchableOpacity
      style={[
        styles.eventCard,
        { backgroundColor: theme.colors.surface, borderLeftColor: item.color }
      ]}
      onPress={() => {
        setSelectedEvent(item);
        setShowEventModal(true);
      }}
    >
      <View style={styles.eventHeader}>
        <Text style={[styles.eventTitle, { color: theme.colors.text }]}>
          {item.title}
        </Text>
        <View style={styles.eventProvider}>
          <Ionicons
            name={providers.find(p => p.id === item.provider)?.icon as any}
            size={16}
            color={item.color}
          />
        </View>
      </View>
      
      <Text style={[styles.eventTime, { color: theme.colors.textSecondary }]}>
        {item.allDay ? 'All Day' : `${item.start.toLocaleTimeString()} - ${item.end.toLocaleTimeString()}`}
      </Text>
      
      {item.location && (
        <Text style={[styles.eventLocation, { color: theme.colors.textSecondary }]}>
          📍 {item.location}
        </Text>
      )}
      
      {item.attendees.length > 0 && (
        <Text style={[styles.eventAttendees, { color: theme.colors.textSecondary }]}>
          👥 {item.attendees.length} attendee{item.attendees.length !== 1 ? 's' : ''}
        </Text>
      )}
      
      <View style={styles.eventActions}>
        <TouchableOpacity
          style={styles.eventActionButton}
          onPress={() => handleDeleteEvent(item.id)}
        >
          <Ionicons name="trash" size={16} color={theme.colors.error} />
        </TouchableOpacity>
        {item.isOnline && (
          <TouchableOpacity style={styles.eventActionButton}>
            <Ionicons name="videocam" size={16} color={theme.colors.primary} />
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderProvider = ({ item }: { item: CalendarProvider }) => (
    <TouchableOpacity
      style={[
        styles.providerCard,
        { backgroundColor: theme.colors.surface },
        item.connected && { borderColor: item.color, borderWidth: 2 }
      ]}
      onPress={() => setShowProviderModal(true)}
    >
      <View style={styles.providerHeader}>
        <View style={[styles.providerIcon, { backgroundColor: item.color }]}>
          <Ionicons name={item.icon as any} size={24} color="#FFFFFF" />
        </View>
        <View style={styles.providerInfo}>
          <Text style={[styles.providerName, { color: theme.colors.text }]}>
            {item.name}
          </Text>
          <Text style={[styles.providerDescription, { color: theme.colors.textSecondary }]}>
            {item.description}
          </Text>
        </View>
        <View style={styles.providerStatus}>
          {item.connected ? (
            <Ionicons name="checkmark-circle" size={24} color="#10B981" />
          ) : (
            <Ionicons name="add-circle" size={24} color={theme.colors.primary} />
          )}
        </View>
      </View>
      
      <View style={styles.providerFeatures}>
        {item.features.slice(0, 3).map((feature, index) => (
          <View key={index} style={styles.featureTag}>
            <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
              {feature}
            </Text>
          </View>
        ))}
      </View>
      
      <View style={styles.providerActions}>
        {item.connected ? (
          <TouchableOpacity
            style={[styles.providerButton, { backgroundColor: theme.colors.error }]}
            onPress={() => handleDisconnectProvider(item.id)}
          >
            <Text style={styles.providerButtonText}>Disconnect</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            style={[styles.providerButton, { backgroundColor: item.color }]}
            onPress={() => handleConnectProvider(item.id)}
          >
            <Text style={styles.providerButtonText}>Connect</Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );

  const renderEventModal = () => (
    <Modal
      visible={showEventModal}
      animationType="slide"
      onRequestClose={() => setShowEventModal(false)}
    >
      <SafeAreaView style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
        <View style={styles.modalHeader}>
          <TouchableOpacity onPress={() => setShowEventModal(false)}>
            <Text style={[styles.cancelButton, { color: theme.colors.primary }]}>Cancel</Text>
          </TouchableOpacity>
          <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
            {selectedEvent ? 'Event Details' : 'New Event'}
          </Text>
          <TouchableOpacity onPress={selectedEvent ? () => setShowEventModal(false) : handleCreateEvent}>
            <Text style={[styles.saveButton, { color: theme.colors.primary }]}>
              {selectedEvent ? 'Close' : 'Save'}
            </Text>
          </TouchableOpacity>
        </View>
        
        <ScrollView style={styles.modalContent}>
          {selectedEvent ? (
            <View>
              <Text style={[styles.eventDetailTitle, { color: theme.colors.text }]}>
                {selectedEvent.title}
              </Text>
              <Text style={[styles.eventDetailTime, { color: theme.colors.textSecondary }]}>
                {selectedEvent.start.toLocaleString()} - {selectedEvent.end.toLocaleString()}
              </Text>
              {selectedEvent.description && (
                <Text style={[styles.eventDetailDescription, { color: theme.colors.text }]}>
                  {selectedEvent.description}
                </Text>
              )}
              {selectedEvent.location && (
                <Text style={[styles.eventDetailLocation, { color: theme.colors.textSecondary }]}>
                  📍 {selectedEvent.location}
                </Text>
              )}
              {selectedEvent.attendees.length > 0 && (
                <View style={styles.attendeesContainer}>
                  <Text style={[styles.attendeesTitle, { color: theme.colors.text }]}>
                    Attendees:
                  </Text>
                  {selectedEvent.attendees.map((attendee, index) => (
                    <Text key={index} style={[styles.attendeeText, { color: theme.colors.textSecondary }]}>
                      {attendee.name} ({attendee.status})
                    </Text>
                  ))}
                </View>
              )}
            </View>
          ) : (
            <View>
              <View style={styles.formField}>
                <Text style={[styles.fieldLabel, { color: theme.colors.text }]}>Title:</Text>
                <TextInput
                  style={[styles.formInput, { 
                    backgroundColor: theme.colors.surface,
                    color: theme.colors.text,
                    borderColor: theme.colors.border
                  }]}
                  value={newEvent.title}
                  onChangeText={(text) => setNewEvent({ ...newEvent, title: text })}
                  placeholder="Event title"
                  placeholderTextColor={theme.colors.textSecondary}
                />
              </View>
              
              <View style={styles.formField}>
                <Text style={[styles.fieldLabel, { color: theme.colors.text }]}>Description:</Text>
                <TextInput
                  style={[styles.formTextArea, { 
                    backgroundColor: theme.colors.surface,
                    color: theme.colors.text,
                    borderColor: theme.colors.border
                  }]}
                  value={newEvent.description}
                  onChangeText={(text) => setNewEvent({ ...newEvent, description: text })}
                  placeholder="Event description"
                  placeholderTextColor={theme.colors.textSecondary}
                  multiline
                  numberOfLines={3}
                />
              </View>
              
              <View style={styles.formField}>
                <Text style={[styles.fieldLabel, { color: theme.colors.text }]}>Location:</Text>
                <TextInput
                  style={[styles.formInput, { 
                    backgroundColor: theme.colors.surface,
                    color: theme.colors.text,
                    borderColor: theme.colors.border
                  }]}
                  value={newEvent.location}
                  onChangeText={(text) => setNewEvent({ ...newEvent, location: text })}
                  placeholder="Event location"
                  placeholderTextColor={theme.colors.textSecondary}
                />
              </View>
              
              <View style={styles.formField}>
                <Text style={[styles.fieldLabel, { color: theme.colors.text }]}>Attendees (comma-separated emails):</Text>
                <TextInput
                  style={[styles.formInput, { 
                    backgroundColor: theme.colors.surface,
                    color: theme.colors.text,
                    borderColor: theme.colors.border
                  }]}
                  value={newEvent.attendees}
                  onChangeText={(text) => setNewEvent({ ...newEvent, attendees: text })}
                  placeholder="email1@example.com, email2@example.com"
                  placeholderTextColor={theme.colors.textSecondary}
                />
              </View>
            </View>
          )}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <AppHeader title="Calendar" />
      
      {!isAuthenticated && (
        <SavingStateIndicator 
          onLogin={handleLogin}
          message="Log in to save your calendar events"
          showFullBanner={true}
        />
      )}
      
      {/* View Mode Selector */}
      <View style={[styles.viewModeContainer, { backgroundColor: theme.colors.surface }]}>
        {(['day', 'week', 'month'] as const).map((mode) => (
          <TouchableOpacity
            key={mode}
            style={[
              styles.viewModeButton,
              { backgroundColor: theme.colors.surface },
              viewMode === mode && { backgroundColor: theme.colors.primary }
            ]}
            onPress={() => setViewMode(mode)}
          >
            <Text
              style={[
                styles.viewModeText,
                { color: viewMode === mode ? theme.colors.surface : theme.colors.text }
              ]}
            >
              {mode.charAt(0).toUpperCase() + mode.slice(1)}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Engagement Stats Section */}
      <View style={styles.sectionContainer}>
        <EngagementStatsCard 
          onMintPress={() => {
            Alert.alert('Mint Engagement', 'Mint your engagement stats on-chain');
          }}
        />
      </View>

      {/* Calendar Providers */}
      <View style={styles.sectionContainer}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
          Calendar Providers
        </Text>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.providersList}
        >
          {providers.map((item) => (
            <View key={item.id} style={styles.providerCardContainer}>
              {renderProvider({ item })}
            </View>
          ))}
        </ScrollView>
      </View>

      {/* Events List */}
      <View style={styles.sectionContainer}>
        <View style={styles.eventsHeader}>
          <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
            Events
          </Text>
          <TouchableOpacity
            style={[styles.addEventButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => setShowEventModal(true)}
          >
            <Ionicons name="add" size={20} color={theme.colors.surface} />
          </TouchableOpacity>
        </View>
        
        {isLoading ? (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color={theme.colors.primary} />
          </View>
        ) : displayEvents.length > 0 ? (
          <ScrollView
            contentContainerStyle={styles.eventsList}
          >
            {displayEvents.map((item) => (
              <View key={item.id}>
                {renderEvent({ item })}
              </View>
            ))}
          </ScrollView>
        ) : (
          <View style={styles.emptyContainer}>
            <Ionicons name="calendar" size={64} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyTitle, { color: theme.colors.text }]}>
              No events found
            </Text>
            <Text style={[styles.emptySubtitle, { color: theme.colors.textSecondary }]}>
              Connect a calendar provider to see your events
            </Text>
          </View>
        )}
      </View>

      {/* Modals */}
      {renderEventModal()}
      
      <SavingStateOverlay
        visible={showSaveOverlay}
        onLogin={handleLogin}
        message="Log in to save your calendar events"
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  viewModeContainer: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    paddingVertical: 12,
    gap: 8,
  },
  viewModeButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  viewModeText: {
    fontSize: 14,
    fontWeight: '600',
  },
  sectionContainer: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
    paddingHorizontal: 16,
  },
  providersList: {
    paddingHorizontal: 16,
  },
  providerCardContainer: {
    marginRight: 12,
  },
  providerCard: {
    width: 280,
    padding: 16,
    marginRight: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  providerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  providerIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  providerDescription: {
    fontSize: 14,
    lineHeight: 20,
  },
  providerStatus: {
    marginLeft: 8,
  },
  providerFeatures: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 12,
    gap: 6,
  },
  featureTag: {
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  featureText: {
    fontSize: 12,
    fontWeight: '500',
  },
  providerActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
  },
  providerButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
  },
  providerButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  eventsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  addEventButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  eventsList: {
    paddingHorizontal: 16,
  },
  eventCard: {
    padding: 16,
    marginBottom: 12,
    borderRadius: 12,
    borderLeftWidth: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  eventHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  eventTitle: {
    fontSize: 16,
    fontWeight: '600',
    flex: 1,
    marginRight: 8,
  },
  eventProvider: {
    marginLeft: 8,
  },
  eventTime: {
    fontSize: 14,
    marginBottom: 4,
  },
  eventLocation: {
    fontSize: 14,
    marginBottom: 4,
  },
  eventAttendees: {
    fontSize: 14,
    marginBottom: 8,
  },
  eventActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 8,
  },
  eventActionButton: {
    padding: 8,
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    paddingVertical: 40,
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
  },
  cancelButton: {
    fontSize: 16,
  },
  saveButton: {
    fontSize: 16,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: 16,
  },
  eventDetailTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  eventDetailTime: {
    fontSize: 16,
    marginBottom: 12,
  },
  eventDetailDescription: {
    fontSize: 16,
    lineHeight: 24,
    marginBottom: 12,
  },
  eventDetailLocation: {
    fontSize: 14,
    marginBottom: 12,
  },
  attendeesContainer: {
    marginTop: 12,
  },
  attendeesTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  attendeeText: {
    fontSize: 14,
    marginBottom: 4,
  },
  formField: {
    marginBottom: 16,
  },
  fieldLabel: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 8,
  },
  formInput: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
  },
  formTextArea: {
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 12,
    fontSize: 16,
    height: 80,
    textAlignVertical: 'top',
  },
});

export default CalendarScreen;
