import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Linking,
  Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import LinkContextMenu from '../components/LinkContextMenu';
import HostingService from '../services/HostingService';

const { width } = Dimensions.get('window');

interface Browser {
  id: string;
  name: string;
  icon: keyof typeof Ionicons.glyphMap;
  color: string;
  description: string;
  urlScheme: string;
  downloadUrl?: string;
  isInstalled?: boolean;
}

const browsers: Browser[] = [
  {
    id: 'brave',
    name: 'Brave Browser',
    icon: 'shield',
    color: '#FB542B',
    description: 'Privacy-first browser with built-in Cardano wallet and rewards',
    urlScheme: 'brave://',
    downloadUrl: 'https://brave.com/',
  },
];

const WebScreen: React.FC = () => {
  const { theme } = useTheme();
  const [selectedUrl, setSelectedUrl] = useState('');
  const [selectedBrowser, setSelectedBrowser] = useState<Browser | null>(browsers[0]);
  const hostingService = HostingService.getInstance();

  const isDark = theme === 'dark';

  const handleBrowserSelect = async (browser: Browser) => {
    setSelectedBrowser(browser);
    
    if (selectedUrl.trim()) {
      await openInBrowser(browser, selectedUrl);
    } else {
      Alert.alert(
        'Enter URL',
        'Please enter a URL to open in the selected browser.',
        [
          { text: 'Cancel', style: 'cancel' },
          { text: 'OK' }
        ]
      );
    }
  };

  const openInBrowser = async (browser: Browser, url: string) => {
    try {
      // Add protocol if missing
      let formattedUrl = url;
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        formattedUrl = `https://${url}`;
      }

      // Try to open with browser's URL scheme
      const browserUrl = `${browser.urlScheme}${formattedUrl}`;
      const canOpen = await Linking.canOpenURL(browserUrl);
      
      if (canOpen) {
        await Linking.openURL(browserUrl);
      } else {
        // Fallback to default browser
        await Linking.openURL(formattedUrl);
        Alert.alert(
          'Browser Not Found',
          `${browser.name} is not installed. Opening in default browser instead.`,
          [
            { text: 'Download', onPress: () => Linking.openURL(browser.downloadUrl || '') },
            { text: 'OK' }
          ]
        );
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to open URL in browser');
    }
  };

  const openInDefaultBrowser = async () => {
    if (selectedUrl.trim()) {
      let formattedUrl = selectedUrl;
      if (!selectedUrl.startsWith('http://') && !selectedUrl.startsWith('https://')) {
        formattedUrl = `https://${selectedUrl}`;
      }
      await Linking.openURL(formattedUrl);
    } else {
      Alert.alert('Enter URL', 'Please enter a URL to open');
    }
  };

  const styles = StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: isDark ? '#1A1A1A' : '#F5F5F5',
    },
    header: {
      padding: 20,
      paddingTop: 60,
      backgroundColor: isDark ? '#2A2A2A' : '#FFFFFF',
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#333' : '#E5E5E5',
    },
    title: {
      fontSize: 28,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 8,
    },
    subtitle: {
      fontSize: 16,
      color: isDark ? '#B0B0B0' : '#666666',
    },
    urlInputContainer: {
      margin: 20,
      backgroundColor: isDark ? '#2A2A2A' : '#FFFFFF',
      borderRadius: 12,
      padding: 16,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
    },
    urlInput: {
      fontSize: 16,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#444' : '#DDD',
      paddingBottom: 8,
      marginBottom: 12,
    },
    defaultBrowserButton: {
      backgroundColor: '#3154A5',
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    defaultBrowserText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
      marginLeft: 8,
    },
    browsersGrid: {
      padding: 20,
    },
    gridTitle: {
      fontSize: 20,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 16,
    },
    browserCard: {
      backgroundColor: isDark ? '#2A2A2A' : '#FFFFFF',
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
      flexDirection: 'row',
      alignItems: 'center',
    },
    browserIcon: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: isDark ? '#333' : '#F0F0F0',
      justifyContent: 'center',
      alignItems: 'center',
      marginRight: 16,
    },
    browserInfo: {
      flex: 1,
    },
    browserName: {
      fontSize: 18,
      fontWeight: '600',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 4,
    },
    browserDescription: {
      fontSize: 14,
      color: isDark ? '#B0B0B0' : '#666666',
      marginBottom: 8,
    },
    browserButton: {
      backgroundColor: isDark ? '#333' : '#F0F0F0',
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 6,
    },
    browserButtonText: {
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      fontSize: 14,
      fontWeight: '500',
    },
    quickActions: {
      padding: 20,
      paddingTop: 0,
    },
    quickActionsTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 12,
    },
    quickActionButton: {
      backgroundColor: isDark ? '#2A2A2A' : '#FFFFFF',
      padding: 12,
      borderRadius: 8,
      marginBottom: 8,
      flexDirection: 'row',
      alignItems: 'center',
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
    },
    quickActionText: {
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      fontSize: 16,
      marginLeft: 12,
    },
  });

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Web Browser</Text>
        <Text style={styles.subtitle}>Choose your preferred browser to explore the web</Text>
      </View>

      <View style={styles.urlInputContainer}>
        <Text style={styles.urlInput}>Enter URL:</Text>
        <TextInput
          style={styles.urlInput}
          placeholder="https://example.com"
          placeholderTextColor={isDark ? '#666' : '#999'}
          value={selectedUrl}
          onChangeText={setSelectedUrl}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
        />
        <TouchableOpacity style={styles.defaultBrowserButton} onPress={openInDefaultBrowser}>
          <Ionicons name="globe" size={20} color="#FFFFFF" />
          <Text style={styles.defaultBrowserText}>Open in Default Browser</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.browsersGrid}>
        <Text style={styles.gridTitle}>Select Browser</Text>
        {browsers.map((browser) => (
          <TouchableOpacity
            key={browser.id}
            style={styles.browserCard}
            onPress={() => handleBrowserSelect(browser)}
          >
            <View style={[styles.browserIcon, { backgroundColor: browser.color }]}>
              <Ionicons name={browser.icon} size={24} color="#FFFFFF" />
            </View>
            <View style={styles.browserInfo}>
              <Text style={styles.browserName}>{browser.name}</Text>
              <Text style={styles.browserDescription}>{browser.description}</Text>
            </View>
            <TouchableOpacity style={styles.browserButton}>
              <Text style={styles.browserButtonText}>Open</Text>
            </TouchableOpacity>
          </TouchableOpacity>
        ))}
      </View>

      <View style={styles.quickActions}>
        <Text style={styles.quickActionsTitle}>Quick Actions</Text>
        
        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => setSelectedUrl('https://www.google.com')}
        >
          <Ionicons name="search" size={20} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          <Text style={styles.quickActionText}>Google Search</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => setSelectedUrl('https://www.github.com')}
        >
          <Ionicons name="logo-github" size={20} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          <Text style={styles.quickActionText}>GitHub</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => setSelectedUrl('https://www.stackoverflow.com')}
        >
          <Ionicons name="code-slash" size={20} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          <Text style={styles.quickActionText}>Stack Overflow</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => setSelectedUrl('https://www.youtube.com')}
        >
          <Ionicons name="logo-youtube" size={20} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          <Text style={styles.quickActionText}>YouTube</Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={styles.quickActionButton}
          onPress={() => setSelectedUrl('https://www.reddit.com')}
        >
          <Ionicons name="logo-reddit" size={20} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          <Text style={styles.quickActionText}>Reddit</Text>
        </TouchableOpacity>

        {/* Hosting Providers with Context Menu */}
        <Text style={[styles.quickActionsTitle, { marginTop: 16, fontSize: 16 }]}>Hosting Providers</Text>
        <Text style={[styles.quickActionText, { fontSize: 12, opacity: 0.7, marginBottom: 8 }]}>
          Right-click (web) or long-press (mobile) to access Iagon features
        </Text>

        <LinkContextMenu url="https://www.wix.com">
          <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={() => setSelectedUrl('https://www.wix.com')}
          >
            <Ionicons name="globe" size={20} color="#0C7ABF" />
            <Text style={styles.quickActionText}>Wix</Text>
          </TouchableOpacity>
        </LinkContextMenu>

        <LinkContextMenu url="https://squareup.com">
          <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={() => setSelectedUrl('https://squareup.com')}
          >
            <Ionicons name="square" size={20} color="#000000" />
            <Text style={styles.quickActionText}>Square</Text>
          </TouchableOpacity>
        </LinkContextMenu>

        <LinkContextMenu url="https://www.iagon.com">
          <TouchableOpacity 
            style={styles.quickActionButton}
            onPress={() => setSelectedUrl('https://www.iagon.com')}
          >
            <Ionicons name="cloud" size={20} color="#4A90E2" />
            <Text style={styles.quickActionText}>Iagon</Text>
          </TouchableOpacity>
        </LinkContextMenu>
      </View>
    </ScrollView>
  );
};

export default WebScreen;
