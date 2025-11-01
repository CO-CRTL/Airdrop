import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  Image,
  ActivityIndicator,
  FlatList,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import SnapchatService from '../services/SnapchatService';
import FriendsService from '../services/FriendsService';
import MetaGlassesService, { MetaGlassesDevice, MetaGlassesLens } from '../services/MetaGlassesService';
import SecurityCameraService, { SecurityCamera, SecurityEvent } from '../services/SecurityCameraService';
import AppHeader from '../components/AppHeader';
import DriveService from '../services/DriveService';

type CameraMode = 'photo' | 'video' | 'live';
type ShareDestination = 'snapchat' | 'instagram' | 'facebook' | 'twitter' | 'all' | 'drive' | 'message' | 'profile';
type CameraTab = 'camera' | 'security';
type CameraDevice = 'phone' | 'meta_glasses' | 'gopro';

interface CameraDeviceOption {
  id: CameraDevice;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  available: boolean;
}

const CameraScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<CameraTab>('camera');
  const [selectedDevice, setSelectedDevice] = useState<CameraDevice>('phone');
  const [selectedGlasses, setSelectedGlasses] = useState<MetaGlassesDevice | null>(null);
  const [selectedLens, setSelectedLens] = useState<MetaGlassesLens | null>(null);
  const [showDeviceSelector, setShowDeviceSelector] = useState(false);
  const [showLensSelector, setShowLensSelector] = useState(false);
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const [permission, setPermission] = useState<ImagePicker.PermissionResponse | null>(null);
  const [activeMode, setActiveMode] = useState<CameraMode>('photo');
  const [capturedImage, setCapturedImage] = useState<string | null>(null);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);
  const [snapchatConnected, setSnapchatConnected] = useState(false);
  const [aiAnalysis, setAiAnalysis] = useState<string | null>(null);
  
  // Security cameras state
  const [securityCameras, setSecurityCameras] = useState<SecurityCamera[]>([]);
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);
  const [selectedCamera, setSelectedCamera] = useState<SecurityCamera | null>(null);
  const [showAddCameraModal, setShowAddCameraModal] = useState(false);

  const snapchatService = SnapchatService.getInstance();
  const metaGlassesService = MetaGlassesService.getInstance();
  const securityCameraService = SecurityCameraService.getInstance();

  useEffect(() => {
    checkSnapchatConnection();
    requestCameraPermission();
    loadMetaGlasses();
    loadSecurityCameras();
    loadSecurityEvents();
  }, []);

  const requestCameraPermission = async () => {
    const result = await ImagePicker.requestCameraPermissionsAsync();
    setPermission(result);
  };

  const checkSnapchatConnection = async () => {
    const connected = await snapchatService.isConnected();
    setSnapchatConnected(connected);
  };

  const loadMetaGlasses = async () => {
    const devices = await metaGlassesService.getConnectedDevices();
    if (devices.length > 0 && devices[0].isConnected) {
      setSelectedGlasses(devices[0]);
      setSelectedDevice('meta_glasses');
    }
  };

  const loadSecurityCameras = async () => {
    const cameras = await securityCameraService.getCameras();
    setSecurityCameras(cameras);
  };

  const loadSecurityEvents = async () => {
    const events = await securityCameraService.getEvents();
    setSecurityEvents(events);
  };

  const handleCapturePhoto = async () => {
    if (!permission?.granted) {
      await requestCameraPermission();
      return;
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['images'],
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.9,
        cameraType: facing === 'back' ? ImagePicker.CameraType.back : ImagePicker.CameraType.front,
      });

      if (!result.canceled && result.assets[0]) {
        const imageUri = result.assets[0].uri;
        setCapturedImage(imageUri);

        // If Meta Glasses, use AI analysis
        if (selectedDevice === 'meta_glasses' && selectedGlasses && selectedLens) {
          const captureResult = await metaGlassesService.captureWithAI(
            selectedGlasses.id,
            selectedLens.id,
            'photo',
            imageUri,
            user?.userId
          );

          if (captureResult.aiAnalysis?.combined) {
            setAiAnalysis(captureResult.aiAnalysis.combined);
          }
        }

        setShowShareMenu(true);
      }
    } catch (error) {
      console.error('Error capturing photo:', error);
      Alert.alert('Error', 'Failed to capture photo');
    }
  };

  const handleRecordVideo = async () => {
    if (!permission?.granted) {
      await requestCameraPermission();
      return;
    }

    try {
      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ['videos'],
        allowsEditing: true,
        quality: 0.9,
        videoMaxDuration: 60,
        cameraType: facing === 'back' ? ImagePicker.CameraType.back : ImagePicker.CameraType.front,
      });

      if (!result.canceled && result.assets[0]) {
        setCapturedImage(result.assets[0].uri);
        setShowShareMenu(true);
      }
    } catch (error) {
      console.error('Error recording video:', error);
      Alert.alert('Error', 'Failed to record video');
    }
  };

  const handleShareToDestination = async (destination: ShareDestination) => {
    if (!capturedImage) return;

    try {
      switch (destination) {
        case 'snapchat':
          await shareToSnapchat(capturedImage);
          break;
        case 'instagram':
          await shareToInstagram(capturedImage);
          break;
        case 'facebook':
          await shareToFacebook(capturedImage);
          break;
        case 'twitter':
          await shareToTwitter(capturedImage);
          break;
        case 'all':
          await shareToAllPlatforms(capturedImage);
          break;
        case 'drive':
          await saveToDrive(capturedImage);
          break;
        case 'message':
          await sendToFriends(capturedImage);
          break;
        case 'profile':
          await uploadAsProfilePic(capturedImage);
          break;
      }
      
      setShowShareMenu(false);
      Alert.alert('Success', `Shared to ${destination === 'all' ? 'all platforms' : destination}!`);
    } catch (error) {
      console.error(`Error sharing to ${destination}:`, error);
      Alert.alert('Error', `Failed to share to ${destination}`);
    }
  };

  const shareToSnapchat = async (imageUri: string) => {
    if (!snapchatConnected) {
      Alert.alert('Snapchat Not Connected', 'Please connect Snapchat in settings first');
      return;
    }

    const result = await snapchatService.saveCameraPhoto({
      imageUri,
      filters: selectedFilter ? [selectedFilter] : undefined,
      lenses: selectedFilter ? [selectedFilter] : undefined,
    });

    if (result.success) {
      Alert.alert('Success', 'Posted to Snapchat!');
    }
  };

  const shareToInstagram = async (imageUri: string) => {
    Alert.alert('Instagram', 'Instagram story posting coming soon!');
  };

  const shareToFacebook = async (imageUri: string) => {
    Alert.alert('Facebook', 'Facebook story posting coming soon!');
  };

  const shareToTwitter = async (imageUri: string) => {
    Alert.alert('Twitter', 'Twitter posting coming soon!');
  };

  const shareToAllPlatforms = async (imageUri: string) => {
    const promises = [
      shareToSnapchat(imageUri),
      shareToInstagram(imageUri),
      shareToFacebook(imageUri),
      shareToTwitter(imageUri),
    ];
    
    await Promise.allSettled(promises);
    Alert.alert('Success', 'Shared to all connected platforms!');
  };

  const saveToDrive = async (imageUri: string) => {
    if (!user?.id) return;

    try {
      const driveService = DriveService.getInstance();
      
      // Save to ALL connected platforms (cloud + social) using universal standards (jpg/png)
      const result = await driveService.savePhoto(
        user.id,
        imageUri,
        `photo_${Date.now()}.jpg`,
        {
          saveToCloud: true,    // Google Drive, OneDrive, iCloud
          saveToSocial: true,   // Snapchat Memories, Facebook Photos, Instagram, Twitter, etc.
          filters: selectedFilter ? [selectedFilter] : undefined,
          lenses: selectedFilter ? [selectedFilter] : undefined,
        }
      );

      if (result.success) {
        const platforms = result.savedTo.join(', ');
        Alert.alert(
          'Saved to Driven! 🎉',
          `Saved to ${result.savedTo.length} platform(s): ${platforms}${result.failed.length > 0 ? `\n(${result.failed.length} failed)` : ''}`
        );
      } else {
        Alert.alert('Error', 'No storage platforms connected. Connect Google Drive, OneDrive, Snapchat, or other platforms in OAuth settings.');
      }
    } catch (error) {
      console.error('Error saving to Driven:', error);
      Alert.alert('Error', 'Failed to save photo to Driven');
    }
  };

  const sendToFriends = async (imageUri: string) => {
    const friendsService = FriendsService.getInstance();
    const friends = await friendsService.getFriends();
    
    if (friends.length === 0) {
      Alert.alert('No Friends', 'Add friends first to send them photos');
      return;
    }

    Alert.alert('Send to Friends', `Send to ${friends.length} friend(s)?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Send',
        onPress: async () => {
          Alert.alert('Sent!', 'Photo sent to friends');
        },
      },
    ]);
  };

  const uploadAsProfilePic = async (imageUri: string) => {
    Alert.alert('Profile Picture', 'Uploading as profile picture...');
  };

  const handleGoLive = async () => {
    Alert.alert(
      'Go Live',
      'Start live streaming on all platforms?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Go Live',
          onPress: async () => {
            Alert.alert('Live!', 'Streaming on all connected platforms');
          },
        },
      ]
    );
  };

  const deviceOptions: CameraDeviceOption[] = [
    {
      id: 'phone',
      name: 'Phone Camera',
      icon: 'camera',
      available: true,
    },
    {
      id: 'meta_glasses',
      name: 'Meta Glasses',
      icon: 'glasses',
      available: selectedGlasses?.isConnected || false,
    },
    {
      id: 'gopro',
      name: 'GoPro',
      icon: 'videocam',
      available: false, // Would check GoPro connection
    },
  ];

  const handleDeviceSelect = async (device: CameraDevice) => {
    if (device === 'meta_glasses') {
      if (!selectedGlasses) {
        Alert.alert('No Glasses Connected', 'Please connect Meta Glasses first');
        return;
      }
      const lenses = metaGlassesService.getAvailableLenses(selectedGlasses.model);
      if (lenses.length > 0) {
        setSelectedLens(lenses[0]);
      }
    }
    setSelectedDevice(device);
    setShowDeviceSelector(false);
  };

  const handleAddSecurityCamera = async () => {
    const newCamera: Omit<SecurityCamera, 'id' | 'connectedAt' | 'isOnline' | 'isRecording'> = {
      name: 'New Camera',
      type: 'outdoor',
      manufacturer: 'Generic',
      hasMotionDetection: true,
      hasNightVision: true,
    };

    const result = await securityCameraService.addCamera(newCamera);
    if (result.success) {
      await loadSecurityCameras();
      setShowAddCameraModal(false);
      Alert.alert('Success', 'Camera added!');
    }
  };

  if (!permission) {
    return (
      <View style={styles.container}>
        <AppHeader title="Camera" userPYBalance={0} />
        <View style={styles.permissionContainer}>
          <ActivityIndicator size="large" color={theme.colors.primary} />
        </View>
      </View>
    );
  }

  if (!permission.granted) {
    return (
      <View style={styles.container}>
        <AppHeader title="Camera" userPYBalance={0} />
        <View style={styles.permissionContainer}>
          <Ionicons name="camera-outline" size={64} color={theme.colors.textSecondary} />
          <Text style={[styles.permissionText, { color: theme.colors.text }]}>
            Camera permission is required
          </Text>
          <TouchableOpacity
            style={[styles.permissionButton, { backgroundColor: theme.colors.primary }]}
            onPress={requestCameraPermission}
          >
            <Text style={styles.permissionButtonText}>Grant Permission</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  const shareOptions: Array<{ destination: ShareDestination; icon: string; label: string }> = [
    { destination: 'all', icon: 'share-social', label: 'All Platforms' },
    { destination: 'snapchat', icon: 'logo-snapchat', label: 'Snapchat' },
    { destination: 'instagram', icon: 'logo-instagram', label: 'Instagram' },
    { destination: 'facebook', icon: 'logo-facebook', label: 'Facebook' },
    { destination: 'twitter', icon: 'logo-twitter', label: 'Twitter' },
    { destination: 'drive', icon: 'cloud-upload', label: 'Driven' },
    { destination: 'message', icon: 'chatbubbles', label: 'Send to Friends' },
    { destination: 'profile', icon: 'person-circle', label: 'Profile Picture' },
  ];

  const filters = [
    { id: 'normal', name: 'Normal', icon: 'color-palette' },
    { id: 'vintage', name: 'Vintage', icon: 'camera' },
    { id: 'bw', name: 'Black & White', icon: 'contrast' },
    { id: 'warm', name: 'Warm', icon: 'sunny' },
    { id: 'cool', name: 'Cool', icon: 'snow' },
  ];

  const renderCameraTab = () => (
    <>
      {/* Device Selector in Header */}
      <View style={styles.deviceSelectorContainer}>
        <TouchableOpacity
          style={[styles.deviceSelectorButton, { backgroundColor: theme.colors.surface }]}
          onPress={() => setShowDeviceSelector(true)}
        >
          <Ionicons
            name={deviceOptions.find(d => d.id === selectedDevice)?.icon || 'camera'}
            size={20}
            color={theme.colors.primary}
          />
          <Text style={[styles.deviceSelectorText, { color: theme.colors.text }]}>
            {deviceOptions.find(d => d.id === selectedDevice)?.name || 'Phone Camera'}
          </Text>
          <Ionicons name="chevron-down" size={16} color={theme.colors.textSecondary} />
        </TouchableOpacity>

        {selectedDevice === 'meta_glasses' && selectedLens && (
          <TouchableOpacity
            style={[styles.lensSelectorButton, { backgroundColor: theme.colors.surface }]}
            onPress={() => setShowLensSelector(true)}
          >
            <Ionicons name="eye" size={16} color={theme.colors.primary} />
            <Text style={[styles.lensSelectorText, { color: theme.colors.text }]}>
              {selectedLens.name}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {!capturedImage ? (
        <View style={styles.camera}>
          <View style={styles.cameraPlaceholder}>
            <Ionicons name="camera-outline" size={80} color="#fff" />
            <Text style={styles.cameraPlaceholderText}>Tap to capture</Text>
            {selectedDevice === 'meta_glasses' && (
              <View style={styles.aiBadge}>
                <Ionicons name="sparkles" size={16} color="#FFFC00" />
                <Text style={styles.aiBadgeText}>AI Powered (Gemini + Claude)</Text>
              </View>
            )}
          </View>
          <View style={styles.cameraOverlay}>
            {/* Top Controls */}
            <View style={styles.topControls}>
              <TouchableOpacity
                style={styles.flipButton}
                onPress={() => setFacing(facing === 'back' ? 'front' : 'back')}
              >
                <Ionicons name="camera-reverse" size={24} color="#fff" />
              </TouchableOpacity>
              
              <TouchableOpacity
                style={styles.liveButton}
                onPress={handleGoLive}
              >
                <View style={styles.liveIndicator} />
                <Text style={styles.liveText}>LIVE</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.filterButton}
                onPress={() => setShowFilters(!showFilters)}
              >
                <Ionicons name="color-palette" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            {/* Mode Selector */}
            <View style={styles.modeSelector}>
              <TouchableOpacity
                style={[
                  styles.modeButton,
                  activeMode === 'photo' && styles.modeButtonActive,
                ]}
                onPress={() => setActiveMode('photo')}
              >
                <Ionicons
                  name="camera"
                  size={24}
                  color={activeMode === 'photo' ? '#FFFC00' : '#fff'}
                />
                <Text style={[
                  styles.modeText,
                  activeMode === 'photo' && styles.modeTextActive,
                ]}>
                  Photo
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[
                  styles.modeButton,
                  activeMode === 'video' && styles.modeButtonActive,
                ]}
                onPress={() => setActiveMode('video')}
              >
                <Ionicons
                  name="videocam"
                  size={24}
                  color={activeMode === 'video' ? '#FFFC00' : '#fff'}
                />
                <Text style={[
                  styles.modeText,
                  activeMode === 'video' && styles.modeTextActive,
                ]}>
                  Video
                </Text>
              </TouchableOpacity>
            </View>

            {/* Filters */}
            {showFilters && (
              <View style={styles.filtersContainer}>
                <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                  {filters.map((filter) => (
                    <TouchableOpacity
                      key={filter.id}
                      style={[
                        styles.filterOption,
                        selectedFilter === filter.id && styles.filterOptionActive,
                      ]}
                      onPress={() => setSelectedFilter(filter.id === 'normal' ? null : filter.id)}
                    >
                      <Ionicons
                        name={filter.icon as any}
                        size={20}
                        color={selectedFilter === filter.id ? '#FFFC00' : '#fff'}
                      />
                      <Text style={styles.filterText}>{filter.name}</Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              </View>
            )}

            {/* Bottom Controls */}
            <View style={styles.bottomControls}>
              <TouchableOpacity style={styles.galleryButton}>
                <Ionicons name="images" size={28} color="#fff" />
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.captureButton}
                onPress={activeMode === 'photo' ? handleCapturePhoto : handleRecordVideo}
              >
                <View style={styles.captureButtonInner} />
              </TouchableOpacity>

              <TouchableOpacity style={styles.stickersButton}>
                <Ionicons name="happy" size={28} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      ) : (
        <View style={styles.previewContainer}>
          <Image source={{ uri: capturedImage }} style={styles.previewImage} />
          
          {/* AI Analysis Display */}
          {aiAnalysis && selectedDevice === 'meta_glasses' && (
            <View style={styles.aiAnalysisContainer}>
              <View style={styles.aiAnalysisHeader}>
                <Ionicons name="sparkles" size={20} color="#FFFC00" />
                <Text style={styles.aiAnalysisTitle}>AI Analysis</Text>
              </View>
              <ScrollView style={styles.aiAnalysisContent}>
                <Text style={styles.aiAnalysisText}>{aiAnalysis}</Text>
              </ScrollView>
            </View>
          )}
          
          <View style={styles.previewControls}>
            <TouchableOpacity
              style={styles.previewButton}
              onPress={() => {
                setCapturedImage(null);
                setShowShareMenu(false);
                setAiAnalysis(null);
              }}
            >
              <Ionicons name="close" size={24} color="#fff" />
              <Text style={styles.previewButtonText}>Retake</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={[styles.previewButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => setShowShareMenu(true)}
            >
              <Ionicons name="share-social" size={24} color="#fff" />
              <Text style={styles.previewButtonText}>Share</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}
    </>
  );

  const renderSecurityTab = () => (
    <ScrollView style={styles.securityContainer}>
      {/* Statistics */}
      <View style={[styles.statCard, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.statCardTitle, { color: theme.colors.text }]}>Security Overview</Text>
        <View style={styles.statGrid}>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: theme.colors.primary }]}>
              {securityCameras.length}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Cameras</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#10B981' }]}>
              {securityCameras.filter(c => c.isOnline).length}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Online</Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statValue, { color: '#EF4444' }]}>
              {securityEvents.filter(e => !e.isReviewed).length}
            </Text>
            <Text style={[styles.statLabel, { color: theme.colors.textSecondary }]}>Alerts</Text>
          </View>
        </View>
      </View>

      {/* Add Camera Button */}
      <TouchableOpacity
        style={[styles.addCameraButton, { backgroundColor: theme.colors.primary }]}
        onPress={() => setShowAddCameraModal(true)}
      >
        <Ionicons name="add-circle" size={24} color="#fff" />
        <Text style={styles.addCameraButtonText}>Add Security Camera</Text>
      </TouchableOpacity>

      {/* Cameras List */}
      <View style={styles.camerasList}>
        {securityCameras.map((camera) => (
          <TouchableOpacity
            key={camera.id}
            style={[styles.cameraCard, { backgroundColor: theme.colors.surface }]}
            onPress={() => setSelectedCamera(camera)}
          >
            <View style={styles.cameraCardHeader}>
              <View style={styles.cameraCardInfo}>
                <Ionicons
                  name={camera.type === 'doorbell' ? 'home' : 'videocam'}
                  size={24}
                  color={camera.isOnline ? '#10B981' : '#EF4444'}
                />
                <View style={styles.cameraCardDetails}>
                  <Text style={[styles.cameraCardName, { color: theme.colors.text }]}>
                    {camera.name}
                  </Text>
                  <Text style={[styles.cameraCardLocation, { color: theme.colors.textSecondary }]}>
                    {camera.location?.room || camera.location?.area || 'Unknown location'}
                  </Text>
                </View>
              </View>
              <View style={[
                styles.statusIndicator,
                { backgroundColor: camera.isOnline ? '#10B981' : '#EF4444' }
              ]} />
            </View>
            {camera.isRecording && (
              <View style={styles.recordingBadge}>
                <View style={styles.recordingDot} />
                <Text style={styles.recordingText}>Recording</Text>
              </View>
            )}
          </TouchableOpacity>
        ))}

        {securityCameras.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="videocam-outline" size={64} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyStateText, { color: theme.colors.textSecondary }]}>
              No security cameras connected
            </Text>
            <Text style={[styles.emptyStateSubtext, { color: theme.colors.textSecondary }]}>
              Add cameras to monitor your space
            </Text>
          </View>
        )}
      </View>

      {/* Recent Events */}
      {securityEvents.length > 0 && (
        <View style={[styles.eventsSection, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.eventsSectionTitle, { color: theme.colors.text }]}>
            Recent Events
          </Text>
          {securityEvents.slice(0, 10).map((event) => (
            <View key={event.id} style={styles.eventItem}>
              <Ionicons
                name={
                  event.type === 'motion' ? 'eye' :
                  event.type === 'doorbell' ? 'notifications' :
                  event.type === 'person' ? 'person' : 'alert-circle'
                }
                size={20}
                color={theme.colors.primary}
              />
              <View style={styles.eventDetails}>
                <Text style={[styles.eventType, { color: theme.colors.text }]}>
                  {event.type.charAt(0).toUpperCase() + event.type.slice(1)} detected
                </Text>
                <Text style={[styles.eventTime, { color: theme.colors.textSecondary }]}>
                  {event.timestamp.toLocaleString()}
                </Text>
              </View>
              {!event.isReviewed && (
                <View style={styles.unreadBadge} />
              )}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );

  return (
    <View style={[styles.container, { backgroundColor: activeTab === 'camera' ? '#000' : theme.colors.background }]}>
      <AppHeader title="Camera" userPYBalance={0} />
      
      {/* Tabs */}
      <View style={[styles.tabContainer, { backgroundColor: theme.colors.surface }]}>
        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'camera' && styles.tabActive,
            activeTab === 'camera' && { borderBottomColor: theme.colors.primary },
          ]}
          onPress={() => setActiveTab('camera')}
        >
          <Ionicons
            name="camera"
            size={20}
            color={activeTab === 'camera' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text style={[
            styles.tabText,
            { color: activeTab === 'camera' ? theme.colors.primary : theme.colors.textSecondary }
          ]}>
            Camera
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tab,
            activeTab === 'security' && styles.tabActive,
            activeTab === 'security' && { borderBottomColor: theme.colors.primary },
          ]}
          onPress={() => setActiveTab('security')}
        >
          <Ionicons
            name="shield-checkmark"
            size={20}
            color={activeTab === 'security' ? theme.colors.primary : theme.colors.textSecondary}
          />
          <Text style={[
            styles.tabText,
            { color: activeTab === 'security' ? theme.colors.primary : theme.colors.textSecondary }
          ]}>
            Security
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'camera' ? renderCameraTab() : renderSecurityTab()}

      {/* Device Selector Modal */}
      <Modal
        visible={showDeviceSelector}
        animationType="slide"
        transparent
        onRequestClose={() => setShowDeviceSelector(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Select Camera Device
              </Text>
              <TouchableOpacity onPress={() => setShowDeviceSelector(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.deviceOptionsList}>
              {deviceOptions.map((device) => (
                <TouchableOpacity
                  key={device.id}
                  style={[
                    styles.deviceOption,
                    {
                      backgroundColor: theme.colors.surface,
                      opacity: device.available ? 1 : 0.5,
                    },
                  ]}
                  onPress={() => device.available && handleDeviceSelect(device.id)}
                  disabled={!device.available}
                >
                  <Ionicons
                    name={device.icon}
                    size={32}
                    color={device.available ? theme.colors.primary : theme.colors.textSecondary}
                  />
                  <View style={styles.deviceOptionInfo}>
                    <Text style={[styles.deviceOptionName, { color: theme.colors.text }]}>
                      {device.name}
                    </Text>
                    {!device.available && (
                      <Text style={[styles.deviceOptionStatus, { color: theme.colors.textSecondary }]}>
                        Not connected
                      </Text>
                    )}
                  </View>
                  {selectedDevice === device.id && (
                    <Ionicons name="checkmark-circle" size={24} color={theme.colors.primary} />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Lens Selector Modal (Meta Glasses) */}
      {selectedGlasses && (
        <Modal
          visible={showLensSelector}
          animationType="slide"
          transparent
          onRequestClose={() => setShowLensSelector(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
              <View style={styles.modalHeader}>
                <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                  Select Lens
                </Text>
                <TouchableOpacity onPress={() => setShowLensSelector(false)}>
                  <Ionicons name="close" size={24} color={theme.colors.text} />
                </TouchableOpacity>
              </View>

              <ScrollView style={styles.lensOptionsList}>
                {metaGlassesService.getAvailableLenses(selectedGlasses.model).map((lens) => (
                  <TouchableOpacity
                    key={lens.id}
                    style={[
                      styles.lensOption,
                      {
                        backgroundColor: theme.colors.surface,
                      },
                    ]}
                    onPress={() => {
                      setSelectedLens(lens);
                      setShowLensSelector(false);
                    }}
                  >
                    <Ionicons name="eye" size={24} color={theme.colors.primary} />
                    <View style={styles.lensOptionInfo}>
                      <Text style={[styles.lensOptionName, { color: theme.colors.text }]}>
                        {lens.name}
                      </Text>
                      <Text style={[styles.lensOptionSpecs, { color: theme.colors.textSecondary }]}>
                        {lens.fov}° FOV • {lens.type}
                      </Text>
                    </View>
                    {selectedLens?.id === lens.id && (
                      <Ionicons name="checkmark-circle" size={24} color={theme.colors.primary} />
                    )}
                  </TouchableOpacity>
                ))}
              </ScrollView>
            </View>
          </View>
        </Modal>
      )}

      {/* Share Menu Modal */}
      <Modal
        visible={showShareMenu}
        animationType="slide"
        transparent
        onRequestClose={() => setShowShareMenu(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Share To
              </Text>
              <TouchableOpacity onPress={() => setShowShareMenu(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.shareOptionsList}>
              {shareOptions.map((option) => (
                <TouchableOpacity
                  key={option.destination}
                  style={[styles.shareOption, { backgroundColor: theme.colors.surface }]}
                  onPress={() => handleShareToDestination(option.destination)}
                >
                  <Ionicons
                    name={option.icon as any}
                    size={32}
                    color={theme.colors.primary}
                  />
                  <Text style={[styles.shareOptionText, { color: theme.colors.text }]}>
                    {option.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Add Camera Modal */}
      <Modal
        visible={showAddCameraModal}
        animationType="slide"
        transparent
        onRequestClose={() => setShowAddCameraModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                Add Security Camera
              </Text>
              <TouchableOpacity onPress={() => setShowAddCameraModal(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>

            <View style={styles.addCameraForm}>
              <TouchableOpacity
                style={[styles.addCameraSubmitButton, { backgroundColor: theme.colors.primary }]}
                onPress={handleAddSecurityCamera}
              >
                <Text style={styles.addCameraSubmitButtonText}>Add Camera</Text>
              </TouchableOpacity>
              <Text style={[styles.addCameraNote, { color: theme.colors.textSecondary }]}>
                Camera configuration coming soon
              </Text>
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
  },
  tabContainer: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    gap: 8,
    borderBottomWidth: 2,
    borderBottomColor: 'transparent',
  },
  tabActive: {
    borderBottomWidth: 2,
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
  },
  deviceSelectorContainer: {
    flexDirection: 'row',
    padding: 12,
    gap: 8,
    backgroundColor: '#000',
  },
  deviceSelectorButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 8,
  },
  deviceSelectorText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '500',
  },
  lensSelectorButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 6,
  },
  lensSelectorText: {
    fontSize: 12,
    fontWeight: '500',
  },
  camera: {
    flex: 1,
    backgroundColor: '#000',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraPlaceholder: {
    alignItems: 'center',
    gap: 20,
  },
  cameraPlaceholderText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: '500',
  },
  aiBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255, 252, 0, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    gap: 6,
    marginTop: 8,
  },
  aiBadgeText: {
    color: '#FFFC00',
    fontSize: 12,
    fontWeight: '600',
  },
  cameraOverlay: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  topControls: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 50,
    paddingHorizontal: 20,
  },
  flipButton: {
    padding: 10,
    borderRadius: 25,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  liveButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
    backgroundColor: '#EF4444',
    gap: 6,
  },
  liveIndicator: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#fff',
  },
  liveText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  filterButton: {
    padding: 10,
    borderRadius: 25,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  modeSelector: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 30,
    marginTop: 20,
  },
  modeButton: {
    alignItems: 'center',
    gap: 4,
  },
  modeButtonActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#FFFC00',
    paddingBottom: 4,
  },
  modeText: {
    color: '#fff',
    fontSize: 12,
  },
  modeTextActive: {
    color: '#FFFC00',
    fontWeight: 'bold',
  },
  filtersContainer: {
    position: 'absolute',
    bottom: 120,
    left: 0,
    right: 0,
    paddingVertical: 10,
  },
  filterOption: {
    alignItems: 'center',
    paddingHorizontal: 15,
    paddingVertical: 8,
    marginHorizontal: 5,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  filterOptionActive: {
    backgroundColor: 'rgba(255, 252, 0, 0.3)',
  },
  filterText: {
    color: '#fff',
    fontSize: 10,
    marginTop: 4,
  },
  bottomControls: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  galleryButton: {
    padding: 10,
  },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 4,
    borderColor: '#fff',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'transparent',
  },
  captureButtonInner: {
    width: 58,
    height: 58,
    borderRadius: 29,
    backgroundColor: '#fff',
  },
  stickersButton: {
    padding: 10,
  },
  previewContainer: {
    flex: 1,
    backgroundColor: '#000',
  },
  previewImage: {
    flex: 1,
    width: '100%',
    resizeMode: 'contain',
  },
  aiAnalysisContainer: {
    position: 'absolute',
    top: 20,
    left: 20,
    right: 20,
    backgroundColor: 'rgba(0, 0, 0, 0.8)',
    borderRadius: 12,
    padding: 12,
    maxHeight: 200,
  },
  aiAnalysisHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 8,
  },
  aiAnalysisTitle: {
    color: '#FFFC00',
    fontSize: 14,
    fontWeight: 'bold',
  },
  aiAnalysisContent: {
    maxHeight: 150,
  },
  aiAnalysisText: {
    color: '#fff',
    fontSize: 12,
    lineHeight: 18,
  },
  previewControls: {
    position: 'absolute',
    bottom: 30,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 40,
  },
  previewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
    borderRadius: 25,
    backgroundColor: 'rgba(0,0,0,0.7)',
    gap: 8,
  },
  previewButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '80%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  deviceOptionsList: {
    padding: 20,
  },
  deviceOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    gap: 15,
  },
  deviceOptionInfo: {
    flex: 1,
  },
  deviceOptionName: {
    fontSize: 16,
    fontWeight: '500',
  },
  deviceOptionStatus: {
    fontSize: 12,
    marginTop: 2,
  },
  lensOptionsList: {
    padding: 20,
  },
  lensOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    gap: 15,
  },
  lensOptionInfo: {
    flex: 1,
  },
  lensOptionName: {
    fontSize: 16,
    fontWeight: '500',
  },
  lensOptionSpecs: {
    fontSize: 12,
    marginTop: 2,
  },
  shareOptionsList: {
    padding: 20,
  },
  shareOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 15,
    borderRadius: 12,
    marginBottom: 10,
    gap: 15,
  },
  shareOptionText: {
    fontSize: 16,
    fontWeight: '500',
  },
  securityContainer: {
    flex: 1,
    padding: 16,
  },
  statCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  statCardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  statGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
  },
  statItem: {
    alignItems: 'center',
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    marginTop: 4,
  },
  addCameraButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
    gap: 8,
  },
  addCameraButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  camerasList: {
    gap: 12,
    marginBottom: 16,
  },
  cameraCard: {
    borderRadius: 12,
    padding: 16,
  },
  cameraCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  cameraCardInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  cameraCardDetails: {
    flex: 1,
  },
  cameraCardName: {
    fontSize: 16,
    fontWeight: '600',
  },
  cameraCardLocation: {
    fontSize: 12,
    marginTop: 2,
  },
  statusIndicator: {
    width: 12,
    height: 12,
    borderRadius: 6,
  },
  recordingBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 6,
  },
  recordingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  recordingText: {
    color: '#EF4444',
    fontSize: 12,
    fontWeight: '600',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyStateText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 16,
  },
  emptyStateSubtext: {
    fontSize: 14,
    marginTop: 8,
  },
  eventsSection: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  eventsSectionTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  eventItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    gap: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  eventDetails: {
    flex: 1,
  },
  eventType: {
    fontSize: 14,
    fontWeight: '500',
  },
  eventTime: {
    fontSize: 12,
    marginTop: 2,
  },
  unreadBadge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  addCameraForm: {
    padding: 20,
  },
  addCameraSubmitButton: {
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
  },
  addCameraSubmitButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  addCameraNote: {
    fontSize: 12,
    textAlign: 'center',
    marginTop: 12,
  },
  permissionContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 40,
    gap: 20,
  },
  permissionText: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  permissionButton: {
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  permissionButtonText: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 16,
  },
});

export default CameraScreen;
