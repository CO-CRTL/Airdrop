import React, { useState } from 'react';
import {
  Modal,
  View,
  Text,
  TouchableOpacity,
  ScrollView,
  StyleSheet,
  SafeAreaView,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface ContentControlsModalProps {
  visible: boolean;
  onClose: () => void;
  childId?: string;
  childName?: string;
}

interface ContentControls {
  // Feed Controls
  canViewFeed: boolean;
  canPostFeed: boolean;
  canCommentFeed: boolean;
  canLikeFeed: boolean;
  canShareFeed: boolean;
  feedContentFilter: 'all' | 'educational' | 'family_friendly';
  
  // AI Content Controls
  canGenerateAIContent: boolean;
  canUseAITools: boolean;
  canAccessAITutor: boolean;
  canUseAITradingBot: boolean;
  canCreateAIImages: boolean;
  canCreateAIVideos: boolean;
  canCreateAIAudio: boolean;
  
  // Watch Controls
  canWatchVideos: boolean;
  canUploadVideos: boolean;
  canLiveStream: boolean;
  canWatchYouTube: boolean;
  canWatchFilms: boolean;
  watchContentFilter: 'all' | 'educational' | 'family_friendly';
  
  // Listen Controls
  canListenMusic: boolean;
  canListenPodcasts: boolean;
  canUploadAudio: boolean;
  canAccessSpotify: boolean;
  canAccessSoundCloud: boolean;
  listenContentFilter: 'all' | 'educational' | 'family_friendly';
  
  // Social Controls
  canChat: boolean;
  canJoinGroups: boolean;
  canCreateGroups: boolean;
  canAddFriends: boolean;
  canReceiveMessages: boolean;
  
  // Learning Controls
  canAccessEducation: boolean;
  canTakeQuests: boolean;
  canEarnRewards: boolean;
  canViewLeaderboards: boolean;
}

const ContentControlsModal: React.FC<ContentControlsModalProps> = ({
  visible,
  onClose,
  childId,
  childName = 'Child Account',
}) => {
  const [controls, setControls] = useState<ContentControls>({
    // Feed Controls
    canViewFeed: true,
    canPostFeed: false,
    canCommentFeed: true,
    canLikeFeed: true,
    canShareFeed: false,
    feedContentFilter: 'family_friendly',
    
    // AI Content Controls
    canGenerateAIContent: false,
    canUseAITools: false,
    canAccessAITutor: true,
    canUseAITradingBot: false,
    canCreateAIImages: false,
    canCreateAIVideos: false,
    canCreateAIAudio: false,
    
    // Watch Controls
    canWatchVideos: true,
    canUploadVideos: false,
    canLiveStream: false,
    canWatchYouTube: true,
    canWatchFilms: true,
    watchContentFilter: 'family_friendly',
    
    // Listen Controls
    canListenMusic: true,
    canListenPodcasts: true,
    canUploadAudio: false,
    canAccessSpotify: true,
    canAccessSoundCloud: false,
    listenContentFilter: 'family_friendly',
    
    // Social Controls
    canChat: true,
    canJoinGroups: true,
    canCreateGroups: false,
    canAddFriends: true,
    canReceiveMessages: true,
    
    // Learning Controls
    canAccessEducation: true,
    canTakeQuests: true,
    canEarnRewards: true,
    canViewLeaderboards: true,
  });

  const handleToggle = (key: keyof ContentControls) => {
    setControls(prev => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  const handleFilterChange = (filterType: 'feedContentFilter' | 'watchContentFilter' | 'listenContentFilter', value: 'all' | 'educational' | 'family_friendly') => {
    setControls(prev => ({
      ...prev,
      [filterType]: value,
    }));
  };

  const handleSave = () => {
    // Here you would save the controls to the backend
    Alert.alert(
      'Settings Saved',
      `Content controls have been updated for ${childName}`,
      [{ text: 'OK', onPress: onClose }]
    );
  };

  const renderControlSection = (
    title: string,
    icon: string,
    controls: Array<{
      key: keyof ContentControls;
      label: string;
      description?: string;
      type: 'toggle' | 'filter';
      filterOptions?: Array<{ label: string; value: 'all' | 'educational' | 'family_friendly' }>;
    }>
  ) => (
    <View style={styles.controlSection}>
      <View style={styles.sectionHeader}>
        <Ionicons name={icon as any} size={24} color="#3154A5" />
        <Text style={styles.sectionTitle}>{title}</Text>
      </View>
      
      {controls.map((control) => (
        <View key={control.key} style={styles.controlItem}>
          <View style={styles.controlInfo}>
            <Text style={styles.controlLabel}>{control.label}</Text>
            {control.description && (
              <Text style={styles.controlDescription}>{control.description}</Text>
            )}
          </View>
          
          {control.type === 'toggle' ? (
            <TouchableOpacity
              style={[
                styles.toggleSwitch,
                controls[control.key] && styles.toggleSwitchActive
              ]}
              onPress={() => handleToggle(control.key)}
            >
              <View style={[
                styles.toggleThumb,
                controls[control.key] && styles.toggleThumbActive
              ]} />
            </TouchableOpacity>
          ) : (
            <View style={styles.filterContainer}>
              {control.filterOptions?.map((option) => (
                <TouchableOpacity
                  key={option.value}
                  style={[
                    styles.filterButton,
                    controls[control.key] === option.value && styles.filterButtonSelected
                  ]}
                  onPress={() => handleFilterChange(control.key as any, option.value)}
                >
                  <Text style={[
                    styles.filterButtonText,
                    controls[control.key] === option.value && styles.filterButtonTextSelected
                  ]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </View>
      ))}
    </View>
  );

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Content Controls</Text>
          <TouchableOpacity onPress={handleSave} style={styles.saveButton}>
            <Text style={styles.saveButtonText}>Save</Text>
          </TouchableOpacity>
        </View>

        {/* Child Info */}
        <View style={styles.childInfo}>
          <Ionicons name="person" size={20} color="#6B7280" />
          <Text style={styles.childInfoText}>Managing controls for: {childName}</Text>
        </View>

        {/* Content */}
        <ScrollView style={styles.content}>
          {renderControlSection('Feed Controls', 'grid', [
            { key: 'canViewFeed', label: 'View Feed', description: 'Can browse social media posts', type: 'toggle' },
            { key: 'canPostFeed', label: 'Post Content', description: 'Can create and share posts', type: 'toggle' },
            { key: 'canCommentFeed', label: 'Comment', description: 'Can comment on posts', type: 'toggle' },
            { key: 'canLikeFeed', label: 'Like Posts', description: 'Can like and react to posts', type: 'toggle' },
            { key: 'canShareFeed', label: 'Share Posts', description: 'Can share posts with others', type: 'toggle' },
            { 
              key: 'feedContentFilter', 
              label: 'Content Filter', 
              description: 'Filter what content is shown',
              type: 'filter',
              filterOptions: [
                { label: 'All', value: 'all' },
                { label: 'Educational', value: 'educational' },
                { label: 'Family Friendly', value: 'family_friendly' },
              ]
            },
          ])}

          {renderControlSection('AI Content Controls', 'sparkles', [
            { key: 'canGenerateAIContent', label: 'Generate AI Content', description: 'Can use AI to create content', type: 'toggle' },
            { key: 'canUseAITools', label: 'AI Tools', description: 'Can access general AI tools', type: 'toggle' },
            { key: 'canAccessAITutor', label: 'AI Tutor', description: 'Can use AI for homework help', type: 'toggle' },
            { key: 'canUseAITradingBot', label: 'AI Trading Bot', description: 'Can use AI for trading assistance', type: 'toggle' },
            { key: 'canCreateAIImages', label: 'AI Images', description: 'Can generate images with AI', type: 'toggle' },
            { key: 'canCreateAIVideos', label: 'AI Videos', description: 'Can generate videos with AI', type: 'toggle' },
            { key: 'canCreateAIAudio', label: 'AI Audio', description: 'Can generate audio with AI', type: 'toggle' },
          ])}

          {renderControlSection('Watch Controls', 'videocam', [
            { key: 'canWatchVideos', label: 'Watch Videos', description: 'Can view video content', type: 'toggle' },
            { key: 'canUploadVideos', label: 'Upload Videos', description: 'Can upload their own videos', type: 'toggle' },
            { key: 'canLiveStream', label: 'Live Stream', description: 'Can broadcast live videos', type: 'toggle' },
            { key: 'canWatchYouTube', label: 'YouTube Access', description: 'Can watch YouTube content', type: 'toggle' },
            { key: 'canWatchFilms', label: 'Films & Series', description: 'Can watch movies and TV shows', type: 'toggle' },
            { 
              key: 'watchContentFilter', 
              label: 'Content Filter', 
              description: 'Filter what videos are shown',
              type: 'filter',
              filterOptions: [
                { label: 'All', value: 'all' },
                { label: 'Educational', value: 'educational' },
                { label: 'Family Friendly', value: 'family_friendly' },
              ]
            },
          ])}

          {renderControlSection('Listen Controls', 'musical-notes', [
            { key: 'canListenMusic', label: 'Listen to Music', description: 'Can play music', type: 'toggle' },
            { key: 'canListenPodcasts', label: 'Podcasts', description: 'Can listen to podcasts', type: 'toggle' },
            { key: 'canUploadAudio', label: 'Upload Audio', description: 'Can upload their own audio', type: 'toggle' },
            { key: 'canAccessSpotify', label: 'Spotify Access', description: 'Can access Spotify', type: 'toggle' },
            { key: 'canAccessSoundCloud', label: 'SoundCloud Access', description: 'Can access SoundCloud', type: 'toggle' },
            { 
              key: 'listenContentFilter', 
              label: 'Content Filter', 
              description: 'Filter what audio is shown',
              type: 'filter',
              filterOptions: [
                { label: 'All', value: 'all' },
                { label: 'Educational', value: 'educational' },
                { label: 'Family Friendly', value: 'family_friendly' },
              ]
            },
          ])}

          {renderControlSection('Social Controls', 'people', [
            { key: 'canChat', label: 'Chat', description: 'Can send messages to friends', type: 'toggle' },
            { key: 'canJoinGroups', label: 'Join Groups', description: 'Can join community groups', type: 'toggle' },
            { key: 'canCreateGroups', label: 'Create Groups', description: 'Can create their own groups', type: 'toggle' },
            { key: 'canAddFriends', label: 'Add Friends', description: 'Can send friend requests', type: 'toggle' },
            { key: 'canReceiveMessages', label: 'Receive Messages', description: 'Can receive messages from others', type: 'toggle' },
          ])}

          {renderControlSection('Learning Controls', 'school', [
            { key: 'canAccessEducation', label: 'Education Content', description: 'Can access educational materials', type: 'toggle' },
            { key: 'canTakeQuests', label: 'Take Quests', description: 'Can participate in learning quests', type: 'toggle' },
            { key: 'canEarnRewards', label: 'Earn Rewards', description: 'Can earn tokens through activities', type: 'toggle' },
            { key: 'canViewLeaderboards', label: 'Leaderboards', description: 'Can view rankings and achievements', type: 'toggle' },
          ])}
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 4,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
  },
  saveButton: {
    padding: 4,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3154A5',
  },
  childInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
    backgroundColor: '#F9FAFB',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  childInfoText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
  },
  content: {
    flex: 1,
  },
  controlSection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 12,
  },
  controlItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F9FAFB',
  },
  controlInfo: {
    flex: 1,
    marginRight: 16,
  },
  controlLabel: {
    fontSize: 16,
    fontWeight: '500',
    color: '#111827',
    marginBottom: 4,
  },
  controlDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 18,
  },
  filterContainer: {
    flexDirection: 'row',
    gap: 8,
  },
  filterButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  filterButtonSelected: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '500',
    color: '#6B7280',
  },
  filterButtonTextSelected: {
    color: '#FFFFFF',
  },
  toggleSwitch: {
    width: 50,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#E5E7EB',
    padding: 2,
    justifyContent: 'center',
  },
  toggleSwitchActive: {
    backgroundColor: '#3154A5',
  },
  toggleThumb: {
    width: 26,
    height: 26,
    borderRadius: 13,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 2,
  },
  toggleThumbActive: {
    transform: [{ translateX: 20 }],
  },
});

export default ContentControlsModal;
