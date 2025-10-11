import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Linking,
  Alert,
  Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface DownloadPlatform {
  id: string;
  name: string;
  description: string;
  icon: string;
  color: string;
  status: 'available' | 'coming_soon' | 'beta';
  downloadUrl?: string;
  requirements?: string[];
  features: string[];
}

interface DownloadsSectionProps {
  theme: any;
  isCompact?: boolean;
}

const DownloadsSection: React.FC<DownloadsSectionProps> = ({ theme, isCompact = false }) => {
  const [expandedPlatform, setExpandedPlatform] = useState<string | null>(null);

  const platforms: DownloadPlatform[] = [
    {
      id: 'unity',
      name: 'Unity Game',
      description: 'Play and earn in our Unity-based game',
      icon: 'game-controller',
      color: '#000000',
      status: 'available',
      downloadUrl: 'https://downloads.yourapp.com/unity',
      requirements: ['Unity 2022.3+', 'Windows 10+', 'macOS 10.15+', 'Linux Ubuntu 20.04+'],
      features: [
        'Real-time mining gameplay',
        'NFT avatar integration',
        'Cross-platform multiplayer',
        'In-game wallet management',
        'Achievement system'
      ]
    },
    {
      id: 'amplify',
      name: 'Web App',
      description: 'Full-featured web application',
      icon: 'globe',
      color: '#FF9900',
      status: 'available',
      downloadUrl: 'https://app.yourapp.com',
      requirements: ['Modern web browser', 'JavaScript enabled'],
      features: [
        'Complete OAuth integration',
        'Discord voice/video features',
        'Real-time notifications',
        'Progressive Web App (PWA)',
        'Offline support'
      ]
    },
    {
      id: 'discord_bot',
      name: 'Discord Bot',
      description: 'Discord server integration bot',
      icon: 'logo-discord',
      color: '#5865F2',
      status: 'available',
      downloadUrl: 'https://discord.com/api/oauth2/authorize?client_id=YOUR_BOT_ID',
      requirements: ['Discord server admin permissions'],
      features: [
        'Voice channel management',
        'Screen sharing integration',
        'Guild verification system',
        'Custom commands',
        'Real-time notifications'
      ]
    },
    {
      id: 'whatsapp_bot',
      name: 'WhatsApp Bot',
      description: 'WhatsApp Business API integration',
      icon: 'logo-whatsapp',
      color: '#25D366',
      status: 'coming_soon',
      requirements: ['WhatsApp Business API', 'Phone number verification'],
      features: [
        'Voice message support',
        'Group chat integration',
        'Payment processing',
        'Multi-language support',
        'Automated responses'
      ]
    },
    {
      id: 'mobile_android',
      name: 'Android App',
      description: 'Native Android application',
      icon: 'logo-android',
      color: '#3DDC84',
      status: 'available',
      downloadUrl: 'https://play.google.com/store/apps/details?id=com.yourapp',
      requirements: ['Android 8.0+', '2GB RAM', '50MB storage'],
      features: [
        'Native performance',
        'Push notifications',
        'Biometric authentication',
        'Offline mode',
        'Material Design UI'
      ]
    },
    {
      id: 'mobile_ios',
      name: 'iOS App',
      description: 'Native iOS application',
      icon: 'logo-apple',
      color: '#007AFF',
      status: 'available',
      downloadUrl: 'https://apps.apple.com/app/yourapp',
      requirements: ['iOS 14.0+', 'iPhone 8+', '50MB storage'],
      features: [
        'Native iOS performance',
        'Face ID/Touch ID',
        'Apple Pay integration',
        'Siri shortcuts',
        'iOS 17+ features'
      ]
    },
    {
      id: 'microsoft_addin',
      name: 'Microsoft Add-in',
      description: 'Office 365 integration add-in',
      icon: 'document-text',
      color: '#0078D4',
      status: 'beta',
      downloadUrl: 'https://appsource.microsoft.com/marketplace/apps/yourapp',
      requirements: ['Office 365', 'Windows 10+', 'macOS 10.15+'],
      features: [
        'Excel integration',
        'Word document templates',
        'PowerPoint presentations',
        'Outlook email integration',
        'Teams collaboration'
      ]
    },
    {
      id: 'desktop_windows',
      name: 'Windows Desktop',
      description: 'Native Windows desktop application',
      icon: 'logo-windows',
      color: '#0078D4',
      status: 'available',
      downloadUrl: 'https://downloads.yourapp.com/windows',
      requirements: ['Windows 10+', '4GB RAM', '100MB storage'],
      features: [
        'System tray integration',
        'Windows notifications',
        'Auto-updater',
        'Multiple window support',
        'Windows 11 optimization'
      ]
    },
    {
      id: 'desktop_macos',
      name: 'macOS Desktop',
      description: 'Native macOS desktop application',
      icon: 'logo-apple',
      color: '#000000',
      status: 'available',
      downloadUrl: 'https://downloads.yourapp.com/macos',
      requirements: ['macOS 11.0+', '4GB RAM', '100MB storage'],
      features: [
        'Menu bar integration',
        'macOS notifications',
        'Spotlight search',
        'Touch Bar support',
        'Apple Silicon optimized'
      ]
    },
    {
      id: 'desktop_linux',
      name: 'Linux Desktop',
      description: 'Native Linux desktop application',
      icon: 'logo-tux',
      color: '#FCC624',
      status: 'available',
      downloadUrl: 'https://downloads.yourapp.com/linux',
      requirements: ['Ubuntu 20.04+', '4GB RAM', '100MB storage'],
      features: [
        'Multiple desktop environments',
        'Snap/Flatpak support',
        'Command line tools',
        'System service integration',
        'Open source components'
      ]
    }
  ];

  const handleDownload = async (platform: DownloadPlatform) => {
    if (platform.status === 'coming_soon') {
      Alert.alert(
        'Coming Soon',
        `${platform.name} will be available soon! We're working hard to bring you the best experience.`
      );
      return;
    }

    if (platform.status === 'beta') {
      Alert.alert(
        'Beta Version',
        `${platform.name} is currently in beta. Some features may not work as expected. Continue?`,
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'Continue', onPress: () => openDownload(platform) }
        ]
      );
      return;
    }

    openDownload(platform);
  };

  const openDownload = async (platform: DownloadPlatform) => {
    if (!platform.downloadUrl) {
      Alert.alert('Download Unavailable', 'Download link not available for this platform.');
      return;
    }

    try {
      const supported = await Linking.canOpenURL(platform.downloadUrl);
      if (supported) {
        await Linking.openURL(platform.downloadUrl);
      } else {
        Alert.alert('Error', 'Cannot open download link on this device.');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open download link.');
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'available': return '#4CAF50';
      case 'beta': return '#FF9800';
      case 'coming_soon': return '#9E9E9E';
      default: return '#9E9E9E';
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'available': return 'Available';
      case 'beta': return 'Beta';
      case 'coming_soon': return 'Coming Soon';
      default: return 'Unknown';
    }
  };

  const renderPlatform = (platform: DownloadPlatform) => (
    <TouchableOpacity
      key={platform.id}
      style={[
        styles.platformCard,
        { backgroundColor: theme.colors.surface },
        expandedPlatform === platform.id && styles.expandedCard
      ]}
      onPress={() => setExpandedPlatform(
        expandedPlatform === platform.id ? null : platform.id
      )}
    >
      <View style={styles.platformHeader}>
        <View style={styles.platformInfo}>
          <View style={[styles.platformIcon, { backgroundColor: platform.color }]}>
            <Ionicons name={platform.icon as any} size={24} color="#fff" />
          </View>
          <View style={styles.platformDetails}>
            <Text style={[styles.platformName, { color: theme.colors.text }]}>
              {platform.name}
            </Text>
            <Text style={[styles.platformDescription, { color: theme.colors.textSecondary }]}>
              {platform.description}
            </Text>
          </View>
        </View>
        <View style={styles.platformActions}>
          <View style={[styles.statusBadge, { backgroundColor: getStatusColor(platform.status) }]}>
            <Text style={styles.statusText}>{getStatusText(platform.status)}</Text>
          </View>
          <Ionicons
            name={expandedPlatform === platform.id ? "chevron-up" : "chevron-down"}
            size={20}
            color={theme.colors.textSecondary}
          />
        </View>
      </View>

      {expandedPlatform === platform.id && (
        <View style={styles.platformExpanded}>
          <View style={styles.featuresSection}>
            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Features</Text>
            {platform.features.map((feature, index) => (
              <View key={index} style={styles.featureItem}>
                <Ionicons name="checkmark-circle" size={16} color="#4CAF50" />
                <Text style={[styles.featureText, { color: theme.colors.textSecondary }]}>
                  {feature}
                </Text>
              </View>
            ))}
          </View>

          {platform.requirements && (
            <View style={styles.requirementsSection}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Requirements</Text>
              {platform.requirements.map((requirement, index) => (
                <View key={index} style={styles.requirementItem}>
                  <Ionicons name="information-circle" size={16} color="#2196F3" />
                  <Text style={[styles.requirementText, { color: theme.colors.textSecondary }]}>
                    {requirement}
                  </Text>
                </View>
              ))}
            </View>
          )}

          <TouchableOpacity
            style={[
              styles.downloadButton,
              { backgroundColor: platform.color },
              platform.status !== 'available' && styles.disabledButton
            ]}
            onPress={() => handleDownload(platform)}
            disabled={platform.status === 'coming_soon'}
          >
            <Ionicons name="download" size={20} color="#fff" />
            <Text style={styles.downloadButtonText}>
              {platform.status === 'coming_soon' ? 'Coming Soon' : 
               platform.status === 'beta' ? 'Download Beta' : 'Download'}
            </Text>
          </TouchableOpacity>
        </View>
      )}
    </TouchableOpacity>
  );

  if (isCompact) {
    return (
      <View style={styles.compactContainer}>
        <Text style={[styles.compactTitle, { color: theme.colors.text }]}>
          Available Downloads
        </Text>
        <View style={styles.compactGrid}>
          {platforms.slice(0, 6).map(platform => (
            <TouchableOpacity
              key={platform.id}
              style={[styles.compactCard, { backgroundColor: theme.colors.surface }]}
              onPress={() => handleDownload(platform)}
            >
              <View style={[styles.compactIcon, { backgroundColor: platform.color }]}>
                <Ionicons name={platform.icon as any} size={20} color="#fff" />
              </View>
              <Text style={[styles.compactName, { color: theme.colors.text }]}>
                {platform.name}
              </Text>
              <View style={[styles.compactStatus, { backgroundColor: getStatusColor(platform.status) }]}>
                <Text style={styles.compactStatusText}>{getStatusText(platform.status)}</Text>
              </View>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={[styles.title, { color: theme.colors.text }]}>
        Download Our Apps
      </Text>
      <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
        Available across all platforms - choose what works best for you
      </Text>
      
      <View style={styles.platformsGrid}>
        {platforms.map(renderPlatform)}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
  },
  compactContainer: {
    padding: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  compactTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 12,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 20,
    lineHeight: 22,
  },
  platformsGrid: {
    gap: 12,
  },
  platformCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
  },
  expandedCard: {
    marginBottom: 16,
  },
  platformHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  platformInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  platformIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  platformDetails: {
    flex: 1,
  },
  platformName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  platformDescription: {
    fontSize: 14,
    lineHeight: 18,
  },
  platformActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  platformExpanded: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#E0E0E0',
  },
  featuresSection: {
    marginBottom: 16,
  },
  requirementsSection: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  featureText: {
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
  requirementItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 4,
  },
  requirementText: {
    fontSize: 14,
    marginLeft: 8,
    flex: 1,
  },
  downloadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    gap: 8,
  },
  disabledButton: {
    opacity: 0.6,
  },
  downloadButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  compactGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  compactCard: {
    width: '30%',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    minHeight: 80,
  },
  compactIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  compactName: {
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginBottom: 4,
  },
  compactStatus: {
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 8,
  },
  compactStatusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
});

export default DownloadsSection;
