import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView, TextInput, Alert, ActivityIndicator } from 'react-native';
import * as Linking from 'expo-linking';
import { Ionicons } from '@expo/vector-icons';
import navigationDefault from '@react-navigation/native';
import { useAuth } from '../context/UnifiedAuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useTheme } from '../context/ThemeContext';
import AuthenticationService from '../services/AuthenticationService';
import BlockfrostService from '../services/BlockfrostService';
import WalletConnectionModal from './WalletConnectionModal';
import CoinGeckoService from '../services/CoinGeckoService';
import CoinbasePriceService from '../services/CoinbasePriceService';
import FriendsService from '../services/FriendsService';
import PersonalCalendarService from '../services/PersonalCalendarService';
import SocialLinksService from '../services/SocialLinksService';
import SpendingPasswordService from '../services/SpendingPasswordService';
import SeedPhraseExportService from '../services/SeedPhraseExportService';
import OAuthConnectionsPage from './OAuthConnectionsPage';
import OAuthHeaderDropdown from './OAuthHeaderDropdown';
import OAuthService from '../services/OAuthService';
import RecoveryModal from './RecoveryModal';
import ClaudeHelpChatModal from './ClaudeHelpChatModal';
import CurrencyService from '../services/CurrencyService';
import CurrencySelectorModal from './CurrencySelectorModal';
import CurrencyCyclingService from '../services/CurrencyCyclingService';
import NotificationsModal from './NotificationsModal';
import ParentalGuidanceModal from './ParentalGuidanceModal';
import EnhancedDriveModal from './EnhancedDriveModal';
import ContentPreferencesModal from './ContentPreferencesModal';
import BackgroundPlaybackSettingsModal from './BackgroundPlaybackSettingsModal';
import QuickActionsSettings from './settings/QuickActionsSettings';
import AdvancedOverlaySettings from './settings/AdvancedOverlaySettings';
import NotificationBell from './notifications/NotificationBell';
import MuseumDonationModal from './museum/MuseumDonationModal';
import CommandModal from './CommandModal';
import NetInfo, { NetInfoState, NetInfoStateType } from '@react-native-community/netinfo';

interface Bond {
  id: string;
  name: string;
  avatar?: string;
  isOnline?: boolean;
  isActive?: boolean;
  bondStrength?: number;
}

interface AppHeaderProps {
  userPYBalance?: number;
  showBackButton?: boolean;
  title?: string;
  onSettingsPress?: () => void;
  showSettings?: boolean;
  showFriendsChip?: boolean;
}

