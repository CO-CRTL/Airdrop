import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Modal, ScrollView, TextInput } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { useAuth } from '../context/UnifiedAuthContext';
import AuthenticationService from '../services/AuthenticationService';
import BlockfrostService from '../services/BlockfrostService';
import MiningComponentsService, { Bond } from '../services/MiningComponentsService';
import MiningSystemService from '../services/MiningSystemService';
import WalletConnectionModal from './WalletConnectionModal';
import RewardsHistoryModal from './wallet/RewardsHistoryModal';
import CoinGeckoService from '../services/CoinGeckoService';

interface AppHeaderProps {
  userPYBalance?: number;
  showBackButton?: boolean;
  title?: string;
  onSettingsPress?: () => void;
  showSettings?: boolean;
  showBondsChip?: boolean;
}

const AppHeader: React.FC<AppHeaderProps> = ({
  userPYBalance,
  showBackButton = false,
  title,
  onSettingsPress,
  showSettings = false,
  showBondsChip = false,
}) => {
  const navigation = useNavigation();
  const { isAuthenticated } = useAuth();
  const [showLoginModal, setShowLoginModal] = useState(false);
  const [showWalletConnectionModal, setShowWalletConnectionModal] = useState(false);
  const [showBondsModal, setShowBondsModal] = useState(false);
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [showSettingsModal, setShowSettingsModal] = useState(false);
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [showAddBondModal, setShowAddBondModal] = useState(false);
  const [showRewardsHistoryModal, setShowRewardsHistoryModal] = useState(false);
  const [pendingWalletId, setPendingWalletId] = useState<string | null>(null);
  const [epochNumber, setEpochNumber] = useState<number | null>(null);
  const [epochProgress, setEpochProgress] = useState(0);
  const [bonds, setBonds] = useState<Bond[]>([]);
  const [bondsLoading, setBondsLoading] = useState(false);
  const [newBondUsername, setNewBondUsername] = useState('');
  const [skipAdsEnabled, setSkipAdsEnabled] = useState(false);
  const [adaPrice, setAdaPrice] = useState<number>(0);
  const [loadingPrice, setLoadingPrice] = useState(false);

  // Load ADA price from CoinGecko
  useEffect(() => {
    const loadAdaPrice = async () => {
      try {
        setLoadingPrice(true);
        const gecko = CoinGeckoService.getInstance();
        const ada = await gecko.getCoinDetails('cardano');
        const marketData = ada?.market_data;
        const price = marketData?.current_price?.usd ?? 0;
        setAdaPrice(typeof price === 'number' ? price : 0);
      } catch (error) {
        console.error('Error loading ADA price from CoinGecko:', error);
        // Fallback to TapTools if Robinhood fails
        try {
          const TapToolsService = require('../services/TapToolsService').default;
          const price = await TapToolsService.getAdaPrice();
          setAdaPrice(typeof price === 'number' ? price : (price?.usd ?? 0));
        } catch (fallbackError) {
          console.error('Fallback price loading failed:', fallbackError);
        }
      } finally {
        setLoadingPrice(false);
      }
    };

    loadAdaPrice();
    // Refresh price every 30 seconds
    const interval = setInterval(loadAdaPrice, 30000);
    return () => clearInterval(interval);
  }, []);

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

  const handleDeclineTerms = () => {
        setShowTermsModal(false);
  };

  const handleAcceptTerms = () => {
    setShowTermsModal(false);
    setShowWalletConnectionModal(true);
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

  const loadBonds = async () => {
    if (!isAuthenticated) return;
    setBondsLoading(true);
    try {
      const miningService = MiningComponentsService;
      const userBonds = await miningService.getBonds();
      setBonds(userBonds);
    } catch (error) {
      console.error('Error loading bonds:', error);
    } finally {
      setBondsLoading(false);
    }
  };

  const handleAddBond = async () => {
    if (!newBondUsername.trim()) return;
    
    try {
      const miningService = MiningComponentsService;
      await miningService.addBond(newBondUsername.toLowerCase(), newBondUsername);
      setNewBondUsername('');
      setShowAddBondModal(false);
      await loadBonds();
    } catch (error) {
      console.error('Error adding bond:', error);
    }
  };

  const handleRemoveBond = async (bondId: string) => {
    try {
      const miningService = MiningComponentsService;
      await miningService.removeBond(bondId);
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

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        {showBackButton ? (
          <TouchableOpacity onPress={handleBackPress} style={styles.backButton}>
            <Ionicons name="arrow-back" size={24} color="#111827" />
          </TouchableOpacity>
        ) : (
          <TouchableOpacity onPress={handleAirdropPress} style={styles.iconButton}>
            <Ionicons name="gift" size={24} color="#3154A5" />
            <Text style={styles.iconLabel}>Airdrop</Text>
          </TouchableOpacity>
        )}

        {title && <Text style={styles.title}>{title}</Text>}

        <View style={styles.rightActions}>
          <TouchableOpacity onPress={() => setShowInfoModal(true)} style={styles.iconButton}>
            <Ionicons name="information-circle-outline" size={24} color="#6B7280" />
          </TouchableOpacity>

          {isAuthenticated && (
            <TouchableOpacity onPress={handleCOBalancePress} style={styles.balanceButton}>
              <Text style={styles.coBalance}>{userPYBalance?.toFixed(2) || '0.00'} PY</Text>
            </TouchableOpacity>
          )}

          {/* ADA Price Display */}
          <View style={styles.priceContainer}>
            <Text style={styles.priceLabel}>ADA = </Text>
            <Text style={styles.priceValue}>
              {loadingPrice ? '...' : `$${adaPrice.toFixed(2)}`}
            </Text>
          </View>

          <TouchableOpacity 
            onPress={() => {
              if (!isAuthenticated) {
                setShowWalletConnectionModal(true);
                return;
              }
              // Already authenticated → go to Wallet/Profile
              handleCOBalancePress();
            }} 
            style={[styles.loginButton, isAuthenticated && styles.connectedButton]}
          >
            <Text style={styles.loginButtonText}>
              {(() => {
                if (!isAuthenticated) return 'Login';
                try {
                  const rates = MiningSystemService.getMiningRates();
                  const isConnectedState = (rates?.baseRates?.connect || 0) > 0;
                  const isActiveState = (rates?.baseRates?.active || 0) > 0;
                  if (isActiveState) return 'Active';
                  if (isConnectedState) return 'Connected';
                } catch {}
                return 'Connected';
              })()}
            </Text>
          </TouchableOpacity>

          {showBondsChip && (
            <TouchableOpacity onPress={handleBondsModalOpen} style={styles.iconButton}>
              <Ionicons name="git-commit" size={24} color="#6B7280" />
              {bonds.length > 0 && (
                <View style={styles.bondsBadge}>
                  <Text style={styles.bondsBadgeText}>{bonds.length}</Text>
                </View>
              )}
            </TouchableOpacity>
          )}

          {/* Rewards History Button - Only show for connected users */}
          {isAuthenticated && (() => {
            try {
              const miningRates = MiningSystemService.getMiningRates();
              const hasConnected = miningRates?.baseRates?.connect > 0;
              return hasConnected;
            } catch {
              return false;
            }
          })() && (
            <TouchableOpacity 
              onPress={() => setShowRewardsHistoryModal(true)} 
              style={styles.iconButton}
            >
              <Ionicons name="pie-chart" size={24} color="#6B7280" />
            </TouchableOpacity>
          )}

          {showSettings && onSettingsPress && (
            <TouchableOpacity onPress={onSettingsPress} style={styles.iconButton}>
              <Ionicons name="settings" size={24} color="#6B7280" />
            </TouchableOpacity>
          )}
        </View>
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

      {/* Info Modal - Getting Started Guide */}
      <Modal visible={showInfoModal} transparent animationType="fade" onRequestClose={() => setShowInfoModal(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Getting Started with Copy (Play): Airdrop Coins Online</Text>
            <ScrollView style={styles.scrollableContent}>
              <View style={styles.infoContent}>
                <View style={styles.stepContainer}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>1</Text>
                  </View>
                  <View style={styles.stepContent}>
                    <Text style={styles.stepTitle}>Start Playing</Text>
                    <Text style={styles.stepText}>
                      Connect your Cardano wallet (Eternl, Nami, Vespr, Yoroi, or Flint) to get started.
                    </Text>
                  </View>
                </View>

                <View style={styles.stepContainer}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>2</Text>
                  </View>
                  <View style={styles.stepContent}>
                    <Text style={styles.stepTitle}>Play → AD → Sign</Text>
                    <Text style={styles.stepText}>
                      Click Play, watch an ad, then sign a message to prove wallet ownership.
                    </Text>
                  </View>
                </View>

                <View style={styles.stepContainer}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>3</Text>
                  </View>
                  <View style={styles.stepContent}>
                    <Text style={styles.stepTitle}>Play → Sign Again</Text>
                    <Text style={styles.stepText}>
                      Click Play again and sign an on-chain transaction to unlock airdrops.
                    </Text>
                  </View>
                </View>

                <View style={styles.stepContainer}>
                  <View style={styles.stepNumber}>
                    <Text style={styles.stepNumberText}>4</Text>
                  </View>
                  <View style={styles.stepContent}>
                    <Text style={styles.stepTitle}>Check Back Tomorrow</Text>
                    <Text style={styles.stepText}>
                      Rewards are calculated daily at 00:00 UTC. Check back tomorrow for your airdrops!
                    </Text>
                  </View>
                </View>

                 <View style={styles.rewardsBanner}>
                   <Ionicons name="trophy" size={24} color="#F59E0B" />
                    <View style={styles.rewardsBannerText}>
                     <Text style={styles.rewardsBannerText}>
                       Unlock more rewards in the Mining screen!
                     </Text>
                      <Text style={styles.rewardsBannerText}>
                       💡 Active status required for Dispenser airdrops
                     </Text>
                   </View>
                 </View>

                <View style={styles.divider} />

                <Text style={styles.sectionTitle}>Reward Formula: Base × Boosters × Benefits</Text>
                
                <View style={styles.miningInfo}>
                  <Text style={styles.miningCategory}>Base (20 PY max)</Text>
                  <Text style={styles.miningItem}>
                    <Text style={styles.miningBold}>Connect:</Text> 1 × 10 = 10 PY
                  </Text>
                  <Text style={styles.miningSubtext}>
                    Login with wallet to sign proof of ownership
                  </Text>
                  <Text style={styles.miningItem}>
                    <Text style={styles.miningBold}>Active:</Text> 1 × 10 = 10 PY
                  </Text>
                  <Text style={styles.miningSubtext}>
                    Sign on-chain transaction (0.2 ADA + fee) via Play button
                  </Text>
                </View>

                <View style={styles.miningInfo}>
                  <Text style={styles.miningCategory}>Boosters (1x to 3x)</Text>
                  <Text style={styles.miningItem}>
                    <Text style={styles.miningBold}>Connect:</Text> 1x (100% baseline)
                  </Text>
                  <Text style={styles.miningItem}>
                    <Text style={styles.miningBold}>Party:</Text> 7 × 0.143 = 1x
                  </Text>
                  <Text style={styles.miningSubtext}>
                    Must have exactly 7 members online each day (Snek's magic number!)
                  </Text>
                  <Text style={styles.miningItem}>
                    <Text style={styles.miningBold}>Stake:</Text> 1 × 1 = 1x
                  </Text>
                  <Text style={styles.miningSubtext}>
                    Participate in the decentralised Cardano network by staking your wallet to a stake pool operator
                  </Text>
                </View>

                <View style={styles.miningInfo}>
                  <Text style={styles.miningCategory}>Benefits (1x to 3x)</Text>
                  <Text style={styles.miningItem}>
                    <Text style={styles.miningBold}>Connect:</Text> 100% (baseline)
                  </Text>
                  <Text style={styles.miningItem}>
                    <Text style={styles.miningBold}>Bonds:</Text> 100 × 1% = 100%
                  </Text>
                  <Text style={styles.miningSubtext}>
                    Your friends list - each bond online = +1% benefit
                  </Text>
                  <Text style={styles.miningItem}>
                    <Text style={styles.miningBold}>Chain:</Text> 100 × 1% = 100%
                  </Text>
                  <Text style={styles.miningSubtext}>
                    Consecutive days online - chain breaks if you miss a day
                  </Text>
                </View>

                <View style={styles.exampleCalculation}>
                  <Text style={styles.exampleTitle}>Example: Maximum Rate</Text>
                  <Text style={styles.exampleText}>
                    Base: 10 (Connect) + 10 (Active) = 20 PY
                  </Text>
                  <Text style={styles.exampleText}>
                    Boosters: 1 + 1 (Party) + 1 (Stake) = 3x
                  </Text>
                  <Text style={styles.exampleText}>
                    Benefits: 1 + 1 (Bonds) + 1 (Chain) = 3x
                  </Text>
                  <Text style={styles.exampleResult}>
                    Total: 20 × 3 × 3 = 180 PY per day
                  </Text>
                </View>

                <View style={styles.divider} />

                <Text style={styles.sectionTitle}>Dispenser Airdrop Eligibility</Text>
                
                <View style={styles.eligibilityInfo}>
                  <View style={styles.eligibilityItem}>
                    <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                    <View style={styles.eligibilityTextContainer}>
                      <Text style={styles.eligibilityTitle}>Connected (Required)</Text>
                      <Text style={styles.eligibilityText}>
                        Wallet signed in with message proof (Base: +10 PY)
                      </Text>
                    </View>
                  </View>
                  <View style={styles.eligibilityItem}>
                    <Ionicons name="checkmark-circle" size={20} color="#3154A5" />
                    <View style={styles.eligibilityTextContainer}>
                      <Text style={styles.eligibilityTitle}>Active (Required for Airdrops)</Text>
                      <Text style={styles.eligibilityText}>
                        On-chain transaction required to earn Dispenser airdrops (Base: +10 PY, Booster: 1x)
                      </Text>
                    </View>
                  </View>
                </View>

                <View style={styles.allocationBox}>
                  <Text style={styles.allocationTitle}>How It Works</Text>
                  <View style={styles.allocationSteps}>
                    <Text style={styles.allocationStep}>
                      1️⃣ <Text style={styles.allocationBold}>Earn PY</Text> - Current day PY counts toward your share
                    </Text>
                    <Text style={styles.allocationStep}>
                      2️⃣ <Text style={styles.allocationBold}>Day Ends</Text> - PY settles, allocation calculated
                    </Text>
                    <Text style={styles.allocationStep}>
                      3️⃣ <Text style={styles.allocationBold}>Claim Next Day</Text> - Your airdrop rewards are ready!
                    </Text>
                  </View>
                  <View style={styles.formulaBox}>
                    <Text style={styles.allocationFormula}>
                      Your Share = (Your PY / Total PY) × Airdrop Amount
                    </Text>
                  </View>
                  <View style={styles.newUserBanner}>
                    <Ionicons name="star" size={20} color="#10B981" />
                    <Text style={styles.newUserText}>
                      New users can claim on their first day! If you earn PY and are Active, your rewards will be available next day.
                    </Text>
                  </View>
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

      {/* Terms & Privacy Modal */}
      <Modal visible={showTermsModal} transparent animationType="fade" onRequestClose={handleDeclineTerms}>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Terms & Privacy</Text>
            <ScrollView style={styles.scrollableContent}>
              <Text style={styles.termsText}>
                By connecting your wallet, you agree to our Terms of Service and Privacy Policy.
              </Text>
              <View style={styles.termsPoints}>
                <View style={styles.termsPoint}>
                  <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                  <Text style={styles.termsPointText}>
                    You control your wallet and funds at all times
                  </Text>
                </View>
                <View style={styles.termsPoint}>
                  <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                  <Text style={styles.termsPointText}>
                    We never store your private keys
                  </Text>
                </View>
                <View style={styles.termsPoint}>
                  <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                  <Text style={styles.termsPointText}>
                    Your data is protected and never sold
                  </Text>
                </View>
                <View style={styles.termsPoint}>
                  <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                  <Text style={styles.termsPointText}>
                    Connection enables earning PY rewards
                  </Text>
                </View>
              </View>
            </ScrollView>
            <View style={styles.termsActions}>
              <TouchableOpacity 
                onPress={handleDeclineTerms} 
                style={styles.declineButton}
              >
                <Text style={styles.declineButtonText}>Decline</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                onPress={handleAcceptTerms} 
                style={styles.acceptButton}
              >
                <Text style={styles.acceptButtonText}>Accept & Connect</Text>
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
              {/* Epoch Timer Section */}
              {isAuthenticated && (
                <View style={styles.settingsSection}>
                  <Text style={styles.settingsLabel}>Cardano Epoch</Text>
                  <View style={styles.epochCard}>
                    <View style={styles.epochHeader}>
                      <Text style={styles.epochNumber}>Epoch {epochNumber ?? '-'}</Text>
                      <Ionicons name="time" size={20} color="#3154A5" />
                    </View>
                    <View style={styles.epochProgressContainer}>
                      <View style={styles.epochProgressBar}>
                        <View style={[styles.epochProgressFill, { width: `${(1 - epochProgress) * 100}%` }]} />
                      </View>
                      <Text style={styles.epochSubtext}>
                        {Math.ceil(epochProgress * 5)} days remaining
                      </Text>
                    </View>
                  </View>
                </View>
              )}

              <View style={styles.settingsSection}>
                <Text style={styles.settingsLabel}>Display Mode</Text>
              <View style={styles.settingsOptions}>
                <TouchableOpacity style={styles.settingOption}>
                  <Ionicons name="sunny" size={24} color="#3154A5" />
                  <Text style={styles.settingOptionText}>Light</Text>
                  <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                </TouchableOpacity>
                <TouchableOpacity style={[styles.settingOption, styles.settingOptionInactive]}>
                  <Ionicons name="moon" size={24} color="#6B7280" />
                  <Text style={[styles.settingOptionText, styles.settingOptionTextInactive]}>Dark</Text>
                  <Text style={styles.comingSoonBadge}>Soon</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.settingsSection}>
              <Text style={styles.settingsLabel}>Language</Text>
              <View style={styles.settingsOptions}>
                <TouchableOpacity style={styles.settingOption}>
                  <Text style={styles.settingOptionText}>🇺🇸 English</Text>
                  <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                </TouchableOpacity>
                <TouchableOpacity style={[styles.settingOption, styles.settingOptionInactive]}>
                  <Text style={[styles.settingOptionText, styles.settingOptionTextInactive]}>
                    🌍 More languages
                  </Text>
                  <Text style={styles.comingSoonBadge}>Soon</Text>
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.settingsSection}>
              <Text style={styles.settingsLabel}>Subscription</Text>
              <View style={styles.settingsOptions}>
                <TouchableOpacity 
                  style={[styles.settingOption, skipAdsEnabled && styles.settingOptionActive]}
                  onPress={() => setSkipAdsEnabled(!skipAdsEnabled)}
                >
                  <Ionicons 
                    name={skipAdsEnabled ? "close-circle" : "close-circle-outline"} 
                    size={24} 
                    color={skipAdsEnabled ? "#3154A5" : "#6B7280"} 
                  />
                  <Text style={[
                    styles.settingOptionText, 
                    !skipAdsEnabled && styles.settingOptionTextInactive
                  ]}>
                    Skip Ads
                  </Text>
                  {skipAdsEnabled && (
                    <Ionicons name="checkmark-circle" size={24} color="#10B981" />
                  )}
                </TouchableOpacity>
              </View>
              <Text style={styles.settingHint}>
                Enable ad-free experience with a subscription
              </Text>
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

      {/* Rewards History Modal */}
      <RewardsHistoryModal
        isVisible={showRewardsHistoryModal}
        onClose={() => setShowRewardsHistoryModal(false)}
        userId={(() => {
          try {
            const authService = AuthenticationService.getInstance();
            return authService.getCurrentAuthUser()?.userId || '';
          } catch {
            return '';
          }
        })()}
      />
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
    maxHeight: '80%',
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
  termsText: {
    fontSize: 16,
    color: '#374151',
    lineHeight: 24,
    marginBottom: 20,
    textAlign: 'center',
  },
  termsPoints: {
    gap: 12 as any,
  },
  termsPoint: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12 as any,
  },
  termsPointText: {
    flex: 1,
    fontSize: 14,
    color: '#374151',
    lineHeight: 20,
  },
  termsActions: {
    flexDirection: 'row',
    gap: 12 as any,
    marginTop: 20,
  },
  declineButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    alignItems: 'center',
  },
  declineButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#6B7280',
  },
  acceptButton: {
    flex: 1,
    paddingVertical: 12,
    borderRadius: 8,
    backgroundColor: '#3154A5',
    alignItems: 'center',
  },
  acceptButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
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
});

export default AppHeader;
