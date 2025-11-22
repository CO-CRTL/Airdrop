import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Modal,
  StyleSheet,
  TouchableOpacity,
  Platform,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import PWAInstallService from '../services/PWAInstallService';
import { useTheme } from '../context/ThemeContext';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface PWAInstallPromptProps {
  autoShow?: boolean;
  delay?: number;
  userPreferenceEnabled?: boolean;
}

const PWAInstallPrompt: React.FC<PWAInstallPromptProps> = ({
  autoShow = true,
  delay = 3000,
  userPreferenceEnabled = true,
}) => {
  const { theme } = useTheme();
  const [visible, setVisible] = useState(false);
  const [canInstall, setCanInstall] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);
  const [hasBookmarked, setHasBookmarked] = useState(false);
  const installService = PWAInstallService.getInstance();

  useEffect(() => {
    // Only run on web
    if (Platform.OS !== 'web') return;

    const checkStatus = () => {
      const status = installService.getInstallationStatus();
      setCanInstall(status.canInstall);
      setIsInstalled(status.isInstalled);
      setHasBookmarked(status.hasBookmarked);

      if (
        autoShow &&
        installService.shouldShowPrompt(userPreferenceEnabled) &&
        !isInstalled &&
        !hasBookmarked
      ) {
        setTimeout(() => setVisible(true), delay);
      } else if (isInstalled || hasBookmarked) {
        setVisible(false);
      }
    };

    checkStatus();
    const interval = setInterval(checkStatus, 2000);

    return () => clearInterval(interval);
  }, [autoShow, delay, userPreferenceEnabled, isInstalled, hasBookmarked]);

  const handleInstall = async () => {
    const success = await installService.promptInstall();
    if (success) {
      setVisible(false);
      Alert.alert(
        'Installation Started',
        'COHW is being installed. Once complete, you can launch it from your taskbar or desktop.',
        [{ text: 'OK' }]
      );
    } else {
      Alert.alert(
        'Installation',
        'Installation prompt was cancelled or not available.',
        [{ text: 'OK' }]
      );
    }
  };

  const handleBookmark = async () => {
    const instructions = installService.showBookmarkInstructions();
    Alert.alert('Add to Favorites', instructions, [
      {
        text: 'I\'ve Bookmarked It',
        onPress: async () => {
          await installService.markAsBookmarked();
          setVisible(false);
        },
      },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleDismiss = async (permanently: boolean = false) => {
    await installService.dismissPrompt(permanently);
    setVisible(false);
  };

  const handleShowAutoLaunchInfo = () => {
    const instructions = installService.getAutoLaunchInstructions();
    Alert.alert('Auto-Launch Setup', instructions, [{ text: 'OK' }]);
  };

  // Don't show if not web, already installed, or user disabled
  if (Platform.OS !== 'web' || isInstalled || hasBookmarked || !visible) {
    return null;
  }

  const isDark = theme === 'dark';
  const styles = createStyles(isDark);

  return (
    <Modal
      visible={visible}
      transparent={true}
      animationType="slide"
      onRequestClose={() => handleDismiss(false)}
    >
      <View style={styles.overlay}>
        <View style={styles.container}>
          <View style={styles.header}>
            <Ionicons
              name="download-outline"
              size={32}
              color={isDark ? '#fff' : '#000'}
            />
            <Text style={styles.title}>Install COHW</Text>
          </View>

          <Text style={styles.description}>
            Get the full experience! Install COHW to:
          </Text>

          <View style={styles.features}>
            <View style={styles.feature}>
              <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
              <Text style={styles.featureText}>
                Pin to taskbar for quick access
              </Text>
            </View>
            <View style={styles.feature}>
              <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
              <Text style={styles.featureText}>
                Launch automatically on startup
              </Text>
            </View>
            <View style={styles.feature}>
              <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
              <Text style={styles.featureText}>Works offline</Text>
            </View>
            <View style={styles.feature}>
              <Ionicons name="checkmark-circle" size={20} color="#4CAF50" />
              <Text style={styles.featureText}>App-like experience</Text>
            </View>
          </View>

          <View style={styles.buttons}>
            {canInstall ? (
              <TouchableOpacity
                style={styles.installButton}
                onPress={handleInstall}
              >
                <Ionicons name="download" size={20} color="#fff" />
                <Text style={styles.installButtonText}>Install Now</Text>
              </TouchableOpacity>
            ) : (
              <TouchableOpacity
                style={styles.bookmarkButton}
                onPress={handleBookmark}
              >
                <Ionicons name="bookmark" size={20} color="#fff" />
                <Text style={styles.bookmarkButtonText}>Add to Favorites</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.infoButton}
              onPress={handleShowAutoLaunchInfo}
            >
              <Ionicons
                name="information-circle-outline"
                size={18}
                color={isDark ? '#999' : '#666'}
              />
              <Text style={styles.infoButtonText}>Auto-Launch Setup</Text>
            </TouchableOpacity>

            <View style={styles.dismissButtons}>
              <TouchableOpacity
                style={styles.dismissButton}
                onPress={() => handleDismiss(false)}
              >
                <Text style={styles.dismissButtonText}>Maybe Later</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.dismissButton}
                onPress={() => handleDismiss(true)}
              >
                <Text style={styles.dismissButtonText}>Don't Ask Again</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const createStyles = (isDark: boolean) =>
  StyleSheet.create({
    overlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    container: {
      backgroundColor: isDark ? '#1a1a1a' : '#fff',
      borderRadius: 16,
      padding: 24,
      width: '90%',
      maxWidth: 400,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 4 },
      shadowOpacity: 0.3,
      shadowRadius: 8,
      elevation: 8,
    },
    header: {
      alignItems: 'center',
      marginBottom: 16,
    },
    title: {
      fontSize: 24,
      fontWeight: 'bold',
      color: isDark ? '#fff' : '#000',
      marginTop: 8,
    },
    description: {
      fontSize: 16,
      color: isDark ? '#ccc' : '#666',
      textAlign: 'center',
      marginBottom: 20,
    },
    features: {
      marginBottom: 24,
    },
    feature: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    featureText: {
      fontSize: 14,
      color: isDark ? '#fff' : '#333',
      marginLeft: 12,
    },
    buttons: {
      gap: 12,
    },
    installButton: {
      backgroundColor: '#4CAF50',
      padding: 16,
      borderRadius: 8,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 8,
    },
    installButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: 'bold',
    },
    bookmarkButton: {
      backgroundColor: '#2196F3',
      padding: 16,
      borderRadius: 8,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 8,
    },
    bookmarkButtonText: {
      color: '#fff',
      fontSize: 16,
      fontWeight: 'bold',
    },
    infoButton: {
      padding: 12,
      alignItems: 'center',
      flexDirection: 'row',
      justifyContent: 'center',
      gap: 6,
    },
    infoButtonText: {
      color: isDark ? '#999' : '#666',
      fontSize: 14,
    },
    dismissButtons: {
      flexDirection: 'row',
      justifyContent: 'space-around',
      marginTop: 8,
    },
    dismissButton: {
      padding: 12,
      alignItems: 'center',
    },
    dismissButtonText: {
      color: isDark ? '#999' : '#666',
      fontSize: 14,
    },
  });

export default PWAInstallPrompt;