const AppHeader: React.FC<AppHeaderProps> = ({
  userPYBalance,
  showBackButton = false,
  title,
  onSettingsPress,
  showSettings = false,
  showFriendsChip = false,
}) => {
  const navigation = (navigationDefault as any).useNavigation?.() ?? { navigate: () => {}, goBack: () => {} };
  const { isAuthenticated, user } = useAuth();
  const { theme, themeMode, setTheme, overlaySettings, setOverlayType, setOverlayColorPalette } = useTheme();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showWalletConnectionModal, setShowWalletConnectionModal] = useState(false);
  const [showFriendsModal, setShowFriendsModal] = useState(false);
  const [showBondsModal, setShowBondsModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showAddBondModal, setShowAddBondModal] = useState(false);
  const [showOAuthConnectionsModal, setShowOAuthConnectionsModal] = useState(false);
  const [showOAuthDropdown, setShowOAuthDropdown] = useState(false);
  const [showDeveloperModal, setShowDeveloperModal] = useState(false);
  const [showRecoverModal, setShowRecoverModal] = useState(false);
  const [showDisconnectModal, setShowDisconnectModal] = useState(false);
  const [showClaudeHelpModal, setShowClaudeHelpModal] = useState(false);
  const [showCurrencyModal, setShowCurrencyModal] = useState(false);
  const [showNotificationsModal, setShowNotificationsModal] = useState(false);
  const [showParentalGuidance, setShowParentalGuidance] = useState(false);
  const [showDriveModal, setShowDriveModal] = useState(false);
  const [showContentPreferencesModal, setShowContentPreferencesModal] = useState(false);
  const [showBackgroundPlaybackSettings, setShowBackgroundPlaybackSettings] = useState(false);
  const [showQuickActionsSettings, setShowQuickActionsSettings] = useState(false);
  const [showCommandModal, setShowCommandModal] = useState(false);
  const [showLanguageSelector, setShowLanguageSelector] = useState(false);
  const [showHostingModal, setShowHostingModal] = useState(false);
  const [showAdvancedOverlaySettings, setShowAdvancedOverlaySettings] = useState(false);
  const [showMuseumDonationModal, setShowMuseumDonationModal] = useState(false);
  const { currentLanguage, setLanguage, getAvailableLanguages } = useLanguage();
  const [pendingWalletId, setPendingWalletId] = useState<string | null>(null);
  const [epochNumber, setEpochNumber] = useState<number | null>(null);
  const [epochProgress, setEpochProgress] = useState(0);
  const [networkLatency, setNetworkLatency] = useState<number | null>(null);
  const [latencyStatus, setLatencyStatus] = useState<'good' | 'medium' | 'poor'>('good');

  // Handle spending password change
  const handleSpendingPasswordChange = async () => {
    // Password change functionality (phishing protection removed)
    console.log('Spending password change requested');
  };
  const [bonds, setBonds] = useState<Bond[]>([]);
  const [bondsLoading, setBondsLoading] = useState(false);
  const [friendsWithBirthdays, setFriendsWithBirthdays] = useState<Set<string>>(new Set());
  const personalCalendarService = PersonalCalendarService.getInstance();
  
  // Currency state
  const [currencyPreference, setCurrencyPreference] = useState(() => {
    const currencyService = CurrencyService.getInstance();
    currencyService.loadUserPreference();
    return currencyService.getUserPreference();
  });
  const [conversionRate, setConversionRate] = useState(2.0); // Default ADA rate
  const [loadingRate, setLoadingRate] = useState(false);
  
  // Currency cycling state
  const [currencyCyclingService] = useState(() => CurrencyCyclingService.getInstance());
  const [currentCurrencyDisplay, setCurrentCurrencyDisplay] = useState('₳1 = $0.50');
  const [isCurrencyCycling, setIsCurrencyCycling] = useState(false);
  const [newBondUsername, setNewBondUsername] = useState('');
  const [friends, setFriends] = useState<Bond[]>([]);
  const [skipAdsEnabled, setSkipAdsEnabled] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [adaPrice, setAdaPrice] = useState<number>(0);
  const [loadingPrice, setLoadingPrice] = useState(false);
  const [socialLinks, setSocialLinks] = useState<{
    discord?: string;
    telegram?: string;
    twitter?: string;
  }>({});
  const [connectedOAuthProviders, setConnectedOAuthProviders] = useState<string[]>([]);
  const [totalOAuthProviders] = useState(4); // Google, Discord, Twitter, GitHub
  const [showWalletAddress, setShowWalletAddress] = useState(true);

  // Measure network latency - live from device/host connection
  useEffect(() => {
    let isMounted = true;

    const updateConnectionInfo = async (state?: NetInfoState) => {
      if (!isMounted) return;

      try {
        setIsNetworkLoading(true);
        // Get current network state if not provided
        const netInfo = state || await NetInfo.fetch();
        
        if (!netInfo.isConnected) {
          setNetworkLatency(null);
          setIsNetworkLoading(false);
          return;
        }

        // For web platforms, use navigator.connection API for real connection metrics
        if (typeof navigator !== 'undefined' && 'connection' in navigator) {
          const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
          
          if (connection) {
            // RTT (Round Trip Time) is the actual latency from device
            const rtt = connection.rtt || 0;
            
            // Downlink is estimated bandwidth in Mbps
            const downlink = connection.downlink || 0;
            
            // Effective type (4g, 3g, etc.)
            const effectiveType = connection.effectiveType || 'unknown';
            
            // Use RTT if available, otherwise estimate from effectiveType
            let latency: number | null = null;
            
            if (rtt > 0) {
              latency = rtt;
            } else {
              // Estimate from effectiveType
              const typeLatency: { [key: string]: number } = {
                'slow-2g': 3000,
                '2g': 2000,
                '3g': 1000,
                '4g': 200,
              };
              latency = typeLatency[effectiveType] || 500;
            }
            
            // Convert downlink to display format
            if (latency !== null) {
              setNetworkLatency(latency);
              
              // Determine status based on latency and bandwidth
              if (latency < 200 && downlink > 1) {
                setLatencyStatus('good');
              } else if (latency < 500 && downlink > 0.5) {
                setLatencyStatus('medium');
              } else {
                setLatencyStatus('poor');
              }
            }
            
            setIsNetworkLoading(false);
            return;
          }
        }

        // For React Native platforms, use NetInfo details
        // Some platforms provide signal strength or connection quality
        if (netInfo.details) {
          const details = netInfo.details as any;
          
          // For cellular connections, estimate from type
          let estimatedLatency: number | null = null;
          
          if (netInfo.type === 'wifi') {
            // WiFi typically has low latency
            estimatedLatency = 50; // Fast WiFi
            setLatencyStatus('good');
          } else if (netInfo.type === 'cellular') {
            // Estimate based on cellular generation if available
            const cellularGeneration = details.cellularGeneration || 'unknown';
            
            const cellularLatency: { [key: string]: number } = {
              '5g': 100,
              '4g': 200,
              '3g': 500,
              '2g': 2000,
            };
            
            estimatedLatency = cellularLatency[cellularGeneration] || 300;
            
            if (estimatedLatency < 200) {
              setLatencyStatus('good');
            } else if (estimatedLatency < 500) {
              setLatencyStatus('medium');
            } else {
              setLatencyStatus('poor');
            }
          } else {
            estimatedLatency = 500;
            setLatencyStatus('medium');
          }
          
          if (estimatedLatency !== null) {
            setNetworkLatency(estimatedLatency);
          }
          setIsNetworkLoading(false);
        } else {
          // Fallback: estimate from connection type
          const typeLatency: { [key: string]: number } = {
            'wifi': 50,
            'cellular': 300,
            'ethernet': 10,
            'bluetooth': 200,
            'wimax': 150,
            'none': 0,
          };
          
          const estimatedLatency = typeLatency[netInfo.type as NetInfoStateType] || 500;
          setNetworkLatency(estimatedLatency);
          
          if (estimatedLatency < 200) {
            setLatencyStatus('good');
          } else if (estimatedLatency < 500) {
            setLatencyStatus('medium');
          } else {
            setLatencyStatus('poor');
          }
          setIsNetworkLoading(false);
        }
      } catch (error) {
        console.error('Error getting network info:', error);
        setNetworkLatency(null);
        setIsNetworkLoading(false);
      }
    };

    // Initial fetch
    updateConnectionInfo();

    // Subscribe to network state changes - this gives us LIVE updates
    const unsubscribe = NetInfo.addEventListener(state => {
      if (isMounted) {
        updateConnectionInfo(state);
      }
    });

    // For web platforms, also listen to connection changes
    if (typeof navigator !== 'undefined' && 'connection' in navigator) {
      const connection = (navigator as any).connection || (navigator as any).mozConnection || (navigator as any).webkitConnection;
      
      if (connection && connection.addEventListener) {
        const handleConnectionChange = () => {
          if (isMounted) {
            updateConnectionInfo();
          }
        };
        
        connection.addEventListener('change', handleConnectionChange);
        
        return () => {
          unsubscribe();
          if (connection.removeEventListener) {
            connection.removeEventListener('change', handleConnectionChange);
          }
        };
      }
    }

    return () => {
      isMounted = false;
      unsubscribe();
    };
  }, []);

  // Load currency rates and preferences
  useEffect(() => {
    const loadCurrencyData = async () => {
      try {
        setLoadingRate(true);
        const currencyService = CurrencyService.getInstance();
        
        // Load conversion rate for display currency
        const rate = await currencyService.getExchangeRate(currencyPreference.conversionCurrency);
        setConversionRate(rate);
        
        // Load ADA price - Coinbase primary, CoinGecko fallback
        try {
          const coinbaseService = CoinbasePriceService.getInstance();
          const adaPrice = await coinbaseService.getTokenPrice('ADA');
          setAdaPrice(adaPrice.price);
        } catch (coinbaseError) {
          console.log('Coinbase price failed, using CoinGecko fallback:', coinbaseError);
          // Fallback to CoinGecko
          const gecko = CoinGeckoService.getInstance();
          const ada = await gecko.getCoinDetails('cardano');
          const marketData = ada?.market_data;
          const price = marketData?.current_price?.usd ?? 0;
          setAdaPrice(typeof price === 'number' ? price : 0);
        }
      } catch (error) {
        console.error('Error loading currency data:', error);
        setConversionRate(2.0); // Fallback rate
        setAdaPrice(0.50); // Fallback price
      } finally {
        setLoadingRate(false);
      }
    };

    loadCurrencyData();
    // Refresh rates every 30 seconds
    const interval = setInterval(loadCurrencyData, 30000);
    return () => clearInterval(interval);
  }, [currencyPreference.conversionCurrency]);

  // Currency cycling effect
  useEffect(() => {
    const updateCurrencyDisplay = async () => {
      try {
        const display = await currencyCyclingService.getCurrentDisplay();
        setCurrentCurrencyDisplay(display);
      } catch (error) {
        console.error('Error updating currency display:', error);
        setCurrentCurrencyDisplay('₳1 = $0.50');
      }
    };

    // Start currency cycling
    currencyCyclingService.startCycling();
    setIsCurrencyCycling(true);

    // Update display every 10 seconds to match language cycling
    const updateInterval = setInterval(updateCurrencyDisplay, 10000);
    
    // Initial update
    updateCurrencyDisplay();

    return () => {
      currencyCyclingService.stopCycling();
      setIsCurrencyCycling(false);
      clearInterval(updateInterval);
    };
  }, [currencyCyclingService]);

  // Load social links
  useEffect(() => {
    const loadSocialLinks = async () => {
      try {
        const socialService = SocialLinksService.getInstance();
        await socialService.loadCachedData();
        
        // Load social links for main platform (ADA as primary)
        const adaLinks = await socialService.getSocialLinks('ADA');
        
        const links: { discord?: string; telegram?: string; twitter?: string } = {};
        adaLinks.forEach(link => {
          switch (link.platform) {
            case 'discord':
              links.discord = link.url;
              break;
            case 'telegram':
              links.telegram = link.url;
              break;
            case 'twitter':
              links.twitter = link.url;
              break;
          }
        });
        
        setSocialLinks(links);
      } catch (error) {
        console.error('Error loading social links:', error);
        // Fallback to default links
        setSocialLinks({
          discord: 'https://discord.gg/your-discord-server',
          telegram: 'https://t.me/your-telegram-group',
          twitter: 'https://twitter.com/your-twitter'
        });
      }
    };

    loadSocialLinks();
  }, []);

  // Load OAuth providers
  useEffect(() => {
    const loadOAuthProviders = async () => {
      try {
        const oauthService = OAuthService.getInstance();
        // Mock implementation - replace with actual method when available
        const providers = await (oauthService as any).getConnectedProviders?.() || [];
        setConnectedOAuthProviders(providers);
      } catch (error) {
        console.error('Error loading OAuth providers:', error);
        setConnectedOAuthProviders([]);
      }
    };

    if (isAuthenticated) {
      loadOAuthProviders();
    }
  }, [isAuthenticated]);

  // Removed epoch countdown; rewards settle at 00:00 UTC

  const handleWalletConnectionSuccess = () => {
    setShowWalletConnectionModal(false);
    setShowLoginModal(false);
    // The authentication context will automatically update
    // and the user will be able to access mining features
    try {
      // After successful login/connection, navigate to Wallet (Profile)
      navigation.navigate('Wallet' as never);
    } catch {}
  };

  const handleOAuthConnect = (provider: 'google' | 'apple') => {
    setShowWalletConnectionModal(false);
    setShowLoginModal(false);
    // OAuth wallet creation is handled by the modal
    // The authentication context will automatically update
  };


  const handleAirdropPress = () => {
    navigation.navigate('Dispenser' as never);
  };

  const handleCOBalancePress = () => {
    navigation.navigate('Wallet' as never);
  };

  const handleBackPress = () => {
    navigation.goBack();
  };

  const checkFriendsBirthdays = async () => {
    if (!user?.userId || bonds.length === 0) return;
    
    try {
      const events = await personalCalendarService.getEvents(user.userId);
      const birthdaySet = new Set<string>();
      
      bonds.forEach(bond => {
        const hasBirthday = events.some(
          e => e.eventType === 'birthday' && 
          (e.personName === bond.name || e.personId === bond.id)
        );
        if (hasBirthday) {
          birthdaySet.add(bond.id);
        }
      });
      
      setFriendsWithBirthdays(birthdaySet);
    } catch (error) {
      console.error('Error checking friends birthdays:', error);
    }
  };

  const loadBonds = async () => {
    if (!isAuthenticated) return;
    setBondsLoading(true);
    try {
      // TODO: Implement bonds loading when MiningComponentsService is available
      setBonds([]);
    } catch (error) {
      console.error('Error loading bonds:', error);
    } finally {
      setBondsLoading(false);
    }
  };

  // Check birthdays when bonds change
  useEffect(() => {
    if (bonds.length > 0 && user?.userId) {
      checkFriendsBirthdays();
    }
  }, [bonds, user?.userId]);

  const handleAddBond = async () => {
    if (!newBondUsername.trim()) return;
    
    try {
      // TODO: Implement bond adding when MiningComponentsService is available
      setNewBondUsername('');
      setShowAddBondModal(false);
      await loadBonds();
    } catch (error) {
      console.error('Error adding bond:', error);
    }
  };

  const handleRemoveBond = async (bondId: string) => {
    try {
      // TODO: Implement bond removal when MiningComponentsService is available
      await loadBonds();
    } catch (error) {
      console.error('Error removing bond:', error);
    }
  };

  const handleBondsModalOpen = () => {
    setShowBondsModal(true);
    if (isAuthenticated) {
      loadBonds();
    }
  };

  const handleFriendsModalOpen = () => {
    setShowFriendsModal(true);
    if (isAuthenticated) {
      loadBonds(); // Load friends data
      setFriends(bonds); // Set friends to bonds for now
    }
  };

  const handleDisconnect = async () => {
    try {
      // Clear authentication state - using context logout
      // Note: This would need to be implemented in the auth context
      console.log('Disconnecting wallet...');
      
      // Close modals
      setShowDisconnectModal(false);
      setShowFriendsModal(false);
      
      // Navigate to home or login screen
      navigation.navigate('Home' as never);
    } catch (error) {
      console.error('Error disconnecting wallet:', error);
      Alert.alert('Error', 'Failed to disconnect wallet. Please try again.');
    }
  };


  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        {/* Claude Search Bar Only */}
        {showBackButton && (
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </TouchableOpacity>
        )}
        <View style={styles.searchBar}>
          <Ionicons name="search" size={18} color="#6B7280" />
          <TextInput
            style={styles.searchInput}
            placeholder="Ask Claude anything..."
            placeholderTextColor="#9CA3AF"
            returnKeyType="search"
            onSubmitEditing={() => setShowClaudeHelpModal(true)}
          />
          <TouchableOpacity onPress={() => setShowClaudeHelpModal(true)}>
            <Ionicons name="sparkles-outline" size={18} color="#6B7280" />
          </TouchableOpacity>
        </View>
        {/* Network Latency Indicator - Clickable to show hosting info */}
        <TouchableOpacity
          onPress={() => setShowHostingModal(true)}
          activeOpacity={0.7}
        >
          {isNetworkLoading ? (
            <View style={[styles.latencyIndicator, styles.latencyLoading]}>
              <ActivityIndicator size="small" color="#6B7280" />
            </View>
          ) : networkLatency !== null ? (
            <View style={[
              styles.latencyIndicator,
              latencyStatus === 'good' && styles.latencyGood,
              latencyStatus === 'medium' && styles.latencyMedium,
              latencyStatus === 'poor' && styles.latencyPoor,
            ]}>
              <Ionicons 
                name="pulse" 
                size={14} 
                color={latencyStatus === 'good' ? '#10B981' : latencyStatus === 'medium' ? '#F59E0B' : '#EF4444'} 
              />
              <Text style={[
                styles.latencyText,
                latencyStatus === 'good' && styles.latencyTextGood,
                latencyStatus === 'medium' && styles.latencyTextMedium,
                latencyStatus === 'poor' && styles.latencyTextPoor,
              ]}>
                {networkLatency}ms
              </Text>
            </View>
          ) : (
            <View style={[styles.latencyIndicator, styles.latencyLoading]}>
              <Ionicons name="wifi-outline" size={14} color="#6B7280" />
              <Text style={styles.latencyTextLoading}>--ms</Text>
            </View>
          )}
        </TouchableOpacity>
        {isAuthenticated && user?.userId && (
          <TouchableOpacity
            onPress={() => setShowCommandModal(true)}
            style={styles.commandButton}
          >
            <Ionicons name="terminal-outline" size={20} color="#3154A5" />
          </TouchableOpacity>
        )}
        <NotificationBell userId={user?.userId || ''} />
      </View>

      {/* Wallet Connection Modal */}
      <Modal visible={showLoginModal} transparent animationType="fade" onRequestClose={() => setShowLoginModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>
              {isAuthenticated ? 'Wallet Connected' : 'Connect Wallet'}
            </Text>
            {isAuthenticated ? (
              <>
                <View style={styles.epochInfo}>
                  <Text style={styles.epochText}>Current Epoch: {epochNumber}</Text>
                  <View style={styles.epochProgressBar}>
                    <View style={[styles.epochProgressFill, { width: `${(1 - epochProgress) * 100}%` }]} />
                  </View>
                  <Text style={styles.epochSubtext}>
                    {Math.ceil(epochProgress * 5)} days remaining
                  </Text>
                </View>
                <TouchableOpacity 
                  onPress={() => setShowLoginModal(false)} 
                  style={styles.closeButton}
                >
                  <Text style={styles.closeText}>Close</Text>
                </TouchableOpacity>
              </>
            ) : (
              <>
                <Text style={styles.modalTitle}>Connect Your Wallet</Text>
                <Text style={styles.modalDescription}>
                  Choose your Cardano wallet to start mining CO tokens
                </Text>
                  <TouchableOpacity 
                  style={styles.walletConnectButton}
                  onPress={() => {
                    setShowLoginModal(false);
                    setShowWalletConnectionModal(true);
                  }}
                >
                  <Ionicons name="wallet-outline" size={20} color="#FFFFFF" />
                  <Text style={styles.walletConnectButtonText}>Select Wallet</Text>
                  </TouchableOpacity>
                <TouchableOpacity 
                  onPress={() => setShowLoginModal(false)} 
                  style={styles.closeButton}
                >
                  <Text style={styles.closeText}>Cancel</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>

        {/* Claude Help Chat Modal */}
        <ClaudeHelpChatModal
          visible={showClaudeHelpModal}
          onClose={() => setShowClaudeHelpModal(false)}
        />

        {/* Currency Selector Modal */}
        <CurrencySelectorModal
          visible={showCurrencyModal}
          onClose={() => setShowCurrencyModal(false)}
          onCurrencySelect={(currency) => {
            // Update currency preference
            const newPreference = CurrencyService.getInstance().getUserPreference();
            setCurrencyPreference(newPreference);
          }}
          currentPreference={currencyPreference}
        />

        {/* Notifications Modal (kept but unused in UI) */}
        <NotificationsModal
          visible={showNotificationsModal}
          onClose={() => setShowNotificationsModal(false)}
        />

        {/* Parental Guidance Modal */}
        <ParentalGuidanceModal
          visible={showParentalGuidance}
          onClose={() => setShowParentalGuidance(false)}
        />

        {/* Command Modal */}
        {user?.userId && (
          <CommandModal
            visible={showCommandModal}
            onClose={() => setShowCommandModal(false)}
            userId={user.userId}
          />
        )}

        {/* Hosting Info Modal */}
        <Modal
          visible={showHostingModal}
          transparent
          animationType="fade"
          onRequestClose={() => setShowHostingModal(false)}
        >
          <View style={styles.modalOverlay}>
            <View style={styles.hostingModalContent}>
              <View style={styles.hostingModalHeader}>
                <Ionicons name="server-outline" size={24} color="#3154A5" />
                <Text style={styles.hostingModalTitle}>Host Your Own Site</Text>
                <TouchableOpacity
                  onPress={() => setShowHostingModal(false)}
                  style={styles.hostingModalClose}
                >
                  <Ionicons name="close" size={24} color="#6B7280" />
                </TouchableOpacity>
              </View>
              
              <Text style={styles.hostingModalText}>
                Host your own Collab site{' '}
                <Text
                  style={styles.hostingModalLink}
                  onPress={() => {
                    setShowHostingModal(false);
                    try {
                      navigation.navigate('Developer' as never);
                    } catch (error) {
                      console.error('Error navigating to Developer:', error);
                    }
                  }}
                >
                  here
                </Text>
                ! Or ask the AI how to set your own Coindex up!
              </Text>
              
              <Text style={styles.hostingModalSubtext}>
                Learn APIs, install dependencies, Amplify, and all that fun stuff to become a full stack dev. Like a mini itch.io game for anyone to do, but pays!
              </Text>

              <TouchableOpacity
                style={styles.hostingModalButton}
                onPress={() => {
                  setShowHostingModal(false);
                  try {
                    navigation.navigate('Developer' as never);
                  } catch (error) {
                    console.error('Error navigating to Developer:', error);
                  }
                }}
              >
                <Ionicons name="code-slash" size={20} color="#fff" />
                <Text style={styles.hostingModalButtonText}>Go to REPO Stack</Text>
                <Ionicons name="chevron-forward" size={20} color="#fff" />
              </TouchableOpacity>
            </View>
          </View>
        </Modal>


      {/* Info Modal - Streamlined Getting Started Guide */}
      <Modal visible={showInfoModal} transparent animationType="fade" onRequestClose={() => setShowInfoModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>🎯 Your Journey to Maximum Rewards</Text>
            
            {/* Language Rotation Section */}
            <View style={styles.languageRotationContainer}>
              <Text style={styles.languageRotationTitle}>🌍 Available in Multiple Languages</Text>
              <View style={styles.languageButtonsContainer}>
                {(() => {
                  const { getAvailableLanguages } = useLanguage();
                  const languages = getAvailableLanguages();
                  const [currentLangIndex, setCurrentLangIndex] = useState(0);
                  
                  useEffect(() => {
                    const interval = setInterval(() => {
                      setCurrentLangIndex((prev) => (prev + 1) % languages.length);
                    }, 10000); // Rotate every 10 seconds
                    
                    return () => clearInterval(interval);
                  }, [languages.length]);
                  
                  return (
                    <View style={styles.rotatingLanguageDisplay}>
                      <Text style={styles.currentLanguageText}>
                        {languages[currentLangIndex]?.flag} {languages[currentLangIndex]?.nativeName}
                      </Text>
                    </View>
                  );
                })()}
              </View>
            </View>

            <ScrollView style={styles.scrollableContent}>
              <View style={styles.infoContent}>
                {/* Streamlined 4-Step Progression */}
                <View style={styles.progressionContainer}>
                  <Text style={styles.progressionTitle}>🚀 Follow This Path to Success</Text>
                  
                <View style={styles.stepContainer}>
                    <View style={[styles.stepNumber, { backgroundColor: '#EF4444' }]}>
                    <Text style={styles.stepNumberText}>1</Text>
                  </View>
                  <View style={styles.stepContent}>
                      <Text style={styles.stepTitle}>🔐 Login</Text>
                    <Text style={styles.stepText}>
                        Connect your Cardano wallet to start earning rewards
                    </Text>
                      <TouchableOpacity 
                        style={styles.actionButton}
                        onPress={() => {
                          setShowInfoModal(false);
                          if (!isAuthenticated) {
                            setShowWalletConnectionModal(true);
                          }
                        }}
                      >
                        <Text style={styles.actionButtonText}>Login Now</Text>
                      </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.stepContainer}>
                    <View style={[styles.stepNumber, { backgroundColor: '#F59E0B' }]}>
                    <Text style={styles.stepNumberText}>2</Text>
                  </View>
                  <View style={styles.stepContent}>
                      <Text style={styles.stepTitle}>🔗 Connect</Text>
                    <Text style={styles.stepText}>
                        Sign a message to prove wallet ownership (+0 Py base)
                    </Text>
                      <TouchableOpacity 
                        style={[styles.actionButton, !isAuthenticated && styles.disabledButton]}
                        onPress={() => {
                          if (!isAuthenticated) {
                            Alert.alert('Login Required', 'Please login first to access this feature.');
                            return;
                          }
                          setShowInfoModal(false);
                          navigation.navigate('Playrate' as any);
                        }}
                        disabled={!isAuthenticated}
                      >
                        <Text style={[styles.actionButtonText, !isAuthenticated && styles.disabledButtonText]}>
                          {isAuthenticated ? 'Go to Playrate' : 'Login Required'}
                        </Text>
                      </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.stepContainer}>
                    <View style={[styles.stepNumber, { backgroundColor: '#10B981' }]}>
                    <Text style={styles.stepNumberText}>3</Text>
                  </View>
                  <View style={styles.stepContent}>
                      <Text style={styles.stepTitle}>⚡ Active</Text>
                    <Text style={styles.stepText}>
                        Sign on-chain transaction to unlock airdrops (+0 Py base)
                    </Text>
                      <TouchableOpacity 
                        style={[styles.actionButton, !isAuthenticated && styles.disabledButton]}
                        onPress={() => {
                          if (!isAuthenticated) {
                            Alert.alert('Login Required', 'Please login first to access this feature.');
                            return;
                          }
                          setShowInfoModal(false);
                          navigation.navigate('Playrate' as any);
                        }}
                        disabled={!isAuthenticated}
                      >
                        <Text style={[styles.actionButtonText, !isAuthenticated && styles.disabledButtonText]}>
                          {isAuthenticated ? 'Activate Now' : 'Login Required'}
                        </Text>
                      </TouchableOpacity>
                  </View>
                </View>

                <View style={styles.stepContainer}>
                    <View style={[styles.stepNumber, { backgroundColor: '#8B5CF6' }]}>
                    <Text style={styles.stepNumberText}>4</Text>
                  </View>
                  <View style={styles.stepContent}>
                      <Text style={styles.stepTitle}>👥 Guild</Text>
                    <Text style={styles.stepText}>
                        Join a guild to maximize your rewards and earn together
                    </Text>
                      <TouchableOpacity 
                        style={[styles.actionButton, !isAuthenticated && styles.disabledButton]}
                        onPress={() => {
                          if (!isAuthenticated) {
                            Alert.alert('Login Required', 'Please login first to access this feature.');
                            return;
                          }
                          setShowInfoModal(false);
                          navigation.navigate('Message' as any);
                        }}
                        disabled={!isAuthenticated}
                      >
                        <Text style={[styles.actionButtonText, !isAuthenticated && styles.disabledButtonText]}>
                          {isAuthenticated ? 'Join Guild' : 'Login Required'}
                     </Text>
                      </TouchableOpacity>
                   </View>
                 </View>
                </View>

                {/* Quick Access to Key Pages */}
                <View style={styles.quickAccessContainer}>
                  <Text style={styles.quickAccessTitle}>🎯 Quick Access</Text>
                  <View style={styles.quickAccessButtons}>
                    <TouchableOpacity 
                      style={[styles.quickAccessButton, !isAuthenticated && styles.disabledQuickAccessButton]}
                      onPress={() => {
                        if (!isAuthenticated) {
                          Alert.alert('Login Required', 'Please login first to access this feature.');
                          return;
                        }
                        setShowInfoModal(false);
                        navigation.navigate('Playrate' as any);
                      }}
                      disabled={!isAuthenticated}
                    >
                      <Ionicons name="flash" size={24} color={isAuthenticated ? "#F59E0B" : "#9CA3AF"} />
                      <Text style={[styles.quickAccessButtonText, !isAuthenticated && styles.disabledQuickAccessButtonText]}>
                        {isAuthenticated ? 'Playrate' : 'Login Required'}
                  </Text>
                      <Text style={[styles.quickAccessButtonSubtext, !isAuthenticated && styles.disabledQuickAccessButtonSubtext]}>
                        {isAuthenticated ? 'Mining & Rewards' : 'Please login first'}
                  </Text>
                    </TouchableOpacity>
                    
                    <TouchableOpacity 
                      style={[styles.quickAccessButton, !isAuthenticated && styles.disabledQuickAccessButton]}
                      onPress={() => {
                        if (!isAuthenticated) {
                          Alert.alert('Login Required', 'Please login first to access this feature.');
                          return;
                        }
                        setShowInfoModal(false);
                        navigation.navigate('Wallet' as any);
                      }}
                      disabled={!isAuthenticated}
                    >
                      <Ionicons name="wallet" size={24} color={isAuthenticated ? "#10B981" : "#9CA3AF"} />
                      <Text style={[styles.quickAccessButtonText, !isAuthenticated && styles.disabledQuickAccessButtonText]}>
                        {isAuthenticated ? 'Wallet' : 'Login Required'}
                  </Text>
                      <Text style={[styles.quickAccessButtonSubtext, !isAuthenticated && styles.disabledQuickAccessButtonSubtext]}>
                        {isAuthenticated ? 'Portfolio & Tokens' : 'Please login first'}
                  </Text>
                    </TouchableOpacity>
                </View>
                </View>

                {/* Rewards Summary */}
                <View style={styles.rewardsSummaryContainer}>
                  <Text style={styles.rewardsSummaryTitle}>💰 Maximum Daily Rewards: 0 Py</Text>
                  <Text style={styles.rewardsSummarySubtitle}>
                    Base (0) × Boosters (3x) × Benefits (3x) = 0 Py per day
                      </Text>
                </View>
              </View>
            </ScrollView>
            <TouchableOpacity 
              onPress={() => setShowInfoModal(false)} 
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Bonds Modal */}
      <Modal visible={showBondsModal} transparent animationType="fade" onRequestClose={() => setShowBondsModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.bondsModalHeader}>
              <Text style={styles.modalTitle}>Bonds</Text>
              {isAuthenticated && (
                <TouchableOpacity 
                  onPress={() => setShowAddBondModal(true)}
                  style={styles.addBondButton}
                >
                  <Ionicons name="add-circle" size={24} color="#3154A5" />
                </TouchableOpacity>
              )}
            </View>
            <Text style={styles.modalSubtitle}>
              {bonds.length}/100 bonds • Each bond online = +1% bonus
            </Text>
            {!isAuthenticated ? (
              <View style={styles.authPrompt}>
                <Ionicons name="lock-closed" size={48} color="#6B7280" />
                <Text style={styles.authPromptText}>
                  Please login to access the bonds system
                </Text>
                <TouchableOpacity 
                  onPress={() => {
                    setShowBondsModal(false);
                    setShowLoginModal(true);
                  }} 
                  style={styles.primaryButton}
                >
                  <Text style={styles.primaryButtonText}>Login</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <ScrollView style={styles.bondsListContainer}>
                {bondsLoading ? (
                  <View style={styles.loadingContainer}>
                    <Text>Loading bonds...</Text>
                  </View>
                ) : bonds.length > 0 ? (
                  bonds.map((bond) => (
                    <View key={bond.id} style={styles.bondItem}>
                      <View style={styles.bondInfo}>
                        <View style={styles.bondAvatar}>
                          <Text style={styles.bondAvatarText}>
                            {bond.name.charAt(0).toUpperCase()}
                          </Text>
                        </View>
                        <View style={styles.bondDetails}>
                          <Text style={styles.bondName}>{bond.name}</Text>
                          <View style={styles.bondStatusRow}>
                            <View style={[styles.bondStatus, bond.isActive && styles.bondStatusActive]}>
                              <Text style={[styles.bondStatusText, bond.isActive && styles.bondStatusTextActive]}>
                                {bond.isActive ? 'Online' : 'Offline'}
                              </Text>
                            </View>
                            {bond.bondStrength && (
                              <View style={styles.bondStrength}>
                                {[...Array(bond.bondStrength)].map((_, i) => (
                                  <Ionicons key={i} name="star" size={12} color="#F59E0B" />
                                ))}
                              </View>
                            )}
                          </View>
                        </View>
                      </View>
                      <TouchableOpacity 
                        onPress={() => handleRemoveBond(bond.id)}
                        style={styles.removeBondButton}
                      >
                        <Ionicons name="close-circle" size={24} color="#EF4444" />
                      </TouchableOpacity>
                    </View>
                  ))
                ) : (
                  <View style={styles.emptyBonds}>
                    <Ionicons name="people-outline" size={48} color="#6B7280" />
                    <Text style={styles.emptyBondsText}>No bonds yet</Text>
                    <Text style={styles.emptyBondsSubtext}>
                      Add bonds to earn up to 100% bonus!
                    </Text>
                  </View>
                )}
              </ScrollView>
            )}
            <TouchableOpacity 
              onPress={() => setShowBondsModal(false)} 
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Add Bond Modal */}
      <Modal visible={showAddBondModal} transparent animationType="fade" onRequestClose={() => setShowAddBondModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.smallModalContent}>
            <Text style={styles.modalTitle}>Add Bond</Text>
            <TextInput
              style={styles.input}
              placeholder="Enter username"
              value={newBondUsername}
              onChangeText={setNewBondUsername}
              autoCapitalize="none"
              autoCorrect={false}
            />
            <View style={styles.modalActions}>
              <TouchableOpacity 
                onPress={() => {
                  setShowAddBondModal(false);
                  setNewBondUsername('');
                }}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={handleAddBond}
                style={styles.submitButton}
                disabled={!newBondUsername.trim()}
              >
                <Text style={styles.submitButtonText}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>


      {/* Settings Modal */}
      <Modal visible={showSettingsModal} transparent animationType="fade" onRequestClose={() => setShowSettingsModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Settings</Text>
            <ScrollView style={styles.scrollableContent}>
                {/* Currency Section */}
                <View style={styles.settingsSection}>
                  <Text style={styles.settingsLabel}>Currency</Text>
                  <View style={styles.settingsOptions}>
                    <TouchableOpacity
                      style={styles.settingOption}
                      onPress={() => setShowCurrencyModal(true)}
                    >
                      <Ionicons name="cash" size={24} color="#3154A5" />
                      <Text style={styles.settingOptionText}>
                        {isCurrencyCycling ? 'Cycling: ' : ''}{currentCurrencyDisplay}
                      </Text>
                      <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                    </TouchableOpacity>
                  </View>
                </View>

                {/* Share Section */}
                <View style={styles.settingsSection}>
                  <Text style={styles.settingsLabel}>Share</Text>
                  <View style={styles.settingsOptions}>
                    <TouchableOpacity
                      style={styles.settingOption}
                      onPress={() => {
                        // TODO: Implement share functionality
                        Alert.alert('Share', 'Share functionality coming soon!');
                      }}
                    >
                      <Ionicons name="share" size={24} color="#3154A5" />
                      <Text style={styles.settingOptionText}>Share Platform</Text>
                      <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                    </TouchableOpacity>
                  </View>
                </View>
              {/* Notifications Section */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>Notifications</Text>
                <View style={styles.settingsOptions}>
                  <TouchableOpacity 
                    style={styles.settingOption}
                    onPress={() => setNotificationsEnabled(!notificationsEnabled)}
                  >
                    <Ionicons name="notifications" size={24} color="#3154A5" />
                    <Text style={styles.settingOptionText}>Push Notifications</Text>
                    <View style={[
                      {
                        width: 40,
                        height: 20,
                        borderRadius: 10,
                        justifyContent: 'center',
                        paddingHorizontal: 2,
                        backgroundColor: notificationsEnabled ? '#3154A5' : '#E5E7EB'
                      }
                    ]}>
                      <View style={[
                        {
                          width: 16,
                          height: 16,
                          borderRadius: 8,
                          backgroundColor: '#FFFFFF',
                          transform: [{ translateX: notificationsEnabled ? 16 : 0 }]
                        }
                      ]} />
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              {/* OAuth Connections Section */}
              {isAuthenticated && (
                <View style={styles.settingsSection}>
                  <Text style={styles.settingsLabel}>OAuth Connections</Text>
                  <View style={styles.settingsOptions}>
                    <TouchableOpacity 
                      style={styles.settingOption}
                      onPress={() => setShowOAuthDropdown(true)}
                    >
                      <Ionicons name="link" size={24} color="#10B981" />
                      <Text style={styles.settingOptionText}>OAuth ({connectedOAuthProviders.length}/{totalOAuthProviders})</Text>
                      <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Display Mode Section */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>Display Mode</Text>
                <View style={styles.settingsOptions}>
                  <TouchableOpacity 
                    style={[styles.settingOption, themeMode === 'light' && styles.settingOptionActive]}
                    onPress={() => {
                      setTheme('light');
                      setShowSettingsModal(false);
                    }}
                  >
                    <Ionicons name="sunny" size={24} color={themeMode === 'light' ? "#3B82F6" : "#6B7280"} />
                    <Text style={[styles.settingOptionText, themeMode !== 'light' && styles.settingOptionTextInactive]}>Light</Text>
                    {themeMode === 'light' && <Ionicons name="checkmark-circle" size={24} color="#10B981" />}
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.settingOption, themeMode === 'dark' && styles.settingOptionActive]}
                    onPress={() => {
                      setTheme('dark');
                      setShowSettingsModal(false);
                    }}
                  >
                    <Ionicons name="moon" size={24} color={themeMode === 'dark' ? "#8B5CF6" : "#6B7280"} />
                    <Text style={[styles.settingOptionText, themeMode !== 'dark' && styles.settingOptionTextInactive]}>Dark</Text>
                    {themeMode === 'dark' && <Ionicons name="checkmark-circle" size={24} color="#10B981" />}
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={[styles.settingOption, themeMode === 'pro' && styles.settingOptionActive]}
                    onPress={() => {
                      setTheme('pro');
                      setShowSettingsModal(false);
                    }}
                  >
                    <Ionicons name="star" size={24} color={themeMode === 'pro' ? "#10B981" : "#6B7280"} />
                    <Text style={[styles.settingOptionText, themeMode !== 'pro' && styles.settingOptionTextInactive]}>Pro</Text>
                    {themeMode === 'pro' && <Ionicons name="checkmark-circle" size={24} color="#10B981" />}
                  </TouchableOpacity>
                  
                  {/* Liquid Overlay Option */}
                  <TouchableOpacity 
                    style={[styles.settingOption, overlaySettings.type === 'liquid' && styles.settingOptionActive]}
                    onPress={() => {
                      // Toggle: if already liquid, disable overlay; otherwise enable liquid
                      setOverlayType(overlaySettings.type === 'liquid' ? 'none' : 'liquid');
                    }}
                  >
                    <Ionicons name="water" size={24} color={overlaySettings.type === 'liquid' ? "#3B82F6" : "#6B7280"} />
                    <Text style={[styles.settingOptionText, overlaySettings.type !== 'liquid' && styles.settingOptionTextInactive]}>Liquid</Text>
                    {overlaySettings.type === 'liquid' && <Ionicons name="checkmark-circle" size={24} color="#10B981" />}
                  </TouchableOpacity>
                  
                  {/* Rainbow Overlay Option */}
                  <TouchableOpacity 
                    style={[styles.settingOption, overlaySettings.type === 'rainbow' && styles.settingOptionActive]}
                    onPress={() => {
                      // Toggle: if already rainbow, disable overlay; otherwise enable rainbow
                      setOverlayType(overlaySettings.type === 'rainbow' ? 'none' : 'rainbow');
                    }}
                  >
                    <Ionicons name="rainy" size={24} color={overlaySettings.type === 'rainbow' ? "#8B5CF6" : "#6B7280"} />
                    <Text style={[styles.settingOptionText, overlaySettings.type !== 'rainbow' && styles.settingOptionTextInactive]}>Rainbow</Text>
                    {overlaySettings.type === 'rainbow' && <Ionicons name="checkmark-circle" size={24} color="#10B981" />}
                  </TouchableOpacity>
                </View>
                
                {/* Advanced Overlay Settings Link */}
                {(overlaySettings.type === 'liquid' || overlaySettings.type === 'rainbow') && (
                  <TouchableOpacity 
                    style={styles.settingOption}
                    onPress={() => setShowAdvancedOverlaySettings(true)}
                  >
                    <Ionicons name="settings-outline" size={20} color="#6B7280" />
                    <Text style={styles.settingOptionText}>Advanced Overlay Settings</Text>
                    <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                  </TouchableOpacity>
                )}
              </View>

              {/* Language Section */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>Language</Text>
                <View style={styles.settingsOptions}>
                  {(() => {
                    const languages = getAvailableLanguages();
                    const currentLang = languages.find(l => l.code === currentLanguage) || languages[0];
                    
                    return (
                      <TouchableOpacity 
                        style={styles.settingOption}
                        onPress={() => setShowLanguageSelector(true)}
                      >
                        <Text style={styles.settingOptionText}>
                          {currentLang.flag} {currentLang.nativeName}
                        </Text>
                        <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                      </TouchableOpacity>
                    );
                  })()}
                </View>
              </View>

              {/* Security Section */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>Security</Text>
                <Text style={styles.settingHint}>
                  Security features available in wallet settings
                </Text>
              </View>

              {/* Content Preferences Section */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>Content</Text>
                <View style={styles.settingsOptions}>
                  <TouchableOpacity 
                    style={styles.settingOption}
                    onPress={() => setShowContentPreferencesModal(true)}
                  >
                    <Ionicons name="tune" size={24} color="#F59E0B" />
                    <Text style={styles.settingOptionText}>Content Preferences</Text>
                    <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.settingOption}
                    onPress={() => setShowBackgroundPlaybackSettings(true)}
                  >
                    <Ionicons name="play-circle" size={24} color="#8B5CF6" />
                    <Text style={styles.settingOptionText}>Background Playback</Text>
                    <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                  </TouchableOpacity>

                  <TouchableOpacity 
                    style={styles.settingOption}
                    onPress={() => setShowQuickActionsSettings(true)}
                  >
                    <Ionicons name="apps-outline" size={24} color="#3154A5" />
                    <Text style={styles.settingOptionText}>Quick Actions</Text>
                    <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                  </TouchableOpacity>
                  
                  <TouchableOpacity 
                    style={styles.settingOption}
                    onPress={() => {/* Navigate to content preferences */}}
                  >
                    <Ionicons name="settings" size={24} color="#F59E0B" />
                    <Text style={styles.settingOptionText}>Customise Grant</Text>
                    <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                  </TouchableOpacity>
                  
                  {socialLinks.discord && (
                    <TouchableOpacity 
                      style={styles.settingOption}
                      onPress={() => Linking.openURL(socialLinks.discord!)}
                    >
                      <Ionicons name="logo-discord" size={24} color="#5865F2" />
                      <Text style={styles.settingOptionText}>Discord</Text>
                      <Ionicons name="open-outline" size={20} color="#6B7280" />
                    </TouchableOpacity>
                  )}
                  {socialLinks.telegram && (
                    <TouchableOpacity 
                      style={styles.settingOption}
                      onPress={() => Linking.openURL(socialLinks.telegram!)}
                    >
                      <Ionicons name="logo-telegram" size={24} color="#0088CC" />
                      <Text style={styles.settingOptionText}>Telegram</Text>
                      <Ionicons name="open-outline" size={20} color="#6B7280" />
                    </TouchableOpacity>
                  )}
                  {socialLinks.twitter && (
                    <TouchableOpacity 
                      style={styles.settingOption}
                      onPress={() => Linking.openURL(socialLinks.twitter!)}
                    >
                      <Ionicons name="logo-twitter" size={24} color="#1DA1F2" />
                      <Text style={styles.settingOptionText}>Twitter</Text>
                      <Ionicons name="open-outline" size={20} color="#6B7280" />
                    </TouchableOpacity>
                  )}
                </View>
              </View>

              {/* Documents & Drive Section */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>Documents & Drive</Text>
                <View style={styles.settingsOptions}>
                  <TouchableOpacity 
                    style={styles.settingOption}
                    onPress={() => setShowDriveModal(true)}
                  >
                    <Ionicons name="document-text" size={24} color="#3154A5" />
                    <Text style={styles.settingOptionText}>Open Drive</Text>
                    <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Developer Section */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>Developer</Text>
                <View style={styles.settingsOptions}>
                  <TouchableOpacity 
                    style={styles.settingOption}
                    onPress={() => {
                      setShowSettingsModal(false);
                      try { navigation.navigate('Developer' as never); } catch {}
                    }}
                  >
                    <Ionicons name="code-slash" size={24} color="#F59E0B" />
                    <Text style={styles.settingOptionText}>Developer Tools</Text>
                    <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>
              </View>


              {/* PRO Mode Settings */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>PRO Mode</Text>
                <View style={styles.settingsOptions}>
                  <TouchableOpacity 
                    style={styles.settingOption}
                    onPress={() => {
                      // Toggle PRO mode
                      console.log('Toggle PRO mode');
                    }}
                  >
                    <Ionicons name="star" size={24} color="#8B5CF6" />
                    <Text style={styles.settingOptionText}>Enable PRO Mode</Text>
                    <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                  </TouchableOpacity>
                  <TouchableOpacity 
                    style={styles.settingOption}
                    onPress={() => {
                      // Theme settings
                      console.log('Open theme settings');
                    }}
                  >
                    <Ionicons name="color-palette" size={24} color="#3B82F6" />
                    <Text style={styles.settingOptionText}>Theme & Colors</Text>
                    <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Account Management */}
              {isAuthenticated && (
                <View style={styles.settingsSection}>
                  <Text style={styles.settingsLabel}>Account</Text>
                  <View style={styles.settingsOptions}>
                    <TouchableOpacity 
                      style={styles.settingOption}
                      onPress={() => setShowRecoverModal(true)}
                    >
                      <Ionicons name="refresh" size={24} color="#F59E0B" />
                      <Text style={styles.settingOptionText}>Recover</Text>
                      <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.settingOption}
                      onPress={async () => {
                        try {
                          const seedPhraseService = SeedPhraseExportService.getInstance();
                          // In a real implementation, you would get the actual seed phrase from the wallet
                          const mockSeedPhrase = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
                          seedPhraseService.showExportOptions(mockSeedPhrase);
                        } catch (error) {
                          Alert.alert('Error', 'Failed to export seed phrase');
                        }
                      }}
                    >
                      <Ionicons name="key" size={24} color="#10B981" />
                      <Text style={styles.settingOptionText}>Export Seed Phrase</Text>
                      <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                    </TouchableOpacity>
                    <TouchableOpacity 
                      style={styles.settingOption}
                      onPress={() => {
                        // Show spending password options
                        const spendingPasswordService = SpendingPasswordService.getInstance();
                        const isSet = spendingPasswordService.isSpendingPasswordSet();
                        const type = spendingPasswordService.getPasswordType();
                        
                        if (isSet) {
                          Alert.alert(
                            'Spending Password',
                            `Current type: ${type?.toUpperCase()}\n\nWhat would you like to do?`,
                            [
                              { text: 'Change Password', onPress: () => {
                                // This would trigger the password change flow
                                handleSpendingPasswordChange();
                                console.log('Change password');
                              }},
                              { text: 'Remove Password', onPress: () => {
                                // This would trigger the password removal flow
                                handleSpendingPasswordChange();
                                console.log('Remove password');
                              }},
                              { text: 'Cancel', style: 'cancel' }
                            ]
                          );
                        } else {
                          Alert.alert(
                            'Set Spending Password',
                            'Choose your spending password type:',
                            [
                              { text: 'PIN (6 digits)', onPress: () => console.log('Set PIN') },
                              { text: 'Password (8+ chars)', onPress: () => console.log('Set Password') },
                              { text: 'Cancel', style: 'cancel' }
                            ]
                          );
                        }
                      }}
                    >
                      <Ionicons name="lock-closed" size={24} color="#F59E0B" />
                      <Text style={styles.settingOptionText}>Spending Password</Text>
                      <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                    </TouchableOpacity>
                  </View>
                </View>
              )}

              {/* Extension Section */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>Extension</Text>
                <View style={styles.settingsOptions}>
                  <TouchableOpacity 
                    style={styles.settingOption}
                    onPress={() => {
                      setShowSettingsModal(false);
                      navigation.navigate('Extension' as never);
                    }}
                  >
                    <Ionicons name="extension-puzzle" size={24} color="#8B5CF6" />
                    <Text style={styles.settingOptionText}>Browser Extension</Text>
                    <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                  </TouchableOpacity>
                </View>
              </View>

              {/* Disconnect Wallet Section */}
              {isAuthenticated && (
                <View style={styles.settingsSection}>
                  <Text style={styles.settingsLabel}>Wallet</Text>
                  <TouchableOpacity 
                    style={styles.disconnectButton}
                    onPress={() => setShowDisconnectModal(true)}
                  >
                    <Ionicons name="log-out-outline" size={24} color="#EF4444" />
                    <Text style={styles.disconnectButtonText}>Disconnect Wallet</Text>
                  </TouchableOpacity>
                  <Text style={styles.disconnectWarning}>
                    ⚠️ Disconnecting will forfeit today's rewards. You can reconnect anytime.
                  </Text>
                </View>
              )}

              {/* Privacy Settings */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>Privacy</Text>
                <View style={styles.settingsOptions}>
                  <TouchableOpacity 
                    style={styles.settingOption}
                    onPress={() => setShowWalletAddress(!showWalletAddress)}
                  >
                    <Ionicons name={showWalletAddress ? "eye" : "eye-off"} size={24} color="#3154A5" />
                    <Text style={styles.settingOptionText}>Private Address</Text>
                    <View style={[
                      styles.toggleSwitch,
                      { backgroundColor: showWalletAddress ? '#3154A5' : '#E5E7EB' }
                    ]}>
                      <View style={[
                        styles.toggleThumb,
                        { 
                          backgroundColor: '#FFFFFF',
                          transform: [{ translateX: showWalletAddress ? 16 : 0 }]
                        }
                      ]} />
                    </View>
                  </TouchableOpacity>
                </View>
              </View>

              {/* Parental Guidance */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>Family</Text>
                <TouchableOpacity 
                  style={styles.settingOption}
                  onPress={() => setShowParentalGuidance(true)}
                >
                  <Ionicons name="people-outline" size={24} color="#8B5CF6" />
                  <Text style={styles.settingOptionText}>Parental Guidance</Text>
                  <Ionicons name="chevron-forward" size={20} color="#6B7280" />
                </TouchableOpacity>
              </View>

              {/* App Information - At the very bottom */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>App Information</Text>
                <View style={[styles.infoCard, { backgroundColor: '#F3F4F6' }]}>
                  <Text style={styles.infoCardText}>Version: 1.0.0</Text>
                  <Text style={styles.infoCardText}>Build: 2024.01.01</Text>
                  <Text style={styles.infoCardText}>Platform: React Native</Text>
                </View>
              </View>
            </ScrollView>

            <TouchableOpacity 
              onPress={() => setShowSettingsModal(false)} 
              style={styles.closeButton}
            >
              <Text style={styles.closeText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Wallet Connection Modal */}
      <WalletConnectionModal
        visible={showWalletConnectionModal}
        onClose={() => setShowWalletConnectionModal(false)}
        onSuccess={handleWalletConnectionSuccess}
      />


      {/* OAuth Connections Modal */}
      <OAuthConnectionsPage
        visible={showOAuthConnectionsModal}
        onClose={() => setShowOAuthConnectionsModal(false)}
      />

      {/* OAuth Header Dropdown with Quick ALGO Selection */}
      <OAuthHeaderDropdown
        visible={showOAuthDropdown}
        onClose={() => setShowOAuthDropdown(false)}
      />


      {/* Developer Modal removed; navigate to dedicated screen */}

      {/* Recovery Modal */}
      <RecoveryModal
        visible={showRecoverModal}
        onClose={() => setShowRecoverModal(false)}
        onRecoverySuccess={(method, data) => {
          console.log('Recovery successful:', method, data);
          setShowRecoverModal(false);
        }}
      />

      {/* Friends Modal */}
      <Modal visible={showFriendsModal} transparent animationType="fade" onRequestClose={() => setShowFriendsModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Friends & Party</Text>
              <TouchableOpacity onPress={() => setShowFriendsModal(false)} style={styles.closeButton}>
                <Ionicons name="close" size={24} color="#6B7280" />
              </TouchableOpacity>
            </View>
            
            <ScrollView style={styles.scrollableContent}>
              {/* Party Section */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>Party ({bonds.length}/7)</Text>
                <View style={styles.partyStatusContainer}>
                  <View style={[
                    styles.partyStatusBadge,
                    { backgroundColor: bonds.length === 7 ? '#10B981' : bonds.length <= 1 ? '#EF4444' : '#6B7280' }
                  ]}>
                    <Text style={styles.partyStatusText}>
                      {bonds.length === 7 ? 'Full Party' : bonds.length <= 1 ? 'Empty Party' : 'Partial Party'}
                    </Text>
                  </View>
                </View>
                <Text style={styles.partyDescription}>
                  {bonds.length === 7 
                    ? 'Your party is full! Maximum rewards unlocked.' 
                    : bonds.length <= 1 
                    ? 'Add friends to build your party and earn bonuses.'
                    : `${7 - bonds.length} more friends needed for full party.`
                  }
                </Text>
              </View>

              {/* Friends List */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>Friends ({bonds.length})</Text>
                {bondsLoading ? (
                  <View style={styles.loadingContainer}>
                    <Text>Loading friends...</Text>
                  </View>
                ) : bonds.length > 0 ? (
                  bonds.map((friend) => {
                    const hasBirthday = friendsWithBirthdays.has(friend.id);
                    return (
                      <View key={friend.id} style={styles.friendItem}>
                        <View style={styles.friendInfo}>
                          <View style={styles.friendAvatar}>
                            <Text style={styles.friendAvatarText}>
                              {friend.name.charAt(0).toUpperCase()}
                            </Text>
                          </View>
                          <View style={styles.friendDetails}>
                            <View style={styles.friendNameRow}>
                              <Text style={styles.friendName}>{friend.name}</Text>
                              {hasBirthday && (
                                <TouchableOpacity
                                  style={styles.giftIcon}
                                  onPress={() => {
                                    navigation.navigate('Wallet' as never, { 
                                      tab: 'display',
                                      recipientWallet: friend.id
                                    } as never);
                                  }}
                                >
                                  <Ionicons name="gift" size={20} color="#FF6B9D" />
                                </TouchableOpacity>
                              )}
                            </View>
                            <View style={styles.friendStatusRow}>
                              <View style={[styles.friendStatus, friend.isActive && styles.friendStatusActive]}>
                                <Text style={[styles.friendStatusText, friend.isActive && styles.friendStatusTextActive]}>
                                  {friend.isActive ? 'Online' : 'Offline'}
                                </Text>
                              </View>
                              <View style={styles.partyStar}>
                                <Ionicons name="star" size={16} color="#87CEEB" />
                              </View>
                            </View>
                          </View>
                        </View>
                        <TouchableOpacity 
                          onPress={() => handleRemoveBond(friend.id)}
                          style={styles.removeFriendButton}
                        >
                          <Ionicons name="close-circle" size={24} color="#EF4444" />
                        </TouchableOpacity>
                      </View>
                    );
                  })
                ) : (
                  <View style={styles.emptyFriends}>
                    <Ionicons name="people-outline" size={48} color="#6B7280" />
                    <Text style={styles.emptyFriendsText}>No friends yet</Text>
                    <Text style={styles.emptyFriendsSubtext}>
                      Add friends to build your party and earn bonuses!
                    </Text>
                  </View>
                )}
              </View>

              {/* Add Friend Section */}
              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>Add Friend</Text>
                <View style={styles.addFriendContainer}>
                  <TextInput
                    style={styles.addFriendInput}
                    placeholder="Enter username"
                    value={newBondUsername}
                    onChangeText={setNewBondUsername}
                    autoCapitalize="none"
                    autoCorrect={false}
                  />
                  <TouchableOpacity 
                    onPress={handleAddBond}
                    style={[styles.addFriendButton, !newBondUsername.trim() && styles.addFriendButtonDisabled]}
                    disabled={!newBondUsername.trim()}
                  >
                    <Ionicons name="add" size={20} color="#FFFFFF" />
                  </TouchableOpacity>
                </View>
              </View>

            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Disconnect Confirmation Modal */}
      <Modal visible={showDisconnectModal} transparent animationType="fade" onRequestClose={() => setShowDisconnectModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.smallModalContent}>
            <Text style={styles.modalTitle}>Disconnect Wallet</Text>
            <Text style={styles.modalDescription}>
              Are you sure you want to disconnect your wallet? This will forfeit today's rewards.
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity 
                onPress={() => setShowDisconnectModal(false)}
                style={styles.cancelButton}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={handleDisconnect}
                style={styles.disconnectConfirmButton}
              >
                <Text style={styles.disconnectConfirmButtonText}>Disconnect</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* Enhanced Drive Modal */}
      <EnhancedDriveModal
        visible={showDriveModal}
        onClose={() => setShowDriveModal(false)}
        onFileSelect={(file) => {
          console.log('File selected:', file);
          setShowDriveModal(false);
        }}
      />

      {/* Content Preferences Modal */}
      <ContentPreferencesModal
        visible={showContentPreferencesModal}
        onClose={() => setShowContentPreferencesModal(false)}
      />

      {/* Background Playback Settings Modal */}
      <BackgroundPlaybackSettingsModal
        visible={showBackgroundPlaybackSettings}
        onClose={() => setShowBackgroundPlaybackSettings(false)}
      />

      {/* Quick Actions Settings Modal */}
      <QuickActionsSettings
        visible={showQuickActionsSettings}
        onClose={() => setShowQuickActionsSettings(false)}
      />
      
      <AdvancedOverlaySettings
        visible={showAdvancedOverlaySettings}
        onClose={() => setShowAdvancedOverlaySettings(false)}
      />

      {/* Language Selector Modal */}
      <Modal
        visible={showLanguageSelector}
        transparent
        animationType="slide"
        onRequestClose={() => setShowLanguageSelector(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.background, maxHeight: '80%' }]}>
            <View style={[styles.modalHeader, { borderBottomColor: theme.colors.border }]}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Select Language</Text>
              <TouchableOpacity onPress={() => setShowLanguageSelector(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.languageList}>
              {getAvailableLanguages().map((lang) => (
                <TouchableOpacity
                  key={lang.code}
                  style={[
                    styles.languageOption,
                    {
                      backgroundColor: currentLanguage === lang.code ? theme.colors.primary : theme.colors.surface,
                      borderColor: theme.colors.border
                    }
                  ]}
                  onPress={() => {
                    setLanguage(lang.code);
                    setShowLanguageSelector(false);
                  }}
                >
                  <Text style={styles.languageFlag}>{lang.flag}</Text>
                  <View style={styles.languageInfo}>
                    <Text style={[
                      styles.languageName,
                      { color: currentLanguage === lang.code ? '#FFFFFF' : theme.colors.text }
                    ]}>
                      {lang.nativeName}
                    </Text>
                    <Text style={[
                      styles.languageCode,
                      { color: currentLanguage === lang.code ? '#FFFFFF' : theme.colors.textSecondary }
                    ]}>
                      {lang.name}
                    </Text>
                  </View>
                  {currentLanguage === lang.code && (
                    <Ionicons name="checkmark-circle" size={24} color="#FFFFFF" />
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 10,
    gap: 8 as any,
  },
  backButton: {
    padding: 4,
  },
  iconButton: {
    alignItems: 'center',
    padding: 4,
    position: 'relative',
  },
  notificationBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  notificationBadgeText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  iconLabel: {
    fontSize: 10,
    color: '#3154A5',
    marginTop: 2,
  },
  title: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
    marginLeft: 8,
  },
  rightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8 as any,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8 as any,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    flex: 1,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: '#111827',
  },
  balanceButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#F3F4F6',
    borderRadius: 6,
  },
  coBalance: {
    fontSize: 13,
    fontWeight: '600',
    color: '#111827',
  },
  loginButton: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    backgroundColor: '#3154A5',
    borderRadius: 6,
    minWidth: 60,
  },
  connectedButton: {
    backgroundColor: '#10B981',
  },
  loginButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#fff',
    textAlign: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    width: '90%',
    maxWidth: 400,
  },
  hostingModalContent: {
    backgroundColor: '#fff',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    maxWidth: 420,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 8,
  },
  hostingModalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    gap: 12 as any,
  },
  hostingModalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
    flex: 1,
  },
  hostingModalClose: {
    padding: 4,
  },
  hostingModalText: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
    marginBottom: 12,
  },
  hostingModalLink: {
    color: '#3154A5',
    fontWeight: '600',
    textDecorationLine: 'underline',
  },
  hostingModalSubtext: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
    marginBottom: 20,
  },
  hostingModalButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 14,
    paddingHorizontal: 20,
    borderRadius: 10,
    gap: 8 as any,
  },
  hostingModalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    marginBottom: 8,
    textAlign: 'center',
    color: '#111827',
  },
  modalSubtitle: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
  },
  walletOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12 as any,
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  walletText: {
    fontSize: 16,
    color: '#111827',
  },
  closeButton: {
    marginTop: 16,
    paddingVertical: 12,
    alignItems: 'center',
  },
  closeText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  epochInfo: {
    paddingVertical: 20,
  },
  epochText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 12,
  },
  epochProgressBar: {
    height: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 4,
    overflow: 'hidden',
    marginBottom: 8,
  },
  epochProgressFill: {
    height: 8,
    backgroundColor: '#3154A5',
  },
  epochSubtext: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  infoContent: {
    paddingVertical: 12,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12 as any,
    marginBottom: 16,
  },
  infoText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  infoBold: {
    fontWeight: '700',
    color: '#111827',
  },
  authPrompt: {
    alignItems: 'center',
    paddingVertical: 20,
  },
  authPromptText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 12,
    marginBottom: 20,
  },
  primaryButton: {
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 32,
    borderRadius: 8,
  },
  primaryButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  bondsContent: {
    paddingVertical: 20,
  },
  bondsComingSoon: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  settingsSection: {
    marginBottom: 24,
  },
  settingsLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  settingsOptions: {
    gap: 8 as any,
  },
  settingOption: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12 as any,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#E5E7EB',
  },
  settingOptionActive: {
    borderColor: '#3154A5',
    backgroundColor: '#EEF2FF',
  },
  settingOptionInactive: {
    borderColor: '#E5E7EB',
  },
  settingOptionText: {
    flex: 1,
    fontSize: 16,
    color: '#111827',
  },
  settingOptionTextInactive: {
    color: '#6B7280',
  },
  comingSoonBadge: {
    fontSize: 12,
    fontWeight: '600',
    color: '#F59E0B',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
  },
  settingHint: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 8,
    lineHeight: 16,
  },
  scrollableContent: {
    maxHeight: 400,
  },
  stepContainer: {
    flexDirection: 'row',
    marginBottom: 20,
    gap: 12 as any,
  },
  stepNumber: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  stepNumberText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#fff',
  },
  stepContent: {
    flex: 1,
  },
  stepTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  stepText: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  rewardsBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12 as any,
    backgroundColor: '#FEF3C7',
    padding: 16,
    borderRadius: 8,
    marginVertical: 16,
  },
  rewardsBannerText: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    color: '#92400E',
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  miningInfo: {
    marginBottom: 16,
  },
  miningCategory: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3154A5',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
  miningItem: {
    fontSize: 14,
    color: '#374151',
    lineHeight: 22,
    marginBottom: 6,
  },
  miningBold: {
    fontWeight: '700',
    color: '#111827',
  },
  miningSubtext: {
    fontSize: 12,
    color: '#6B7280',
    lineHeight: 18,
    marginLeft: 8,
    marginBottom: 8,
    fontStyle: 'italic',
  },
  exampleCalculation: {
    backgroundColor: '#EFF6FF',
    padding: 16,
    borderRadius: 8,
    borderLeftWidth: 4,
    borderLeftColor: '#3154A5',
    marginTop: 16,
  },
  exampleTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E40AF',
    marginBottom: 8,
  },
  exampleText: {
    fontSize: 13,
    color: '#374151',
    lineHeight: 20,
    marginBottom: 4,
  },
  exampleResult: {
    fontSize: 14,
    fontWeight: '700',
    color: '#1E40AF',
    marginTop: 8,
  },
  eligibilityInfo: {
    marginTop: 8,
  },
  eligibilityItem: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    marginBottom: 16,
  },
  eligibilityTextContainer: {
    flex: 1,
    marginLeft: 12,
  },
  eligibilityTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  eligibilityText: {
    fontSize: 13,
    color: '#6B7280',
    lineHeight: 18,
  },
  allocationBox: {
    backgroundColor: '#F0F9FF',
    padding: 16,
    borderRadius: 8,
    marginTop: 16,
    borderWidth: 1,
    borderColor: '#BAE6FD',
  },
  allocationTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#0C4A6E',
    marginBottom: 12,
  },
  allocationSteps: {
    marginBottom: 12,
    gap: 8 as any,
  },
  allocationStep: {
    fontSize: 13,
    color: '#0369A1',
    lineHeight: 20,
  },
  allocationBold: {
    fontWeight: '700',
    color: '#0C4A6E',
  },
  formulaBox: {
    backgroundColor: '#E0F2FE',
    padding: 12,
    borderRadius: 6,
    marginVertical: 12,
  },
  allocationFormula: {
    fontSize: 13,
    fontFamily: 'monospace',
    color: '#0C4A6E',
    fontWeight: '600',
    textAlign: 'center',
  },
  newUserBanner: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8 as any,
    backgroundColor: '#D1FAE5',
    padding: 12,
    borderRadius: 6,
    marginTop: 8,
  },
  newUserText: {
    flex: 1,
    fontSize: 12,
    color: '#065F46',
    lineHeight: 18,
    fontWeight: '600',
  },
  epochCard: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  epochHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  epochNumber: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  epochProgressContainer: {
    gap: 8 as any,
  },
  bondsBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  bondsBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  friendsBadge: {
    position: 'absolute',
    top: -4,
    right: -4,
    backgroundColor: '#EF4444',
    borderRadius: 10,
    minWidth: 18,
    height: 18,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 4,
  },
  friendsBadgeText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#fff',
  },
  bondsModalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  addBondButton: {
    padding: 4,
  },
  bondsListContainer: {
    maxHeight: 300,
    marginVertical: 12,
  },
  bondItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  bondInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12 as any,
  },
  bondAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  bondAvatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  bondDetails: {
    flex: 1,
  },
  bondName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  bondStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8 as any,
  },
  bondStatus: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
  },
  bondStatusActive: {
    backgroundColor: '#D1FAE5',
  },
  bondStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  bondStatusTextActive: {
    color: '#059669',
  },
  bondStrength: {
    flexDirection: 'row',
    gap: 2 as any,
  },
  removeBondButton: {
    padding: 4,
  },
  emptyBonds: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyBondsText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
  },
  emptyBondsSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
    textAlign: 'center',
  },
  loadingContainer: {
    paddingVertical: 40,
    alignItems: 'center',
  },
  smallModalContent: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 24,
    width: '80%',
    maxWidth: 350,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
    marginVertical: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12 as any,
  },
  cancelButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  submitButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#3154A5',
    alignItems: 'center',
  },
  submitButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  modalDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  walletConnectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 8,
    backgroundColor: '#3B82F6',
    marginBottom: 16,
    gap: 8,
  },
  walletConnectButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  priceContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginLeft: 8,
  },
  priceLabel: {
    fontSize: 12,
    color: '#6B7280',
    fontWeight: '500',
  },
  priceValue: {
    fontSize: 12,
    color: '#111827',
    fontWeight: '600',
  },
  // New streamlined info sheet styles
  languageRotationContainer: {
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  languageRotationTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 12,
    textAlign: 'center',
  },
  languageButtonsContainer: {
    alignItems: 'center',
  },
  rotatingLanguageDisplay: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#D1D5DB',
    minWidth: 120,
    alignItems: 'center',
  },
  currentLanguageText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  progressionContainer: {
    marginBottom: 24,
  },
  progressionTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#1F2937',
    marginBottom: 20,
    textAlign: 'center',
  },
  actionButton: {
    backgroundColor: '#3154A5',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 6,
    marginTop: 8,
    alignSelf: 'flex-start',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  quickAccessContainer: {
    marginBottom: 24,
  },
  quickAccessTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
    textAlign: 'center',
  },
  quickAccessButtons: {
    flexDirection: 'row',
    gap: 12,
  },
  quickAccessButton: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  quickAccessButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 8,
  },
  quickAccessButtonSubtext: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center',
  },
  rewardsSummaryContainer: {
    backgroundColor: '#F0FDF4',
    borderRadius: 12,
    padding: 16,
    borderWidth: 1,
    borderColor: '#BBF7D0',
    alignItems: 'center',
  },
  rewardsSummaryTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#166534',
    marginBottom: 4,
  },
  rewardsSummarySubtitle: {
    fontSize: 14,
    color: '#16A34A',
    textAlign: 'center',
  },
  // Disabled button styles
  disabledButton: {
    backgroundColor: '#9CA3AF',
    opacity: 0.6,
  },
  disabledButtonText: {
    color: '#6B7280',
  },
  disabledQuickAccessButton: {
    backgroundColor: '#F3F4F6',
    borderColor: '#D1D5DB',
    opacity: 0.6,
  },
  disabledQuickAccessButtonText: {
    color: '#9CA3AF',
  },
  disabledQuickAccessButtonSubtext: {
    color: '#9CA3AF',
  },
  infoCard: {
    padding: 16,
    borderRadius: 8,
  },
  infoCardText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  toggleSwitch: {
    width: 40,
    height: 20,
    borderRadius: 10,
    justifyContent: 'center',
    paddingHorizontal: 2,
  },
  toggleThumb: {
    width: 16,
    height: 16,
    borderRadius: 8,
  },
  // Friends Modal Styles
  partyStatusContainer: {
    marginBottom: 8,
  },
  partyStatusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    alignSelf: 'flex-start',
  },
  partyStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  partyDescription: {
    fontSize: 14,
    color: '#6B7280',
    lineHeight: 20,
  },
  friendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  friendInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 12,
  },
  friendAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
  },
  friendAvatarText: {
    fontSize: 18,
    fontWeight: '700',
    color: '#fff',
  },
  friendDetails: {
    flex: 1,
  },
  friendNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  friendName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  giftIcon: {
    padding: 4,
  },
  friendStatusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  friendStatus: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
  },
  friendStatusActive: {
    backgroundColor: '#D1FAE5',
  },
  friendStatusText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  friendStatusTextActive: {
    color: '#059669',
  },
  partyStar: {
    marginLeft: 4,
  },
  removeFriendButton: {
    padding: 4,
  },
  emptyFriends: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyFriendsText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 12,
  },
  emptyFriendsSubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    marginTop: 4,
    textAlign: 'center',
  },
  addFriendContainer: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  addFriendInput: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    paddingHorizontal: 16,
    paddingVertical: 12,
    fontSize: 16,
  },
  addFriendButton: {
    backgroundColor: '#3154A5',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addFriendButtonDisabled: {
    backgroundColor: '#9CA3AF',
    opacity: 0.6,
  },
  disconnectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 16,
    backgroundColor: '#FEF2F2',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#FECACA',
  },
  disconnectButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#EF4444',
  },
  disconnectWarning: {
    fontSize: 12,
    color: '#DC2626',
    marginTop: 8,
    lineHeight: 16,
  },
  disconnectConfirmButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    alignItems: 'center',
  },
  disconnectConfirmButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  languageList: {
    maxHeight: 400,
    padding: 16,
  },
  languageOption: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
  },
  languageFlag: {
    fontSize: 24,
    marginRight: 12,
  },
  languageInfo: {
    flex: 1,
  },
  languageName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 2,
  },
  languageCode: {
    fontSize: 12,
  },
  latencyIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
    marginRight: 4,
  },
  latencyGood: {
    backgroundColor: '#D1FAE5',
  },
  latencyMedium: {
    backgroundColor: '#FEF3C7',
  },
  latencyPoor: {
    backgroundColor: '#FEE2E2',
  },
  latencyText: {
    fontSize: 11,
    fontWeight: '600',
  },
  latencyTextGood: {
    color: '#059669',
  },
  latencyTextMedium: {
    color: '#D97706',
  },
  latencyTextPoor: {
    color: '#DC2626',
  },
  latencyLoading: {
    backgroundColor: '#F3F4F6',
  },
  latencyTextLoading: {
    fontSize: 11,
    fontWeight: '600',
    color: '#6B7280',
  },
  commandButton: {
    padding: 8,
    marginRight: 8,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  donationButton: {
    padding: 8,
    marginRight: 8,
    borderRadius: 8,
    backgroundColor: '#FEE2E2',
    justifyContent: 'center',
    alignItems: 'center',
  },
  donationIconContainer: {
    position: 'relative',
    width: 20,
    height: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  donationIconText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#10B981',
    zIndex: 1,
  },
  donationIconCircle: {
    position: 'absolute',
    width: 20,
    height: 20,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#10B981',
  },
});

export default AppHeader;
