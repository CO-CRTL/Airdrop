import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  TouchableOpacity, 
  Image,
  ScrollView,
  Platform,
  Modal,
  TextInput,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Share } from 'react-native';
import LanguageSelector from '../components/LanguageSelector';
import MiningSystemService from '../services/MiningSystemService';
import MiningComponentsService from '../services/MiningComponentsService';
import OnlineStatusService from '../services/OnlineStatusService';
import type { MiningRates } from '../services/MiningSystemService';
import type { CircleOfTrustMember, Bond, WalletConnection } from '../services/MiningComponentsService';
import type { OnlineStatus } from '../services/OnlineStatusService';

import Card from '../components/Card';
import ProgressBar from '../components/ProgressBar';

// Remove duplicate interface - using the one from MiningSystemService

const MiningRateScreen: React.FC = () => {
  const [selectedLanguage, setSelectedLanguage] = useState<string>('EN');
  const [isSharePressed, setIsSharePressed] = useState<boolean>(false);
  const [miningRates, setMiningRates] = useState<MiningRates | null>(null);
  const [totalRate, setTotalRate] = useState<number>(0);
  const [breakdown, setBreakdown] = useState<any>(null);
  
  // Component data
  const [circleOfTrustMembers, setCircleOfTrustMembers] = useState<CircleOfTrustMember[]>([]);
  const [bonds, setBonds] = useState<Bond[]>([]);
  const [walletConnection, setWalletConnection] = useState<WalletConnection | null>(null);
  const [dailyStreak, setDailyStreak] = useState<number>(0);
  const [totalSteps, setTotalSteps] = useState<number>(0);
  const [totalClicks, setTotalClicks] = useState<number>(0);
  const [onlineStatus, setOnlineStatus] = useState<OnlineStatus | null>(null);
  const [canAccessMiningRates, setCanAccessMiningRates] = useState<boolean>(false);
  
  // Modal states
  const [showCircleModal, setShowCircleModal] = useState<boolean>(false);
  const [showBondsModal, setShowBondsModal] = useState<boolean>(false);
  const [showConnectModal, setShowConnectModal] = useState<boolean>(false);
  const [newMemberName, setNewMemberName] = useState<string>('');
  const [newBondName, setNewBondName] = useState<string>('');
  const [walletAddress, setWalletAddress] = useState<string>('');
  
  useEffect(() => {
    loadMiningData();
    
    // Check for expired connections every minute
    const expirationCheckInterval = setInterval(() => {
      if (miningRates?.boosters.connect.connected && !MiningSystemService.getConnectBoostTimeRemaining().isActive) {
        // Boost has expired, reload data to update UI
        loadMiningData();
      }
    }, 60000); // Check every minute

    return () => clearInterval(expirationCheckInterval);
  }, [miningRates?.boosters.connect.connected]);

  const loadMiningData = async () => {
    try {
      // First check online status
      const onlineStatus = await OnlineStatusService.checkOnlineStatus();
      setOnlineStatus(onlineStatus);
      setCanAccessMiningRates(onlineStatus.canAccessMiningRates);

      if (!onlineStatus.canAccessMiningRates) {
        // User is not online/verified, don't load mining data
        console.log('User not online/verified - cannot access mining rates');
        return;
      }

      // Initialize mining components
      await MiningComponentsService.initializeMiningComponents();
      
      // Get mining summary
      const summary = await MiningComponentsService.getMiningSummary();
      
      setMiningRates(summary.miningRates);
      setTotalRate(summary.totalRate);
      setBreakdown(summary.breakdown);
      
      // Load component data
      const [members, bondsData, wallet, streak, steps, clicks] = await Promise.all([
        MiningComponentsService.getCircleOfTrustMembers(),
        MiningComponentsService.getBonds(),
        MiningComponentsService.getWalletConnection(),
        MiningComponentsService.getDailyStreak(),
        MiningComponentsService.getTotalSteps(),
        MiningComponentsService.getTotalClicks()
      ]);
      
      setCircleOfTrustMembers(members);
      setBonds(bondsData);
      setWalletConnection(wallet);
      setDailyStreak(streak);
      setTotalSteps(steps);
      setTotalClicks(clicks);
    } catch (error) {
      console.error('Error loading mining data:', error);
    }
  };

  const calculateTotalMiningRate = () => {
    if (!miningRates) return 0;
    return MiningSystemService.calculateTotalMiningRate();
  };

  const handleLanguageChange = (language: string) => {
    setSelectedLanguage(language);
  };

  const handleShare = async () => {
    if (Platform.OS === 'web') return;
    try {
      await Share.share(
        { message: "Invite friends and use the refer section to get rewards, capped at 100 people!" },
        { dialogTitle: 'Share Cardano Online' }
      );
    } catch {}
  };

  const getCalculationBreakdown = () => {
    if (!breakdown) {
    return {
        baseTotal: '0.00',
        boosterMultiplier: '0.00',
        bonusMultiplier: '0.0%',
        total: '0.00'
      };
    }
    return breakdown;
  };

  // Modal handlers
  const handleAddCircleMember = async () => {
    if (newMemberName.trim()) {
      const success = await MiningComponentsService.addCircleOfTrustMember(
        `member_${Date.now()}`,
        newMemberName.trim()
      );
      if (success) {
        setNewMemberName('');
        setShowCircleModal(false);
        await loadMiningData();
      }
    }
  };

  const handleAddBond = async () => {
    if (newBondName.trim()) {
      const success = await MiningComponentsService.addBond(
        `bond_${Date.now()}`,
        newBondName.trim()
      );
      if (success) {
        setNewBondName('');
        setShowBondsModal(false);
        await loadMiningData();
      }
    }
  };

  const handleConnectWallet = async () => {
    if (walletAddress.trim()) {
      const success = await MiningComponentsService.connectWallet(
        walletAddress.trim(),
        `tx_${Date.now()}`
      );
      if (success) {
        setWalletAddress('');
        setShowConnectModal(false);
        await loadMiningData();
      }
    }
  };

  // Show offline/verification required screen if user is not online
  if (!canAccessMiningRates) {
  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.topHeader}>
          <View style={styles.onlineIndicator}>
              <View style={[styles.onlineDot, { backgroundColor: '#EF4444' }]} />
              <Text style={styles.onlineText}>Offline</Text>
            </View>
            <View style={styles.headerRight}>
              <TouchableOpacity 
                style={styles.headerButton}
                onPress={handleShare}
                onPressIn={() => setIsSharePressed(true)}
                onPressOut={() => setIsSharePressed(false)}
                onMouseEnter={() => setIsSharePressed(true)}
                onMouseLeave={() => setIsSharePressed(false)}
              >
                <Ionicons 
                  name={isSharePressed ? 'share-social' : 'share-social-outline'}
                  size={36}
                  color="#3154A5"
                />
              </TouchableOpacity>
              <LanguageSelector
                selectedLanguage={selectedLanguage}
                onLanguageChange={handleLanguageChange}
              />
            </View>
          </View>

          <View style={styles.offlineContainer}>
            <View style={styles.offlineIconContainer}>
              <Ionicons name="power-outline" size={64} color="#EF4444" />
            </View>
            <Text style={styles.offlineTitle}>Verification Required</Text>
            <Text style={styles.offlineDescription}>
              You must complete mining verification to access mining rates and rewards.
            </Text>
            <Text style={styles.offlineSubDescription}>
              Go to the Home screen and complete the mining process to become online and access your mining rates.
            </Text>
            
            {onlineStatus && (
              <View style={styles.statusInfo}>
                <Text style={styles.statusText}>
                  Status: {onlineStatus.isVerified ? 'Verified' : 'Not Verified'}
                </Text>
                <Text style={styles.statusText}>
                  Online: {onlineStatus.isOnline ? 'Yes' : 'No'}
                </Text>
                {onlineStatus.lastMinedAt && (
                  <Text style={styles.statusText}>
                    Last Mined: {new Date(onlineStatus.lastMinedAt).toLocaleString()}
                  </Text>
                )}
              </View>
            )}

            <TouchableOpacity 
              style={styles.verifyButton}
              onPress={() => {
                // Navigate to home screen for mining
                // This would typically use navigation.navigate('Home')
                Alert.alert(
                  'Go to Mining',
                  'Please go to the Home screen and complete the mining process to become verified.',
                  [{ text: 'OK' }]
                );
              }}
            >
              <Text style={styles.verifyButtonText}>Go to Mining</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.topHeader}>
            <View style={styles.onlineIndicator}>
              <View style={[styles.onlineDot, { backgroundColor: onlineStatus?.isOnline ? '#10B981' : '#EF4444' }]} />
              <Text style={styles.onlineText}>
                {onlineStatus?.onlineCount.toLocaleString() || '0'} Online
              </Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity 
              style={styles.headerButton}
              onPress={handleShare}
              onPressIn={() => setIsSharePressed(true)}
              onPressOut={() => setIsSharePressed(false)}
              onMouseEnter={() => setIsSharePressed(true)}
              onMouseLeave={() => setIsSharePressed(false)}
            >
              <Ionicons 
                name={isSharePressed ? 'share-social' : 'share-social-outline'}
                size={36}
                color="#3154A5"
              />
            </TouchableOpacity>
            <LanguageSelector
              selectedLanguage={selectedLanguage}
              onLanguageChange={handleLanguageChange}
            />
          </View>
        </View>
        <View style={styles.header}>
          <View style={styles.calculationBoxes}>
            <View style={styles.baseRateBox}>
              <Text style={styles.calculationBoxText}>Base rate</Text>
              <Text style={styles.calculationValueText}>{getCalculationBreakdown().baseTotal} CO/w</Text>
            </View>
            <Text style={styles.headerFormulaBig}> × </Text>
            <View style={styles.boostersBox}>
              <Text style={styles.calculationBoxText}>Boosters</Text>
              <Text style={styles.calculationValueText}>{getCalculationBreakdown().boosterMultiplier}</Text>
            </View>
            <Text style={styles.headerFormulaBig}> × </Text>
            <View style={styles.bonusesBox}>
              <Text style={styles.calculationBoxText}>Bonuses</Text>
              <Text style={styles.calculationValueText}>{getCalculationBreakdown().bonusMultiplier}</Text>
            </View>
          </View>
        </View>

        {/* Final CO Production Display */}
        <View style={styles.finalCoDisplay}>
          <View style={styles.finalCoContainer}>
            <Text style={styles.finalCoLabel}>Total Mining Rate</Text>
            <View style={styles.finalCoValueContainer}>
              <Text style={styles.finalCoValue}>{getCalculationBreakdown().total}</Text>
              <Text style={styles.finalCoUnit}>CO/w</Text>
            </View>
            <Text style={styles.finalCoDescription}>
              Base: {getCalculationBreakdown().baseTotal} × Boosters: {getCalculationBreakdown().boosterMultiplier} × Bonuses: {getCalculationBreakdown().bonusMultiplier}
            </Text>
          </View>
        </View>

        <Card title="Base Rate" style={styles.baseRateCard}>
          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="power-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Online</Text>
              </View>
              <Text style={styles.rateValue}>{miningRates?.baseRates.online || 10}</Text>
            </View>
            <Text style={styles.rateDescription}>
              Verify to get online, fixed rate at 10 CO.
            </Text>
          </View>

          <View style={styles.divider} />

          <TouchableOpacity 
            style={styles.rateItem}
            onPress={() => {
              // Could add a modal to show step details
              Alert.alert(
                'Walking Stats',
                `Total Steps: ${totalSteps.toLocaleString()}\nSteps for CO: ${Math.floor(totalSteps / 1000)}\nCO Earned: ${(Math.floor(totalSteps / 1000) * 0.1).toFixed(2)}\n\nEach 1000 steps = 0.1 CO`,
                [{ text: 'OK' }]
              );
            }}
          >
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="footsteps-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Walking</Text>
                <Ionicons name="chevron-down" size={16} color="#666666" />
              </View>
              <Text style={styles.rateValue}>
                {Math.floor(totalSteps / 1000)} x {miningRates?.baseRates.walking.ratePerStep || 0.1} = {miningRates?.baseRates.walking.total || 0}
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              Physically walk to register steps. Each 1000 steps accounts for 0.1 CO. Not available on the future desktop version.
              {totalSteps > 0 && `\nCurrent: ${totalSteps.toLocaleString()} steps`}
            </Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity 
            style={styles.rateItem}
            onPress={() => {
              Alert.alert(
                'Clicking Stats',
                `Total Clicks: ${totalClicks.toLocaleString()}\nClicks for CO: ${Math.floor(totalClicks / 1000)}\nCO Earned: ${(Math.floor(totalClicks / 1000) * 0.01).toFixed(2)}\n\nEach 1000 clicks = 0.01 CO`,
                [{ text: 'OK' }]
              );
            }}
          >
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="finger-print-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Clicking</Text>
                <Ionicons name="chevron-down" size={16} color="#666666" />
              </View>
              <Text style={styles.rateValue}>
                {Math.floor(totalClicks / 1000)} x {miningRates?.baseRates.clicking.ratePerClick || 0.01} = {miningRates?.baseRates.clicking.total || 0.01}
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              Manually click, registered per full progress bar loaded (1000 clicks) to earn 0.01 CO. Clicks are capped at 1 Clicks Per Second (CPS) to ensure timegated distribution, casual gameplay and deter malicious actors.
              {totalClicks > 0 && `\nCurrent: ${totalClicks.toLocaleString()} clicks`}
            </Text>
          </TouchableOpacity>
        </Card>

        <Card title="Boosters" style={styles.boostersCard}>
          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="power-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Online</Text>
              </View>
              <Text style={styles.rateValue}>{miningRates?.boosters.online || 1}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <TouchableOpacity 
            style={styles.rateItem}
            onPress={() => setShowCircleModal(true)}
          >
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="people-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Circle of Trust</Text>
                <Ionicons name="chevron-down" size={16} color="#666666" />
              </View>
              <Text style={styles.rateValue}>
                {miningRates?.boosters.circleOfTrust.members || 0} x {(miningRates?.boosters.circleOfTrust.ratePerMember || 0.142857142857) * 100}% = {miningRates?.boosters.circleOfTrust.total || 0}
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              For this window, your Circle of Trust has declared {miningRates?.boosters.circleOfTrust.members || 0} members online, the magic number Snek has cemented in Cardano culture. You must have 7 members online each window to be dispensed CNA airdrops.
            </Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <TouchableOpacity 
            style={styles.rateItem}
            onPress={() => setShowConnectModal(true)}
          >
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="link-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Connect</Text>
                <Ionicons name="chevron-down" size={16} color="#666666" />
              </View>
              <Text style={styles.rateValue}>
                {walletConnection?.isConnected ? '1' : '0'} x {(miningRates?.boosters.connect.ratePerConnection || 1.0) * 100}% = {(miningRates?.boosters.connect.total || 0) * 100}%
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              Gain a 100% boost by connecting your wallet with an on-chain transaction. Boost lasts 7 days.
              {miningRates?.boosters.connect.connected && miningRates.boosters.connect.expiresAt && (
                `\nTime remaining: ${MiningSystemService.getConnectBoostTimeRemaining().days}d ${MiningSystemService.getConnectBoostTimeRemaining().hours}h`
              )}
            </Text>
          </TouchableOpacity>
        </Card>

        <Card title="Bonuses" style={styles.bonusesCard}>
          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="power-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Online</Text>
              </View>
              <Text style={styles.rateValue}>{(miningRates?.bonuses.online || 1) * 100}%</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <TouchableOpacity 
            style={styles.rateItem}
            onPress={() => setShowBondsModal(true)}
          >
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="git-merge-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Bonds</Text>
                <Ionicons name="chevron-down" size={16} color="#666666" />
              </View>
              <Text style={styles.rateValue}>
                {miningRates?.bonuses.bonds.count || 0} x {(miningRates?.bonuses.bonds.ratePerBond || 0.01) * 100}% = {(miningRates?.bonuses.bonds.total || 0) * 100}%
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              The User has declared bonds with {miningRates?.bonuses.bonds.count || 0} other online users. Bonds are the platform's friends list. Once you have 100 bonds online each window you receive the max bonus.
            </Text>
          </TouchableOpacity>

          <View style={styles.divider} />

          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="flame-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Streak</Text>
              </View>
              <Text style={styles.rateValue}>
                {dailyStreak} x {(miningRates?.bonuses.streak.ratePerDay || 0.05) * 100}% = {Math.min((miningRates?.bonuses.streak.total || 0) * 100, (miningRates?.bonuses.streak.maxBonus || 1.0) * 100).toFixed(0)}%
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              Each consecutive window online rewards a 5% bonus, capped at 100%.
            </Text>
          </View>
        </Card>

        <Text style={styles.totalRateNote}>
          (Windows reset at 02:00 UTC)
        </Text>
      </ScrollView>

      {/* Circle of Trust Modal */}
      <Modal
        visible={showCircleModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowCircleModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Circle of Trust</Text>
            <Text style={styles.modalDescription}>
              Current members: {circleOfTrustMembers.length}
            </Text>
            
            <ScrollView style={styles.memberList}>
              {circleOfTrustMembers.map((member) => (
                <View key={member.id} style={styles.memberItem}>
                  <View style={styles.memberInfo}>
                    <Text style={styles.memberName}>{member.memberName}</Text>
                    <View style={[styles.statusDot, { backgroundColor: member.isOnline ? '#10B981' : '#EF4444' }]} />
                  </View>
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => MiningComponentsService.removeCircleOfTrustMember(member.id)}
                  >
                    <Ionicons name="close" size={16} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>

            <View style={styles.addMemberContainer}>
              <TextInput
                style={styles.textInput}
                placeholder="Enter member name"
                value={newMemberName}
                onChangeText={setNewMemberName}
              />
              <TouchableOpacity style={styles.addButton} onPress={handleAddCircleMember}>
                <Text style={styles.addButtonText}>Add Member</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowCircleModal(false)}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Bonds Modal */}
      <Modal
        visible={showBondsModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowBondsModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Bonds</Text>
            <Text style={styles.modalDescription}>
              Current bonds: {bonds.length}
            </Text>
            
            <ScrollView style={styles.memberList}>
              {bonds.map((bond) => (
                <View key={bond.id} style={styles.memberItem}>
                  <View style={styles.memberInfo}>
                    <Text style={styles.memberName}>{bond.bondedUserName}</Text>
                    <View style={[styles.statusDot, { backgroundColor: bond.isOnline ? '#10B981' : '#EF4444' }]} />
                  </View>
                  <TouchableOpacity
                    style={styles.removeButton}
                    onPress={() => MiningComponentsService.removeBond(bond.id)}
                  >
                    <Ionicons name="close" size={16} color="#EF4444" />
                  </TouchableOpacity>
                </View>
              ))}
            </ScrollView>

            <View style={styles.addMemberContainer}>
              <TextInput
                style={styles.textInput}
                placeholder="Enter bond name"
                value={newBondName}
                onChangeText={setNewBondName}
              />
              <TouchableOpacity style={styles.addButton} onPress={handleAddBond}>
                <Text style={styles.addButtonText}>Add Bond</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowBondsModal(false)}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Connect Wallet Modal */}
      <Modal
        visible={showConnectModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowConnectModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Connect Wallet</Text>
            <Text style={styles.modalDescription}>
              {walletConnection?.isConnected ? 
                `Connected: ${walletConnection.walletAddress}` : 
                'Connect your wallet to gain 100% mining boost for 7 days'
              }
            </Text>
            
            {walletConnection?.isConnected && miningRates?.boosters.connect.expiresAt && (
              <View style={styles.expirationInfo}>
                <Text style={styles.expirationText}>
                  Boost expires in: {MiningSystemService.getConnectBoostTimeRemaining().days} days, {MiningSystemService.getConnectBoostTimeRemaining().hours} hours
                </Text>
                {!MiningSystemService.getConnectBoostTimeRemaining().isActive && (
                  <Text style={styles.expiredText}>
                    Boost has expired! Reconnect to reactivate.
                  </Text>
                )}
              </View>
            )}
            
            {!walletConnection?.isConnected && (
              <View style={styles.addMemberContainer}>
                <TextInput
                  style={styles.textInput}
                  placeholder="Enter wallet address"
                  value={walletAddress}
                  onChangeText={setWalletAddress}
                />
                <TouchableOpacity style={styles.addButton} onPress={handleConnectWallet}>
                  <Text style={styles.addButtonText}>Connect</Text>
                </TouchableOpacity>
              </View>
            )}

            {walletConnection?.isConnected && (
              <TouchableOpacity
                style={styles.disconnectButton}
                onPress={() => MiningComponentsService.disconnectWallet()}
              >
                <Text style={styles.disconnectButtonText}>Disconnect</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowConnectModal(false)}
            >
              <Text style={styles.closeButtonText}>Close</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  scrollView: {
    flex: 1,
    padding: 16,
    paddingTop: Platform.OS === 'android' ? 40 : 16,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  headerButton: {
    padding: 12,
  },
  onlineIndicator: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  onlineDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#10B981',
    marginRight: 6,
  },
  onlineText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 16,
    paddingHorizontal: 8,
  },
  headerTitle: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#333333',
  },
  headerFormula: {
    fontSize: 18,
    color: '#6B7280',
  },
  headerFormulaBig: {
    fontSize: 24,
    color: '#6B7280',
    marginHorizontal: 2,
  },
  calculationBreakdown: {
    alignItems: 'flex-end',
    flex: 1,
    marginLeft: 16,
  },
  calculationText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3154A5',
    textAlign: 'right',
  },
  calculationLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'right',
    marginTop: 2,
  },
  windowNote: {
    fontSize: 10,
    color: '#9CA3AF',
    textAlign: 'right',
    fontStyle: 'italic',
    marginTop: 1,
  },
  rateItem: {
    marginVertical: 8,
    paddingHorizontal: 12,
  },
  rateRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  rateLabel: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  rateName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#000000',
  },
  rateValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#000000',
  },
  rateDescription: {
    fontSize: 14,
    color: '#000000',
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#000000',
    marginVertical: 12,
    marginHorizontal: 8,
  },
  totalRate: {
    flexDirection: 'column',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#EBF5FF',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#3154A5',
    marginVertical: 8,
  },
  totalCalculation: {
    marginBottom: 8,
  },
  totalCalculationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  calculationEquation: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3154A5',
    textAlign: 'center',
  },
  coLogoInline: {
    width: 30,
    height: 30,
    marginLeft: 8,
  },
  calculationBoxes: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flex: 1,
    paddingHorizontal: 0,
  },
  baseRateBox: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    width: 100,
    alignItems: 'center',
    alignSelf: 'flex-start',
  },
  boostersBox: {
    backgroundColor: '#E9D5FF',
    borderColor: '#8B5CF6',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    width: 100,
    alignItems: 'center',
  },
  bonusesBox: {
    backgroundColor: '#D1FAE5',
    borderColor: '#10B981',
    borderWidth: 1,
    borderRadius: 6,
    paddingHorizontal: 8,
    paddingVertical: 5,
    width: 100,
    alignItems: 'center',
    alignSelf: 'flex-end',
  },
  calculationBoxText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#000000',
    textAlign: 'center',
  },
  calculationValueText: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#000000',
    textAlign: 'center',
    marginTop: 2,
  },
  baseRateCard: {
    backgroundColor: '#FEF3C7',
    borderColor: '#F59E0B',
    borderWidth: 1,
  },
  boostersCard: {
    backgroundColor: '#E9D5FF',
    borderColor: '#8B5CF6',
    borderWidth: 1,
  },
  bonusesCard: {
    backgroundColor: '#D1FAE5',
    borderColor: '#10B981',
    borderWidth: 1,
  },
  totalRateLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  totalValueContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  totalRateValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  coLogo: {
    width: 24,
    height: 24,
  },
  totalRateNote: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
    marginBottom: 16,
    fontStyle: 'italic',
    paddingHorizontal: 8,
    textAlign: 'center',
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    gap: 12,
    padding: 16,
  },
  statItem: {
    flex: 1,
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  placeholderContainer: {
    padding: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  placeholderText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
  },
  // Modal styles
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 20,
    width: '90%',
    maxHeight: '80%',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#000000',
    marginBottom: 8,
    textAlign: 'center',
  },
  modalDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
    textAlign: 'center',
  },
  memberList: {
    maxHeight: 200,
    marginBottom: 16,
  },
  memberItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 8,
  },
  memberInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    color: '#000000',
    marginRight: 8,
  },
  statusDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  removeButton: {
    padding: 4,
  },
  addMemberContainer: {
    marginBottom: 16,
  },
  textInput: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    paddingHorizontal: 12,
    paddingVertical: 8,
    fontSize: 16,
    marginBottom: 8,
    backgroundColor: '#FFFFFF',
  },
  addButton: {
    backgroundColor: '#3154A5',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  disconnectButton: {
    backgroundColor: '#EF4444',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
    marginBottom: 16,
  },
  disconnectButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  closeButton: {
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    paddingVertical: 12,
    alignItems: 'center',
  },
  closeButtonText: {
    color: '#374151',
    fontSize: 16,
    fontWeight: '600',
  },
  expirationInfo: {
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#F59E0B',
  },
  expirationText: {
    fontSize: 14,
    color: '#92400E',
    fontWeight: '600',
    textAlign: 'center',
  },
  expiredText: {
    fontSize: 14,
    color: '#DC2626',
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 4,
  },
  // Final CO Display styles
  finalCoDisplay: {
    marginVertical: 16,
    paddingHorizontal: 8,
  },
  finalCoContainer: {
    backgroundColor: '#EBF5FF',
    borderRadius: 12,
    padding: 20,
    borderWidth: 2,
    borderColor: '#3154A5',
    alignItems: 'center',
  },
  finalCoLabel: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#3154A5',
    marginBottom: 8,
  },
  finalCoValueContainer: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  finalCoValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  finalCoUnit: {
    fontSize: 18,
    fontWeight: '600',
    color: '#3154A5',
    marginLeft: 4,
  },
  finalCoDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 20,
  },
  // Offline/Verification styles
  offlineContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    marginTop: 60,
  },
  offlineIconContainer: {
    marginBottom: 24,
  },
  offlineTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#EF4444',
    marginBottom: 16,
    textAlign: 'center',
  },
  offlineDescription: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    lineHeight: 24,
    marginBottom: 12,
  },
  offlineSubDescription: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 32,
  },
  statusInfo: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 16,
    marginBottom: 24,
    width: '100%',
  },
  statusText: {
    fontSize: 14,
    color: '#374151',
    marginBottom: 4,
    textAlign: 'center',
  },
  verifyButton: {
    backgroundColor: '#3154A5',
    borderRadius: 8,
    paddingVertical: 16,
    paddingHorizontal: 32,
    minWidth: 200,
  },
  verifyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
    textAlign: 'center',
  },
});

export default MiningRateScreen; 