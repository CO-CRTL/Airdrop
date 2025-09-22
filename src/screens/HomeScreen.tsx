import React, { useState, useEffect, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  SafeAreaView,
  Platform,
  Share as RNShare
} from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { StackNavigationProp } from '@react-navigation/stack';
import { Ionicons } from '@expo/vector-icons';
import { RootStackParamList, MainTabParamList } from '../navigation/types';
import { getCurrentUser } from 'aws-amplify/auth';
import ClickService from '../services/ClickService';
import CoinGeckoService from '../services/CoinGeckoService';
import BlockfrostService from '../services/BlockfrostService';
import AdService from '../services/AdService';

type HomeScreenNavigationProp = StackNavigationProp<RootStackParamList & { 
  Main: {
    screen?: keyof MainTabParamList;
    params?: {
      activeTab?: 'wallet' | 'dispenser' | 'claim';
      selectedToken?: string;
      timeRange?: string;
    };
  } | undefined
}, 'Main'>;

const days = ['Tue','Wed','Thu','Fri','Sat','Sun','Mon'];

const HomeScreen: React.FC = () => {
  const navigation = useNavigation<HomeScreenNavigationProp>();
  const [isMineAvailable, setIsMineAvailable] = useState(true);
  const [lastMined, setLastMined] = useState<Date | null>(null);
  const [adaPrice, setAdaPrice] = useState<string>('-');
  const [coBalance, setCoBalance] = useState<string>('0');
  const [epoch, setEpoch] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState<string>('');
  const [dailyStreak, setDailyStreak] = useState<number>(0);
  const [dailyClicks, setDailyClicks] = useState<number>(0);
  const [dailySteps, setDailySteps] = useState<number>(0);

  useEffect(() => {
    const svc = CoinGeckoService.getInstance();
    svc.getCoinPrice('cardano').then(p => setAdaPrice(svc.formatPrice(p))).catch(() => setAdaPrice('-'));
    
    // Fetch epoch info
    const bf = BlockfrostService.getInstance();
    bf.getLatestEpoch().then(info => {
      if (info) {
        setEpoch(info.epoch);
      }
    }).catch(() => undefined);

    // Load user data
    loadUserData();
  }, []);

  const loadUserData = async () => {
    try {
      const user = await getCurrentUser();
      if (user) {
        // Load daily streak, CO balance, clicks, steps from your existing services
        // This is a placeholder - integrate with your actual data services
        setDailyStreak(7); // Example
        setCoBalance('1,234.56'); // Example
        setDailyClicks(42); // Example
        setDailySteps(8500); // Example
      }
    } catch (error) {
      console.error('Error loading user data:', error);
    }
  };

  // Compute window reset countdown: 24h windows resetting 02:00 UTC
  useEffect(() => {
    const calc = () => {
      const now = new Date();
      const utcY = now.getUTCFullYear();
      const utcM = now.getUTCMonth();
      const utcD = now.getUTCDate();
      const reset = new Date(Date.UTC(utcY, utcM, utcD, 2, 0, 0, 0)); // 02:00 UTC today
      let next = reset;
      if (now >= reset) {
        next = new Date(reset.getTime() + 24 * 60 * 60 * 1000);
      }
      const diff = next.getTime() - now.getTime();
      const h = Math.floor(diff / 3600000);
      const m = Math.floor((diff % 3600000) / 60000);
      const s = Math.floor((diff % 60000) / 1000);
      setTimeLeft(`${h.toString().padStart(2,'0')}:${m.toString().padStart(2,'0')}:${s.toString().padStart(2,'0')}`);
    };
    calc();
    const id = setInterval(calc, 1000);
    return () => clearInterval(id);
  }, []);

  const handleMine = async () => {
    if (!isMineAvailable) return;
    
    const ok = await AdService.getInstance().showRewardedAd();
    if (ok) {
      await ClickService.recordClick('mining', { source: 'HomeMiningRing' });
      setLastMined(new Date());
      setIsMineAvailable(false);
    }
  };

  const handleShare = async () => {
    try {
      await RNShare.share({
        message: 'Check out this cool mining app!',
        title: 'CO Mining App'
      });
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const epochWindows = useMemo(() => {
    // Calculate which day of the 5-day epoch we're in
    const now = new Date();
    const utcDay = now.getUTCDay(); // 0 = Sunday, 1 = Monday, etc.
    const epochDay = (utcDay + 1) % 7; // Convert to Tue=0, Wed=1, etc.
    
    return days.map((day, idx) => ({
      key: day + idx,
      label: day,
      online: idx <= epochDay, // Show as online for current and past days
      isCurrent: idx === epochDay
    }));
  }, []);

  const getMiningButtonText = () => {
    if (isMineAvailable) return 'MINE CO TODAY';
    return 'MINED TODAY';
  };

  const getTimeUntilNextMining = () => {
    if (!lastMined) return '';
    
    const now = new Date();
    const nextMiningTime = new Date(lastMined);
    nextMiningTime.setDate(nextMiningTime.getDate() + 1);
    
    const diffMs = nextMiningTime.getTime() - now.getTime();
    if (diffMs <= 0) return '';
    
    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return `Available in ${diffHrs}h ${diffMins}m`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.headerLeft}>
          <Ionicons name="flame" size={16} color="#FFA72E" />
          <Text style={styles.headerText}>Daily Streak: {dailyStreak}</Text>
          <View style={styles.dot} />
          <Text style={styles.headerText}>1 ADA {adaPrice}</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={handleShare} style={styles.iconBtn}>
            <Ionicons name="share-social-outline" size={20} color="#fff" />
          </TouchableOpacity>
          <View style={styles.balancePill}>
            <Ionicons name="cash-outline" size={16} color="#fff" />
            <Text style={styles.balanceText}>{coBalance} CO</Text>
          </View>
        </View>
      </View>

      <View style={styles.ringSection}>
        <TouchableOpacity
          style={[
            styles.miningRing,
            !isMineAvailable && styles.miningRingDisabled,
          ]}
          onPress={handleMine}
          disabled={!isMineAvailable}
        >
          <View style={styles.miningRingInner}>
            <Text style={styles.miningRingText}>
              {getMiningButtonText()}
            </Text>
            <Text style={styles.coTodayLabel}>CO today</Text>
          </View>
        </TouchableOpacity>
        
        <Text style={styles.countdownText}>
          Reset in {timeLeft}{epoch !== null ? ` · Epoch ${epoch}` : ''}
        </Text>
        
        {!isMineAvailable && lastMined && (
          <Text style={styles.nextMiningText}>
            {getTimeUntilNextMining()}
          </Text>
        )}
      </View>

      <View style={styles.epochCard}>
        <View style={styles.epochRow}>
          {epochWindows.map((w) => (
            <TouchableOpacity 
              key={w.key} 
              onPress={() => navigation.navigate('Main', { screen: 'Connect' })} 
              style={styles.windowDotWrap}
            >
              <View style={[
                styles.windowDot, 
                w.online && styles.windowDotOn,
                w.isCurrent && styles.windowDotCurrent
              ]}>
                {w.online && <Ionicons name="checkmark" size={16} color="#fff" />}
              </View>
              <Text style={styles.windowLabel}>{w.label}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>

      <View style={styles.metricsSection}>
        <View style={styles.metricRow}>
          <View style={styles.metricItem}>
            <Ionicons name="hand-left-outline" size={24} color="#3154A5" />
            <Text style={styles.metricValue}>{dailyClicks}</Text>
            <Text style={styles.metricLabel}>Clicks</Text>
          </View>
          <View style={styles.metricItem}>
            <Ionicons name="walk-outline" size={24} color="#3154A5" />
            <Text style={styles.metricValue}>{dailySteps.toLocaleString()}</Text>
            <Text style={styles.metricLabel}>Steps</Text>
          </View>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { 
    flex: 1, 
    backgroundColor: '#0E0B2B', 
    paddingTop: Platform.OS === 'web' ? 24 : 0 
  },
  headerRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between', 
    alignItems: 'center', 
    paddingHorizontal: 16, 
    paddingTop: 16 
  },
  headerLeft: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8 
  },
  headerRight: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 8 
  },
  headerText: { 
    color: '#fff', 
    fontSize: 13 
  },
  dot: { 
    width: 4, 
    height: 4, 
    borderRadius: 2, 
    backgroundColor: '#6B6B80', 
    marginHorizontal: 6 
  },
  iconBtn: { 
    width: 36, 
    height: 36, 
    borderRadius: 18, 
    backgroundColor: 'rgba(255,255,255,0.12)', 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  balancePill: { 
    flexDirection: 'row', 
    alignItems: 'center', 
    gap: 6, 
    backgroundColor: 'rgba(255,255,255,0.12)', 
    paddingHorizontal: 10, 
    paddingVertical: 6, 
    borderRadius: 18 
  },
  balanceText: { 
    color: '#fff', 
    fontWeight: '600' 
  },
  ringSection: { 
    alignItems: 'center', 
    paddingVertical: 18 
  },
  miningRing: {
    width: 200,
    height: 200,
    borderRadius: 100,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
    marginBottom: 8,
  },
  miningRingDisabled: {
    backgroundColor: '#6B7280',
  },
  miningRingInner: {
    width: 160,
    height: 160,
    borderRadius: 80,
    backgroundColor: '#2A4C99',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  miningRingText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 4,
  },
  coTodayLabel: { 
    color: '#fff', 
    opacity: 0.8,
    fontSize: 14
  },
  countdownText: { 
    marginTop: 6, 
    color: '#CFCFE8', 
    fontSize: 12 
  },
  nextMiningText: {
    marginTop: 8,
    color: '#6B7280',
    fontSize: 12,
  },
  epochCard: { 
    marginHorizontal: 16, 
    backgroundColor: 'rgba(255,255,255,0.06)', 
    borderRadius: 16, 
    padding: 12 
  },
  epochRow: { 
    flexDirection: 'row', 
    justifyContent: 'space-between' 
  },
  windowDotWrap: { 
    alignItems: 'center', 
    flex: 1 
  },
  windowDot: { 
    width: 32, 
    height: 32, 
    borderRadius: 16, 
    borderWidth: 2, 
    borderColor: '#b9b6ff33', 
    backgroundColor: 'transparent',
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 6
  },
  windowDotOn: { 
    backgroundColor: '#6B63FF',
    borderColor: '#6B63FF'
  },
  windowDotCurrent: {
    borderColor: '#FFA72E',
    borderWidth: 3,
  },
  windowLabel: { 
    color: '#d7d6ff', 
    fontSize: 12
  },
  metricsSection: { 
    marginTop: 16, 
    paddingHorizontal: 16 
  },
  metricRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    backgroundColor: 'rgba(255,255,255,0.06)',
    borderRadius: 16,
    padding: 16,
  },
  metricItem: {
    alignItems: 'center',
    flex: 1,
  },
  metricValue: {
    color: '#fff',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 4,
  },
  metricLabel: {
    color: '#CFCFE8',
    fontSize: 14,
  },
});

export default HomeScreen;

