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
import { BlurView } from 'expo-blur';
import { RootStackParamList, MainTabParamList } from '../navigation/types';
import { getCurrentUser } from 'aws-amplify/auth';
import ClickService from '../services/ClickService';
import CoinGeckoService from '../services/CoinGeckoService';
import BlockfrostService from '../services/BlockfrostService';
import AdService from '../services/AdService';
import { useTheme } from '../context/ThemeContext';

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
  const { theme } = useTheme();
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

  const isBright = theme === 'bright';
  const containerStyle = isBright ? styles.containerBright : styles.container;
  const headerTextStyle = isBright ? styles.headerTextBright : styles.headerText;
  const balanceTextStyle = isBright ? styles.balanceTextBright : styles.balanceText;
  const countdownTextStyle = isBright ? styles.countdownTextBright : styles.countdownText;
  const nextMiningTextStyle = isBright ? styles.nextMiningTextBright : styles.nextMiningText;
  const windowLabelStyle = isBright ? styles.windowLabelBright : styles.windowLabel;
  const metricValueStyle = isBright ? styles.metricValueBright : styles.metricValue;
  const metricLabelStyle = isBright ? styles.metricLabelBright : styles.metricLabel;

  return (
    <SafeAreaView style={containerStyle}>
      <BlurView intensity={isBright ? 20 : 30} tint={isBright ? 'light' : 'dark'} style={styles.headerBlur}>
        <View style={styles.headerRow}>
          <View style={styles.headerLeft}>
            <Ionicons name="flame" size={16} color="#FFA72E" />
            <Text style={headerTextStyle}>Daily Streak: {dailyStreak}</Text>
            <View style={[styles.dot, isBright && styles.dotBright]} />
            <Text style={headerTextStyle}>1 ADA {adaPrice}</Text>
          </View>
          <View style={styles.headerRight}>
            <TouchableOpacity onPress={handleShare} style={[styles.iconBtn, isBright && styles.iconBtnBright]}>
              <Ionicons name="share-social-outline" size={20} color={isBright ? "#000" : "#fff"} />
            </TouchableOpacity>
            <BlurView intensity={isBright ? 15 : 25} tint={isBright ? 'light' : 'dark'} style={styles.balancePillBlur}>
              <View style={[styles.balancePill, isBright && styles.balancePillBright]}>
                <Ionicons name="cash-outline" size={16} color={isBright ? "#000" : "#fff"} />
                <Text style={balanceTextStyle}>{coBalance} CO</Text>
              </View>
            </BlurView>
          </View>
        </View>
      </BlurView>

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
        
        <Text style={countdownTextStyle}>
          Reset in {timeLeft}{epoch !== null ? ` · Epoch ${epoch}` : ''}
        </Text>
        
        {!isMineAvailable && lastMined && (
          <Text style={nextMiningTextStyle}>
            {getTimeUntilNextMining()}
          </Text>
        )}
      </View>

      <BlurView intensity={isBright ? 15 : 25} tint={isBright ? 'light' : 'dark'} style={styles.epochCardBlur}>
        <View style={[styles.epochCard, isBright && styles.epochCardBright]}>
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
                <Text style={windowLabelStyle}>{w.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </BlurView>

      <View style={styles.metricsSection}>
        <BlurView intensity={isBright ? 15 : 25} tint={isBright ? 'light' : 'dark'} style={styles.metricRowBlur}>
          <View style={[styles.metricRow, isBright && styles.metricRowBright]}>
            <View style={styles.metricItem}>
              <Ionicons name="hand-left-outline" size={24} color="#3154A5" />
              <Text style={metricValueStyle}>{dailyClicks}</Text>
              <Text style={metricLabelStyle}>Clicks</Text>
            </View>
            <View style={styles.metricItem}>
              <Ionicons name="walk-outline" size={24} color="#3154A5" />
              <Text style={metricValueStyle}>{dailySteps.toLocaleString()}</Text>
              <Text style={metricLabelStyle}>Steps</Text>
            </View>
          </View>
        </BlurView>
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
  containerBright: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    paddingTop: Platform.OS === 'web' ? 24 : 0
  },
  headerBlur: {
    marginHorizontal: 16,
    marginTop: 16,
    borderRadius: 16,
    overflow: 'hidden',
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
  headerTextBright: {
    color: '#000',
    fontSize: 13
  },
  dot: { 
    width: 4, 
    height: 4, 
    borderRadius: 2, 
    backgroundColor: '#6B6B80', 
    marginHorizontal: 6 
  },
  dotBright: {
    backgroundColor: '#9CA3AF',
  },
  iconBtn: { 
    width: 36, 
    height: 36, 
    borderRadius: 18, 
    backgroundColor: 'rgba(255,255,255,0.12)', 
    alignItems: 'center', 
    justifyContent: 'center' 
  },
  iconBtnBright: {
    backgroundColor: 'rgba(0,0,0,0.08)',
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
  balancePillBright: {
    backgroundColor: 'rgba(0,0,0,0.08)',
  },
  balancePillBlur: {
    borderRadius: 18,
    overflow: 'hidden',
  },
  balanceText: { 
    color: '#fff', 
    fontWeight: '600' 
  },
  balanceTextBright: {
    color: '#000',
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
  countdownTextBright: {
    marginTop: 6,
    color: '#6B7280',
    fontSize: 12,
  },
  nextMiningText: {
    marginTop: 8,
    color: '#6B7280',
    fontSize: 12,
  },
  nextMiningTextBright: {
    marginTop: 8,
    color: '#9CA3AF',
    fontSize: 12,
  },
  epochCard: { 
    marginHorizontal: 16, 
    backgroundColor: 'rgba(255,255,255,0.06)', 
    borderRadius: 16, 
    padding: 12 
  },
  epochCardBright: {
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
  epochCardBlur: {
    marginHorizontal: 16,
    borderRadius: 16,
    overflow: 'hidden',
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
  windowLabelBright: {
    color: '#6B7280',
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
  metricRowBright: {
    backgroundColor: 'rgba(0,0,0,0.04)',
  },
  metricRowBlur: {
    borderRadius: 16,
    overflow: 'hidden',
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
  metricValueBright: {
    color: '#000',
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 8,
    marginBottom: 4,
  },
  metricLabel: {
    color: '#CFCFE8',
    fontSize: 14,
  },
  metricLabelBright: {
    color: '#6B7280',
    fontSize: 14,
  },
});

export default HomeScreen;

