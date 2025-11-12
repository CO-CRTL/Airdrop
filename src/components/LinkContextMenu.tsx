/**
 * LinkContextMenu - Right-click context menu for links
 * Utilizes Iagon's amazing decentralized cloud technology
 * Works on web (right-click) and mobile (long-press)
 */

import React, { useState, useRef, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  Platform,
  Pressable,
  Linking,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import HostingService from '../services/HostingService';
import IagonAuthService from '../services/IagonAuthService';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface LinkContextMenuProps {
  url: string;
  children: React.ReactNode;
  onLinkOpen?: (url: string) => void;
}

interface ContextMenuPosition {
  x: number;
  y: number;
}

const LinkContextMenu: React.FC<LinkContextMenuProps> = ({
  url,
  children,
  onLinkOpen,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const isDark = theme === 'dark';
  const hostingService = HostingService.getInstance();
  const iagonAuthService = IagonAuthService.getInstance();
  
  const [showMenu, setShowMenu] = useState(false);
  const [menuPosition, setMenuPosition] = useState<ContextMenuPosition>({ x: 0, y: 0 });
  const [isIagonConnected, setIsIagonConnected] = useState(false);
  const containerRef = useRef<View>(null);

  const isHostingProvider = hostingService.isHostingProviderUrl(url);
  const hostingProvider = hostingService.getHostingProvider(url);
  const isIagon = hostingProvider?.id === 'iagon';
  const isSquare = hostingProvider?.id === 'square';

  // Check if Iagon is connected
  useEffect(() => {
    const checkIagonConnection = async () => {
      try {
        const iagonKey = await AsyncStorage.getItem('ai_key_iagon');
        const iagonConnected = await AsyncStorage.getItem('oauth_iagon_connected');
        setIsIagonConnected(!!(iagonKey || iagonConnected === 'true'));
      } catch (error) {
        console.error('Error checking Iagon connection:', error);
      }
    };
    checkIagonConnection();
  }, []);

  // Handle right-click on web
  const handleContextMenu = (e: any) => {
    if (Platform.OS === 'web') {
      e.preventDefault();
      e.stopPropagation();
      
      // Get mouse position from event
      const x = (e.nativeEvent?.clientX ?? e.clientX ?? 0) as number;
      const y = (e.nativeEvent?.clientY ?? e.clientY ?? 0) as number;
      
      setMenuPosition({ x, y });
      setShowMenu(true);
    }
  };

  // Handle long-press on mobile
  const handleLongPress = () => {
    if (Platform.OS !== 'web') {
      // For mobile, show menu at center of screen
      setMenuPosition({ x: 0, y: 0 });
      setShowMenu(true);
    }
  };

  // Close menu when clicking outside
  useEffect(() => {
    if (showMenu && Platform.OS === 'web') {
      const handleClickOutside = () => {
        setShowMenu(false);
      };
      
      document.addEventListener('click', handleClickOutside);
      return () => {
        document.removeEventListener('click', handleClickOutside);
      };
    }
  }, [showMenu]);

  const handleOpenLink = async () => {
    setShowMenu(false);
    
    if (onLinkOpen) {
      onLinkOpen(url);
    } else {
      await Linking.openURL(url);
    }
  };

  const handleOpenInNewTab = () => {
    setShowMenu(false);
    if (Platform.OS === 'web' && typeof window !== 'undefined') {
      window.open(url, '_blank', 'noopener,noreferrer');
    } else {
      Linking.openURL(url);
    }
  };

  const handleConnectIagon = async () => {
    setShowMenu(false);
    // Navigate to settings or show Iagon connection modal
    Alert.alert(
      'Connect to Iagon',
      'To connect to Iagon, go to Settings > AI Providers and add your Iagon Node API Key.',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Go to Settings', onPress: () => {
          // You can navigate to settings screen here
          Linking.openURL('https://www.iagon.com/docs/api');
        }}
      ]
    );
  };

  const handleOpenIagonDashboard = () => {
    setShowMenu(false);
    Linking.openURL('https://app.iagon.com/dashboard');
  };

  const handleOpenIagonStorage = () => {
    setShowMenu(false);
    Linking.openURL('https://app.iagon.com/storage');
  };

  const handleOpenIagonCompute = () => {
    setShowMenu(false);
    Linking.openURL('https://app.iagon.com/compute');
  };

  const handleOpenIagonSocial = () => {
    setShowMenu(false);
    Linking.openURL('https://app.iagon.com/social');
  };

  const styles = StyleSheet.create({
    container: {
      position: 'relative',
    },
    menu: {
      position: 'absolute',
      backgroundColor: isDark ? '#2A2A2A' : '#FFFFFF',
      borderRadius: 8,
      padding: 8,
      minWidth: 200,
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
      elevation: 5,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
      zIndex: 1000,
      ...(Platform.OS === 'web' ? {
        left: menuPosition.x,
        top: menuPosition.y,
      } : {
        alignSelf: 'center',
        marginTop: '50%',
      }),
    },
    menuItem: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 6,
      marginBottom: 4,
    },
    menuItemText: {
      fontSize: 14,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginLeft: 12,
    },
    menuItemTextSpecial: {
      fontSize: 14,
      color: '#4A90E2',
      marginLeft: 12,
      fontWeight: '600',
    },
    divider: {
      height: 1,
      backgroundColor: isDark ? '#333' : '#E5E5E5',
      marginVertical: 4,
    },
    modalOverlay: {
      flex: 1,
      backgroundColor: 'rgba(0, 0, 0, 0.5)',
      justifyContent: 'center',
      alignItems: 'center',
    },
    modalMenu: {
      backgroundColor: isDark ? '#2A2A2A' : '#FFFFFF',
      borderRadius: 12,
      padding: 16,
      minWidth: 280,
      maxWidth: '90%',
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
    },
    modalTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 12,
    },
  });

  const menuContent = (
    <View style={Platform.OS === 'web' ? styles.menu : styles.modalMenu}>
      {isSquare && (
        <>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={handleOpenLink}
          >
            <Ionicons name="square" size={20} color="#000000" />
            <Text style={styles.menuItemTextSpecial}>Square Website Builder</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={styles.menuItem}
            onPress={() => {
              setShowMenu(false);
              Linking.openURL('https://squareup.com/us/en/online-store');
            }}
          >
            <Ionicons name="storefront-outline" size={20} color="#000000" />
            <Text style={styles.menuItemTextSpecial}>Online Store</Text>
          </TouchableOpacity>
          <View style={styles.divider} />
        </>
      )}
      {isIagon && (
        <>
          {!isIagonConnected && (
            <>
              <TouchableOpacity
                style={styles.menuItem}
                onPress={handleConnectIagon}
              >
                <Ionicons name="link-outline" size={20} color="#4A90E2" />
                <Text style={styles.menuItemTextSpecial}>
                  Connect to Iagon
                </Text>
              </TouchableOpacity>
              <View style={styles.divider} />
            </>
          )}
          
          <TouchableOpacity
            style={styles.menuItem}
            onPress={handleOpenIagonDashboard}
          >
            <Ionicons name="grid-outline" size={20} color="#4A90E2" />
            <Text style={styles.menuItemTextSpecial}>Iagon Dashboard</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={handleOpenIagonStorage}
          >
            <Ionicons name="cloud-outline" size={20} color="#4A90E2" />
            <Text style={styles.menuItemTextSpecial}>Decentralized Storage</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.menuItem}
            onPress={handleOpenIagonCompute}
          >
            <Ionicons name="server-outline" size={20} color="#4A90E2" />
            <Text style={styles.menuItemTextSpecial}>Cloud Compute</Text>
          </TouchableOpacity>

          {isIagonConnected && (
            <TouchableOpacity
              style={styles.menuItem}
              onPress={handleOpenIagonSocial}
            >
              <Ionicons name="people-outline" size={20} color="#4A90E2" />
              <Text style={styles.menuItemTextSpecial}>Social Platform</Text>
            </TouchableOpacity>
          )}

          <View style={styles.divider} />
        </>
      )}
      
      <TouchableOpacity
        style={styles.menuItem}
        onPress={handleOpenLink}
      >
        <Ionicons 
          name="open-outline" 
          size={20} 
          color={isDark ? '#FFFFFF' : '#1A1A1A'} 
        />
        <Text style={styles.menuItemText}>Open Link</Text>
      </TouchableOpacity>

      {Platform.OS === 'web' && (
        <TouchableOpacity
          style={styles.menuItem}
          onPress={handleOpenInNewTab}
        >
          <Ionicons 
            name="open-outline" 
            size={20} 
            color={isDark ? '#FFFFFF' : '#1A1A1A'} 
          />
          <Text style={styles.menuItemText}>Open in New Tab</Text>
        </TouchableOpacity>
      )}

      {isHostingProvider && hostingProvider && (
        <>
          <View style={styles.divider} />
          <View style={[styles.menuItem, { paddingVertical: 8 }]}>
            <Text style={[styles.menuItemText, { fontSize: 12, opacity: 0.7 }]}>
              {hostingProvider.description}
            </Text>
          </View>
        </>
      )}
    </View>
  );

  if (Platform.OS === 'web') {
    return (
      <View
        ref={containerRef}
        style={styles.container}
        // @ts-ignore - onContextMenu is a web-specific prop
        onContextMenu={handleContextMenu}
      >
        {children}
        {showMenu && (
          <View style={styles.menu}>
            {menuContent}
          </View>
        )}
      </View>
    );
  } else {
    // Mobile: Use Modal for long-press
    return (
      <Pressable
        onLongPress={handleLongPress}
        style={styles.container}
      >
        {children}
        <Modal
          visible={showMenu}
          transparent
          animationType="fade"
          onRequestClose={() => setShowMenu(false)}
        >
          <Pressable
            style={styles.modalOverlay}
            onPress={() => setShowMenu(false)}
          >
            <View style={styles.modalMenu}>
              {isSquare && (
                <>
                  <Text style={styles.modalTitle}>
                    Square - Business Websites
                  </Text>
                  <TouchableOpacity
                    style={styles.menuItem}
                    onPress={handleOpenLink}
                  >
                    <Ionicons name="square" size={20} color="#000000" />
                    <Text style={styles.menuItemTextSpecial}>Website Builder</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.menuItem}
                    onPress={() => {
                      setShowMenu(false);
                      Linking.openURL('https://squareup.com/us/en/online-store');
                    }}
                  >
                    <Ionicons name="storefront-outline" size={20} color="#000000" />
                    <Text style={styles.menuItemTextSpecial}>Online Store</Text>
                  </TouchableOpacity>
                  <View style={styles.divider} />
                </>
              )}
              {isIagon && (
                <>
                  <Text style={styles.modalTitle}>
                    Iagon - Decentralized Cloud
                  </Text>
                  {!isIagonConnected && (
                    <>
                      <TouchableOpacity
                        style={styles.menuItem}
                        onPress={handleConnectIagon}
                      >
                        <Ionicons name="link-outline" size={20} color="#4A90E2" />
                        <Text style={styles.menuItemTextSpecial}>
                          Connect to Iagon
                        </Text>
                      </TouchableOpacity>
                      <View style={styles.divider} />
                    </>
                  )}
                  
                  <TouchableOpacity
                    style={styles.menuItem}
                    onPress={handleOpenIagonDashboard}
                  >
                    <Ionicons name="grid-outline" size={20} color="#4A90E2" />
                    <Text style={styles.menuItemTextSpecial}>Dashboard</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.menuItem}
                    onPress={handleOpenIagonStorage}
                  >
                    <Ionicons name="cloud-outline" size={20} color="#4A90E2" />
                    <Text style={styles.menuItemTextSpecial}>Storage</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.menuItem}
                    onPress={handleOpenIagonCompute}
                  >
                    <Ionicons name="server-outline" size={20} color="#4A90E2" />
                    <Text style={styles.menuItemTextSpecial}>Compute</Text>
                  </TouchableOpacity>

                  {isIagonConnected && (
                    <TouchableOpacity
                      style={styles.menuItem}
                      onPress={handleOpenIagonSocial}
                    >
                      <Ionicons name="people-outline" size={20} color="#4A90E2" />
                      <Text style={styles.menuItemTextSpecial}>Social</Text>
                    </TouchableOpacity>
                  )}

                  <View style={styles.divider} />
                </>
              )}
              
              <TouchableOpacity
                style={styles.menuItem}
                onPress={handleOpenLink}
              >
                <Ionicons 
                  name="open-outline" 
                  size={20} 
                  color={isDark ? '#FFFFFF' : '#1A1A1A'} 
                />
                <Text style={styles.menuItemText}>Open Link</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.menuItem}
                onPress={() => setShowMenu(false)}
              >
                <Ionicons 
                  name="close-outline" 
                  size={20} 
                  color={isDark ? '#FFFFFF' : '#1A1A1A'} 
                />
                <Text style={styles.menuItemText}>Cancel</Text>
              </TouchableOpacity>
            </View>
          </Pressable>
        </Modal>
      </Pressable>
    );
  }
};

export default LinkContextMenu;

