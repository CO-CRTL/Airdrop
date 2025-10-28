import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';

interface MainNavigationProps {
  currentScreen: string;
  onNavigate: (screen: string) => void;
}

const MainNavigation: React.FC<MainNavigationProps> = ({ currentScreen, onNavigate }) => {
  const [showClaude, setShowClaude] = useState(false);
  const [claudeQuery, setClaudeQuery] = useState('');
  const [showWeather, setShowWeather] = useState(false);
  const [showEmail, setShowEmail] = useState(false);

  const navigationScreens = [
    { id: 'landing', name: 'Landing', icon: 'home', color: '#3B82F6', isMovable: false, isDeletable: false },
    { id: 'message', name: 'Message', icon: 'chatbubbles', color: '#10B981', isMovable: true, isDeletable: false },
    { id: 'playrate', name: 'Playrate', icon: 'play-circle', color: '#F59E0B', isMovable: true, isDeletable: false },
    { id: 'feed', name: 'Feed', icon: 'newspaper', color: '#8B5CF6', isMovable: true, isDeletable: false },
    { id: 'ocommerce', name: 'O-Commerce', icon: 'storefront', color: '#EF4444', isMovable: true, isDeletable: false },
    { id: 'dispenser', name: 'Dispenser', icon: 'gift', color: '#06B6D4', isMovable: true, isDeletable: false },
    { id: 'wallet', name: 'Wallet', icon: 'wallet', color: '#84CC16', isMovable: true, isDeletable: false },
    { id: 'leaderboard', name: 'Leaderboard', icon: 'trophy', color: '#F59E0B', isMovable: true, isDeletable: false },
    { id: 'watch', name: 'Watch', icon: 'play', color: '#F97316', isMovable: true, isDeletable: false },
    { id: 'write', name: 'Write', icon: 'create', color: '#EC4899', isMovable: true, isDeletable: false },
    { id: 'listen', name: 'Listen', icon: 'headset', color: '#6366F1', isMovable: true, isDeletable: false },
    { id: 'learn', name: 'Learn', icon: 'school', color: '#14B8A6', isMovable: true, isDeletable: false },
    { id: 'live', name: 'Live', icon: 'radio', color: '#DC2626', isMovable: true, isDeletable: false },
    { id: 'driven', name: 'Driven', icon: 'car', color: '#7C3AED', isMovable: true, isDeletable: false },
    { id: 'community', name: 'Community', icon: 'people', color: '#059669', isMovable: true, isDeletable: false },
    { id: 'maps', name: 'Maps', icon: 'map', color: '#0891B2', isMovable: true, isDeletable: false },
    { id: 'health', name: 'Health', icon: 'heart', color: '#E11D48', isMovable: true, isDeletable: false },
    { id: 'oauth', name: 'OAuth+', icon: 'key', color: '#9333EA', isMovable: true, isDeletable: false },
    { id: 'omail', name: 'O-Mail', icon: 'mail', color: '#0EA5E9', isMovable: true, isDeletable: false },
    { id: 'weather', name: 'Weather', icon: 'partly-sunny', color: '#F59E0B', isMovable: true, isDeletable: false },
    { id: 'news', name: 'News', icon: 'newspaper', color: '#EF4444', isMovable: true, isDeletable: true }
  ];

  const handleClaudeQuery = () => {
    if (claudeQuery.trim()) {
      // Process Claude query
      console.log('Claude Query:', claudeQuery);
      setShowClaude(false);
      setClaudeQuery('');
      Alert.alert('Claude AI', 'Query processed! (This would integrate with Claude API)');
    }
  };

  const handleWeather = () => {
    setShowWeather(true);
    // This would show weather modal
  };

  const handleEmail = () => {
    setShowEmail(true);
    // This would show email modal
  };

  return (
    <View style={styles.container}>
      {/* Header with Claude Access */}
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Universal Platform</Text>
        <TouchableOpacity
          style={styles.claudeButton}
          onPress={() => setShowClaude(true)}
        >
          <Ionicons name="help-circle" size={24} color="#FFFFFF" />
        </TouchableOpacity>
      </View>

      {/* Navigation Grid */}
      <ScrollView style={styles.navigationGrid} showsVerticalScrollIndicator={false}>
        <View style={styles.gridContainer}>
          {navigationScreens.map((screen) => (
            <TouchableOpacity
              key={screen.id}
              style={[
                styles.navItem,
                currentScreen === screen.id && styles.navItemActive,
                { borderColor: screen.color }
              ]}
              onPress={() => onNavigate(screen.id)}
            >
              <View style={[styles.navIcon, { backgroundColor: screen.color }]}>
                <Ionicons name={screen.icon as any} size={24} color="#FFFFFF" />
              </View>
              <Text style={[
                styles.navLabel,
                currentScreen === screen.id && styles.navLabelActive
              ]}>
                {screen.name}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      </ScrollView>

      {/* Quick Access Bar */}
      <View style={styles.quickAccess}>
        <TouchableOpacity style={styles.quickButton} onPress={handleWeather}>
          <Ionicons name="partly-sunny" size={20} color="#F59E0B" />
          <Text style={styles.quickLabel}>Weather</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickButton} onPress={handleEmail}>
          <Ionicons name="mail" size={20} color="#0EA5E9" />
          <Text style={styles.quickLabel}>O-Mail</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.quickButton} onPress={() => setShowClaude(true)}>
          <Ionicons name="help-circle" size={20} color="#8B5CF6" />
          <Text style={styles.quickLabel}>Claude</Text>
        </TouchableOpacity>
      </View>

      {/* Claude AI Modal */}
      <Modal visible={showClaude} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.claudeModal}>
            <View style={styles.claudeHeader}>
              <Text style={styles.claudeTitle}>Claude AI Assistant</Text>
              <TouchableOpacity onPress={() => setShowClaude(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.claudeContent}>
              <Text style={styles.claudeDescription}>
                Ask Claude anything! Claude is your AI assistant available across all platforms.
              </Text>
              
              <TextInput
                style={styles.claudeInput}
                placeholder="Ask Claude anything..."
                value={claudeQuery}
                onChangeText={setClaudeQuery}
                multiline
                maxLength={500}
              />
              
              <View style={styles.claudeFeatures}>
                <Text style={styles.featuresTitle}>Claude Features:</Text>
                <Text style={styles.featureItem}>• Available on all pages via ? button</Text>
                <Text style={styles.featureItem}>• Context-aware responses</Text>
                <Text style={styles.featureItem}>• Platform integration help</Text>
                <Text style={styles.featureItem}>• Real-time assistance</Text>
              </View>
            </View>
            
            <View style={styles.claudeFooter}>
              <TouchableOpacity
                style={[styles.claudeButton, styles.claudeSubmitButton]}
                onPress={handleClaudeQuery}
              >
                <Text style={styles.claudeButtonText}>Ask Claude</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Weather Modal */}
      <Modal visible={showWeather} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.weatherModal}>
            <View style={styles.weatherHeader}>
              <Text style={styles.weatherTitle}>Weather</Text>
              <TouchableOpacity onPress={() => setShowWeather(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.weatherContent}>
              <Text style={styles.weatherDescription}>
                Weather information and forecasts integrated across all platforms.
              </Text>
              
              <View style={styles.weatherInfo}>
                <Text style={styles.weatherLocation}>New York, NY</Text>
                <Text style={styles.weatherTemp}>72°F</Text>
                <Text style={styles.weatherCondition}>Partly Cloudy</Text>
              </View>
              
              <View style={styles.weatherFeatures}>
                <Text style={styles.featuresTitle}>Weather Features:</Text>
                <Text style={styles.featureItem}>• Real-time weather data</Text>
                <Text style={styles.featureItem}>• Location-based forecasts</Text>
                <Text style={styles.featureItem}>• Weather alerts</Text>
                <Text style={styles.featureItem}>• Cross-platform integration</Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Email Modal */}
      <Modal visible={showEmail} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.emailModal}>
            <View style={styles.emailHeader}>
              <Text style={styles.emailTitle}>O-Mail</Text>
              <TouchableOpacity onPress={() => setShowEmail(false)}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <View style={styles.emailContent}>
              <Text style={styles.emailDescription}>
                Unified email system for all platforms and communications.
              </Text>
              
              <View style={styles.emailInfo}>
                <Text style={styles.emailCount}>3 New Messages</Text>
                <Text style={styles.emailUnread}>2 Unread</Text>
              </View>
              
              <View style={styles.emailFeatures}>
                <Text style={styles.featuresTitle}>O-Mail Features:</Text>
                <Text style={styles.featureItem}>• Unified inbox for all platforms</Text>
                <Text style={styles.featureItem}>• Cross-platform notifications</Text>
                <Text style={styles.featureItem}>• Smart email organization</Text>
                <Text style={styles.featureItem}>• Integration with all services</Text>
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  claudeButton: {
    backgroundColor: '#8B5CF6',
    borderRadius: 20,
    padding: 8,
  },
  navigationGrid: {
    flex: 1,
    padding: 20,
  },
  gridContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  navItem: {
    width: '30%',
    alignItems: 'center',
    padding: 16,
    marginBottom: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    borderWidth: 2,
    borderColor: '#E5E7EB',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  navItemActive: {
    backgroundColor: '#F0F9FF',
    borderColor: '#3B82F6',
  },
  navIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  navLabel: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
    textAlign: 'center',
  },
  navLabelActive: {
    color: '#3B82F6',
    fontWeight: '600',
  },
  quickAccess: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  quickButton: {
    alignItems: 'center',
    padding: 8,
  },
  quickLabel: {
    fontSize: 10,
    color: '#6B7280',
    marginTop: 4,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  claudeModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '90%',
    maxHeight: '80%',
  },
  claudeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  claudeTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  claudeContent: {
    padding: 20,
  },
  claudeDescription: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 24,
  },
  claudeInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    minHeight: 100,
    textAlignVertical: 'top',
    marginBottom: 20,
  },
  claudeFeatures: {
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
  },
  featuresTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  featureItem: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  claudeFooter: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  claudeSubmitButton: {
    backgroundColor: '#8B5CF6',
    paddingVertical: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  claudeButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  weatherModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '90%',
    maxHeight: '70%',
  },
  weatherHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  weatherTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  weatherContent: {
    padding: 20,
  },
  weatherDescription: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 24,
  },
  weatherInfo: {
    alignItems: 'center',
    marginBottom: 20,
    padding: 20,
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
  },
  weatherLocation: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  weatherTemp: {
    fontSize: 48,
    fontWeight: '700',
    color: '#3B82F6',
    marginBottom: 4,
  },
  weatherCondition: {
    fontSize: 16,
    color: '#6B7280',
  },
  weatherFeatures: {
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
  },
  emailModal: {
    backgroundColor: '#FFFFFF',
    borderRadius: 20,
    width: '90%',
    maxHeight: '70%',
  },
  emailHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  emailTitle: {
    fontSize: 20,
    fontWeight: '600',
    color: '#111827',
  },
  emailContent: {
    padding: 20,
  },
  emailDescription: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 24,
  },
  emailInfo: {
    alignItems: 'center',
    marginBottom: 20,
    padding: 20,
    backgroundColor: '#F0F9FF',
    borderRadius: 12,
  },
  emailCount: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  emailUnread: {
    fontSize: 14,
    color: '#EF4444',
  },
  emailFeatures: {
    backgroundColor: '#F8FAFC',
    padding: 16,
    borderRadius: 12,
  },
});

export default MainNavigation;
