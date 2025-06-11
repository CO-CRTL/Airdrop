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
  date: Date;
  description: string;
}

interface GroupedTransactions {
  date: string;
  totalAmount: number;
  transactions: Transaction[];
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
  const [loading, setLoading] = useState<boolean>(true);
  const [claimAmount, setClaimAmount] = useState<string>('');
  const [claimLoading, setClaimLoading] = useState<boolean>(false);
  const [expanded, setExpanded] = useState(false);
  const [expandedDays, setExpandedDays] = useState<Set<string>>(new Set());
  const [claimableAirdrops, setClaimableAirdrops] = useState<UserAirdropClaim[]>([]);
  const [airdropLoading, setAirdropLoading] = useState<boolean>(false);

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
    // Simulate loading data
    const loadData = async () => {
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      setBalance(335.75);
      await loadClaimableAirdrops();
      setTransactions([
        {
          id: '1',
          type: 'mining',
          amount: 12.5,
          date: new Date(Date.now() - 86400000), // 1 day ago
          description: 'Daily mining reward'
        },
        {
          id: '2',
          type: 'referral',
          amount: 25,
          date: new Date(Date.now() - 86400000 * 3), // 3 days ago
          description: 'Referral bonus - user123'
        },
        {
          id: '7',
          type: 'mining',
          amount: 11.75,
          date: new Date(Date.now() - 86400000 * 3), // 3 days ago
          description: 'Daily mining reward'
        },
        {
          id: '3',
          type: 'mining',
          amount: 10.25,
          date: new Date(Date.now() - 86400000 * 4), // 4 days ago
          description: 'Daily mining reward'
        },
        {
          id: '8',
          type: 'mining',
          amount: 12.25,
          date: new Date(Date.now() - 86400000 * 7), // 7 days ago
          description: 'Daily mining reward'
        },
        {
          id: '5',
          type: 'mining',
          amount: 11.5,
          date: new Date(Date.now() - 86400000 * 8), // 8 days ago
          description: 'Daily mining reward'
        }
      ]);
      setLoading(false);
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
      
      // Add transaction
      const newTransaction: Transaction = {
        id: Date.now().toString(),
        type: 'mining',
        amount,
        date: new Date(),
        description: `Claimed ${amount} CO tokens to wallet`
      };
      
      setTransactions(prevTransactions => [newTransaction, ...prevTransactions]);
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

  const groupTransactionsByDay = (transactions: Transaction[]): GroupedTransactions[] => {
    const groups: { [key: string]: Transaction[] } = {};
    
    transactions.forEach(transaction => {
      const dateStr = formatDate(transaction.date);
      if (!groups[dateStr]) {
        groups[dateStr] = [];
      }
      groups[dateStr].push(transaction);
    });

    return Object.entries(groups).map(([date, transactions]) => ({
      date,
      totalAmount: transactions.reduce((sum, t) => sum + t.amount, 0),
      transactions: transactions.sort((a, b) => b.date.getTime() - a.date.getTime())
    })).sort((a, b) => {
      const dateA = new Date(a.transactions[0].date);
      const dateB = new Date(b.transactions[0].date);
      return dateB.getTime() - dateA.getTime();
    });
  };

  const toggleDayExpanded = (date: string) => {
    setExpandedDays(prev => {
      const newSet = new Set(prev);
      if (newSet.has(date)) {
        newSet.delete(date);
      } else {
        newSet.add(date);
      }
      return newSet;
    });
  };

  const renderDailyTransactions = () => {
    const groupedTransactions = groupTransactionsByDay(transactions);

    return groupedTransactions.map(group => (
      <View key={group.date} style={styles.dayGroup}>
        <TouchableOpacity 
          style={styles.dayHeader}
          onPress={() => toggleDayExpanded(group.date)}
        >
          <View style={styles.dayHeaderLeft}>
            <Text style={styles.dayDate}>{group.date}</Text>
            <Text style={styles.dayTotal}>
              {group.totalAmount.toFixed(2)} CO
            </Text>
          </View>
          <Ionicons 
            name={expandedDays.has(group.date) ? "chevron-up" : "chevron-down"} 
            size={24} 
            color="#3154A5" 
          />
        </TouchableOpacity>
        
        {expandedDays.has(group.date) && (
          <View style={styles.dayTransactions}>
            {group.transactions.map(transaction => (
              <View key={transaction.id} style={styles.transactionDetail}>
                <View style={styles.transactionIcon}>
                  {getTransactionIcon(transaction.type)}
                </View>
                <View style={styles.transactionInfo}>
                  <Text style={styles.transactionType}>
                    {getTransactionLabel(transaction.type)}
                  </Text>
                  <Text style={styles.transactionDescription}>
                    {transaction.description}
                  </Text>
                </View>
                <Text style={[
                  styles.transactionAmount,
                  { color: transaction.amount >= 0 ? '#10B981' : '#EF4444' }
                ]}>
                  {transaction.amount >= 0 ? '+' : ''}{transaction.amount.toFixed(2)}
                </Text>
              </View>
            ))}
          </View>
        )}
      </View>
    ));
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.loadingContainer}>
        <ActivityIndicator size="large" color="#3154A5" />
        <Text style={styles.loadingText}>Loading wallet data...</Text>
      </SafeAreaView>
    );
  }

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
        
        <Card title="Cardano Wallet">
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

        {isWalletConnected && (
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
        )}
        
        <Card title="Transaction History">
          <View style={styles.transactionsContainer}>
            {transactions.length > 0 ? (
              renderDailyTransactions()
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
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#F3F4F6',
  },
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#6B7280',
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
});

export default WalletScreen; 