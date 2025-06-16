import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  TouchableOpacity, 
  ScrollView,
  Alert,
  ActivityIndicator,
  Image,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';

import Card from '../components/Card';
import Button from '../components/Button';
import InputField from '../components/InputField';
import TransactionItem from '../components/TransactionItem';
import AirdropService, { UserAirdropClaim } from '../services/AirdropService';
import CardanoBlockchainService from '../services/CardanoBlockchainService';
import { Auth } from 'aws-amplify';

interface Transaction {
  id: string;
  type: 'mining' | 'referral' | 'gift' | 'purchase';
  amount: number;
  window: number;
  date: Date;
  description: string;
}

interface WindowTransaction {
  window: number;
  amount: number;
  type: 'mining' | 'referral' | 'gift' | 'purchase';
  description: string;
  date: Date;
  isActive: boolean;
}

type RootStackParamList = {
  Wallet: undefined;
  Airdrop: undefined;
  Convert: undefined;
};

type NavigationProp = StackNavigationProp<RootStackParamList>;

const WalletScreen: React.FC = () => {
  const navigation = useNavigation<NavigationProp>();
  const [balance, setBalance] = useState<number>(0);
  const [walletAddress, setWalletAddress] = useState<string>('');
  const [isWalletConnected, setIsWalletConnected] = useState<boolean>(false);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [windowTransactions, setWindowTransactions] = useState<WindowTransaction[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [claimAmount, setClaimAmount] = useState<string>('');
  const [claimLoading, setClaimLoading] = useState<boolean>(false);
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [claimableAirdrops, setClaimableAirdrops] = useState<UserAirdropClaim[]>([]);
  const [airdropLoading, setAirdropLoading] = useState<boolean>(false);
  const [expandedWindows, setExpandedWindows] = useState<{[key: number]: boolean}>({});
  
  // Window constants
  const TOTAL_WINDOWS = 364;
  const INACTIVE_WINDOWS = 274;
  const ACTIVE_WINDOWS = 89;
  const MAX_STREAK = 11;
  const ITEMS_PER_PAGE = 20;

  const loadClaimableAirdrops = async () => {
    try {
      const user = await Auth.currentAuthenticatedUser();
      if (user) {
        const airdrops = await AirdropService.getUserClaimableAirdrops(user.username);
        setClaimableAirdrops(airdrops);
      }
    } catch (error) {
      console.error('Error loading claimable airdrops:', error);
    }
  };

  useEffect(() => {
    // Load data immediately
    const loadData = async () => {
      await loadClaimableAirdrops();
      
      // Generate window-based transaction data with individual calculations for 21 windows
      const windowData: WindowTransaction[] = [];
      const currentWindow = 364;
      const totalWindows = 21; // 21 days of activity
      
      let totalCO = 0;
      
      // Generate data for 21 windows (364 down to 344)
      for (let i = 0; i < totalWindows; i++) {
        const windowNum = currentWindow - i;
        const daysSinceStart = i;
        
        // Daily variations in activity (deterministic based on window number)
        const dailySteps = 8000 + ((windowNum * 17) % 8000); // Deterministic steps between 8k-16k
        const dailyClicks = 50 + ((windowNum * 7) % 100); // Deterministic clicks between 50-150
        
        // Calculate base rate for this specific day
        const onlineRate = 10; // Fixed 10 CO for being online
        const stepsRate = (dailySteps / 1000) * 0.1; // 0.1 CO per 1000 steps
        const clicksRate = (dailyClicks / 1000) * 0.01; // 0.01 CO per 1000 clicks
        const baseRate = onlineRate + stepsRate + clicksRate;
        
        // Boosters (consistent across all windows)
        const boosters = 2.87; // 1 (online) + 1 (circle) + 0.87 (bonds)
        
        // Bonuses (streak builds up daily, capped at 20 days for 100%)
        const streakDays = Math.min(totalWindows - daysSinceStart, 20); // Reverse: newer windows have higher streak
        const streakBonus = streakDays * 0.05; // 5% per day
        const bonuses = 1 + 0.187 + streakBonus; // 1 (online) + 0.187 (shares) + streak
        
        // Calculate total CO for this window
        const windowCO = baseRate * boosters * bonuses;
        totalCO += windowCO;
        
        const baseDate = new Date();
        baseDate.setDate(baseDate.getDate() - i);
        
        windowData.push({
          window: windowNum,
          amount: windowCO,
          type: windowNum % 10 === 0 ? 'referral' : 'mining', // Every 10th window is referral
          description: `Daily mining: ${dailySteps.toLocaleString()} steps, ${dailyClicks} clicks, ${streakDays}-day streak`,
          date: baseDate,
          isActive: true
        });
      }
      
      // Scale total to be 1167.18
      const targetTotal = 1167.18;
      const scaleFactor = targetTotal / totalCO;
      windowData.forEach(window => {
        window.amount = window.amount * scaleFactor;
      });
      
      setBalance(targetTotal);
      setWindowTransactions(windowData.sort((a, b) => b.window - a.window));
    };
    
    loadData();
  }, []);

  const connectWallet = async () => {
    try {
      setLoading(true);
    // In a real app, this would integrate with a Cardano wallet
      await new Promise(resolve => setTimeout(resolve, 1000)); // Simulate wallet connection
      
      const mockWalletAddress = 'addr1qxy8m9h80pfz73hmxvhwehyaunnfnl05xhyczmzajf3jn5phqf950gzp6g3g39rz4l0c8yt2lmzc3l58qmeymm7tjcs2j0yyn';
      setWalletAddress(mockWalletAddress);
    setIsWalletConnected(true);
      
      Alert.alert(
        'Wallet Connected',
        'Your Cardano wallet has been successfully connected.'
      );
    } catch (error) {
      Alert.alert(
        'Connection Failed',
        'Failed to connect wallet. Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const disconnectWallet = () => {
    Alert.alert(
      'Disconnect Wallet',
      'Are you sure you want to disconnect your wallet? You will need to reconnect it to claim tokens.',
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Disconnect',
          onPress: () => {
            setWalletAddress('');
            setIsWalletConnected(false);
            Alert.alert('Wallet Disconnected', 'Your wallet has been successfully disconnected.');
          },
          style: 'destructive'
        }
      ]
    );
  };

  const handleClaim = async () => {
    try {
    const amount = parseFloat(claimAmount);
    if (isNaN(amount) || amount <= 0) {
        Alert.alert('Invalid Amount', 'Please enter a valid amount greater than 0.');
      return;
    }
    
    if (amount > balance) {
        Alert.alert('Insufficient Balance', `Your claim amount (${amount} CO) exceeds your available balance (${balance} CO).`);
      return;
    }
    
      if (!isWalletConnected || !walletAddress) {
        Alert.alert(
          'Wallet Not Connected',
          'Please connect a Cardano wallet first to claim your tokens.',
          [
            {
              text: 'Cancel',
              style: 'cancel'
            },
            {
              text: 'Connect Wallet',
              onPress: connectWallet
            }
          ]
        );
      return;
    }
    
    setClaimLoading(true);
    
      // Simulate claim process
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      // Update balance
      setBalance(prevBalance => {
        const newBalance = prevBalance - amount;
        if (newBalance < 0) throw new Error('Insufficient balance');
        return newBalance;
      });
      
      // Add window transaction
      const newWindowTransaction: WindowTransaction = {
        window: TOTAL_WINDOWS + 1,
        type: 'mining',
        amount,
        date: new Date(),
        description: `Claimed ${amount} CO tokens to wallet`,
        isActive: true
      };
      
      setWindowTransactions(prevTransactions => [newWindowTransaction, ...prevTransactions]);
      setClaimAmount('');
      
      Alert.alert(
        'Claim Successful',
        `You have successfully claimed ${amount} CO tokens to your Cardano wallet.`
      );
    } catch (error) {
      Alert.alert(
        'Claim Failed',
        error instanceof Error ? error.message : 'There was an error processing your claim. Please try again.'
      );
    } finally {
      setClaimLoading(false);
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const getTransactionIcon = (type: Transaction['type']) => {
    switch (type) {
      case 'mining':
        return <Ionicons name="hammer" size={24} color="#3154A5" />;
      case 'referral':
        return <Ionicons name="people-outline" size={24} color="#3154A5" />;
      case 'gift':
        return <Ionicons name="gift" size={24} color="#3154A5" />;
      case 'purchase':
        return <Ionicons name="card-outline" size={24} color="#3154A5" />;
      default:
        return <Ionicons name="ellipsis-horizontal-circle" size={24} color="#3154A5" />;
    }
  };

  const getTransactionLabel = (type: Transaction['type']) => {
    switch (type) {
      case 'mining':
        return 'Mining Reward';
      case 'referral':
        return 'Referral Bonus';
      case 'gift':
        return 'Welcome Bonus';
      case 'purchase':
        return 'Profile Upgrade';
      default:
        return 'Transaction';
    }
  };

  const getPaginatedWindows = () => {
    const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
    const endIndex = startIndex + ITEMS_PER_PAGE;
    return windowTransactions.slice(startIndex, endIndex);
  };

  const getTotalPages = () => {
    return Math.ceil(windowTransactions.length / ITEMS_PER_PAGE);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const renderPaginationControls = () => {
    const totalPages = getTotalPages();
    if (totalPages <= 1) return null;

    const pageNumbers = [];
    for (let i = 1; i <= totalPages; i++) {
      pageNumbers.push(i);
    }

    return (
      <View style={styles.paginationContainer}>
        {pageNumbers.map(page => (
          <TouchableOpacity
            key={page}
            style={[
              styles.paginationButton,
              currentPage === page && styles.paginationButtonActive
            ]}
            onPress={() => handlePageChange(page)}
          >
            <Text style={[
              styles.paginationText,
              currentPage === page && styles.paginationTextActive
            ]}>
              {page}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    );
  };

  const renderWindowTransactions = () => {
    const paginatedWindows = getPaginatedWindows();

    return paginatedWindows.map(windowTx => (
      <View key={windowTx.window} style={styles.windowRow}>
        <View style={styles.windowInfo}>
          <View style={styles.windowHeader}>
            <Text style={styles.windowNumber}>Window {windowTx.window}</Text>
            <View style={styles.windowRightSection}>
              <Text style={[
                styles.transactionAmount,
                { color: windowTx.amount >= 0 ? '#10B981' : '#EF4444' }
              ]}>
                +{windowTx.amount.toFixed(2)} CO
              </Text>
              <TouchableOpacity 
                style={styles.dropdownButton}
                onPress={() => toggleWindowExpansion(windowTx.window)}
              >
                <Ionicons 
                  name={expandedWindows[windowTx.window] ? "chevron-down" : "chevron-forward"} 
                  size={16} 
                  color="#6B7280" 
                />
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </View>
    ));
  };

  const toggleWindowExpansion = (windowNumber: number) => {
    setExpandedWindows(prev => ({
      ...prev,
      [windowNumber]: !prev[windowNumber]
    }));
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.balanceCard}>
          <View style={styles.balanceTextContainer}>
            <Text style={styles.balanceLabel}>Your CO Balance</Text>
            <View style={styles.balanceAmountContainer}>
              <Image 
                source={require('../../assets/BalanceDashboard/trueCOlogo.png')}
                style={styles.balanceLogo}
              />
              <Text style={styles.balanceAmount}>{balance.toFixed(2)}</Text>
            </View>
          </View>
        </View>
        
        <Card title="Claim">
          <View style={styles.walletContent}>
            {isWalletConnected ? (
              <>
                <View style={styles.addressContainer}>
                  <Text style={styles.addressLabel}>Connected Wallet</Text>
                  <Text style={styles.addressValue}>
                    {`${walletAddress.substr(0, 12)}...${walletAddress.substr(-8)}`}
                  </Text>
                </View>
                <TouchableOpacity 
                  style={styles.disconnectButton}
                  onPress={disconnectWallet}
                >
                  <Text style={styles.disconnectText}>Disconnect</Text>
                </TouchableOpacity>
              </>
            ) : (
              <View style={styles.connectContainer}>
                <Text style={styles.connectText}>
                  Connect your Cardano wallet to claim CO tokens
                </Text>
                <Button
                  title="Connect Wallet"
                  onPress={connectWallet}
                  style={styles.connectButton}
                />
              </View>
            )}
            
            {isWalletConnected && (
              <View style={styles.claimContainer}>
                <Text style={styles.claimTitle}>Claim CO Tokens</Text>
                <Text style={styles.burnWarning}>50% of CO claimed is burnt!</Text>
                <InputField
                  label="Amount"
                  placeholder="Enter amount to claim"
                  value={claimAmount}
                  onChangeText={setClaimAmount}
                  keyboardType="numeric"
                />
                <Button
                  title="Claim to Wallet"
                  onPress={handleClaim}
                  loading={claimLoading}
                  disabled={!claimAmount || parseFloat(claimAmount) <= 0 || parseFloat(claimAmount) > balance}
                  style={styles.claimButton}
                />
              </View>
            )}
          </View>
        </Card>

        <View style={styles.actionsContainer}>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => navigation.navigate('Airdrop')}
          >
            <Ionicons name="gift-outline" size={24} color="#3154A5" />
            <Text style={styles.actionText}>Airdrop</Text>
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.actionButton}
            onPress={() => navigation.navigate('Convert')}
          >
            <Ionicons name="swap-horizontal" size={24} color="#3154A5" />
            <Text style={styles.actionText}>Convert</Text>
          </TouchableOpacity>
        </View>
        
        <Card>
          <View style={styles.transactionHeader}>
            <Text style={styles.transactionTitle}>Transaction History</Text>
            {renderPaginationControls()}
          </View>
          <View style={styles.transactionsContainer}>
            {windowTransactions.length > 0 ? (
              renderWindowTransactions()
            ) : (
              <Text style={styles.emptyText}>No transactions found</Text>
            )}
          </View>
        </Card>
      </ScrollView>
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
  balanceCard: {
    borderRadius: 16,
    marginBottom: 16,
    backgroundColor: '#3154A5',
    height: 144,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
    elevation: 5,
  },
  balanceTextContainer: {
    padding: 24,
    height: '100%',
    justifyContent: 'center',
    alignItems: 'center',
  },
  balanceAmountContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 8,
  },
  balanceLogo: {
    width: 32,
    height: 32,
    marginRight: 12,
  },
  balanceLabel: {
    fontSize: 16,
    color: '#FFFFFF',
    marginBottom: 8,
    opacity: 0.9,
  },
  balanceAmount: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  walletContent: {
    padding: 16,
  },
  addressContainer: {
    marginBottom: 16,
  },
  addressLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  addressValue: {
    fontSize: 16,
    color: '#333333',
  },
  disconnectButton: {
    alignSelf: 'flex-end',
  },
  disconnectText: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '500',
  },
  connectContainer: {
    alignItems: 'center',
    padding: 16,
  },
  connectText: {
    textAlign: 'center',
    marginBottom: 16,
    color: '#6B7280',
  },
  connectButton: {
    minWidth: 200,
  },
  claimContainer: {
    marginTop: 20,
    padding: 16,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
  },
  claimTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 16,
  },
  claimButton: {
    marginTop: 8,
  },
  burnWarning: {
    color: '#EF4444',
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 16,
  },
  transactionsContainer: {
    marginTop: 8,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    padding: 16,
  },
  actionsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginVertical: 24,
  },
  actionButton: {
    alignItems: 'center',
    padding: 16,
    borderRadius: 12,
    backgroundColor: '#FFFFFF',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 2,
    width: '45%',
  },
  actionText: {
    marginTop: 8,
    fontSize: 12,
    color: '#333333',
  },
  dayGroup: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    marginBottom: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  dayHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#F9FAFB',
  },
  dayHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dayDate: {
    fontSize: 16,
    fontWeight: '600',
    color: '#374151',
    marginRight: 12,
  },
  dayTotal: {
    fontSize: 14,
    color: '#6B7280',
  },
  dayTransactions: {
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  transactionDetail: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  transactionIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EBF5FF',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  transactionInfo: {
    flex: 1,
  },
  transactionType: {
    fontSize: 14,
    fontWeight: '500',
    color: '#374151',
    marginBottom: 2,
  },
  transactionDescription: {
    fontSize: 12,
    color: '#6B7280',
  },
  transactionAmount: {
    fontSize: 16,
    fontWeight: '600',
  },
  transactionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
  },
  transactionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
  },
  paginationContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  paginationButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  paginationButtonActive: {
    backgroundColor: '#3154A5',
    borderColor: '#3154A5',
  },
  paginationText: {
    fontSize: 14,
    color: '#6B7280',
    fontWeight: '500',
  },
  paginationTextActive: {
    color: '#FFFFFF',
  },
  windowRow: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    marginBottom: 8,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  windowInfo: {
    padding: 16,
  },
  windowHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  windowNumber: {
    fontSize: 16,
    fontWeight: '600',
    color: '#3154A5',
  },
  windowRightSection: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  dropdownButton: {
    padding: 4,
    borderRadius: 4,
    backgroundColor: '#F3F4F6',
  },
  windowDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  windowCalculation: {
    fontSize: 11,
    color: '#9CA3AF',
    fontStyle: 'italic',
  },
  windowDate: {
    fontSize: 14,
    color: '#6B7280',
  },
});

export default WalletScreen; 