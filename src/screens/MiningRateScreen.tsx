import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView, 
  TouchableOpacity, 
  Image,
  ScrollView,
  Platform
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Share } from 'react-native';
import LanguageSelector from '../components/LanguageSelector';

import Card from '../components/Card';
import ProgressBar from '../components/ProgressBar';

interface MiningRates {
  baseRates: {
    online: number;
    walking: {
      stepsRequired: number;
      ratePerStep: number;
      total: number;
    };
    clicking: {
      ratePerClick: number;
      clicks: number;
      total: number;
      clicksRequired: number;
    };
  };
  boosters: {
    online: number;
    circleOfTrust: {
      members: number;
      ratePerMember: number;
      total: number;
    };
    bonds: {
      count: number;
      ratePerBond: number;
      total: number;
    };
  };
  bonuses: {
    online: number;
    shares: {
      count: number;
      ratePerShare: number;
      total: number;
    };
    dailyStreak: {
      days: number;
      ratePerDay: number;
      total: number;
      maxBonus: number;
    };
  };
}

const MiningRateScreen: React.FC = () => {
  const [circleSize, setCircleSize] = useState<number>(2);
  const [maxCircleSize, setMaxCircleSize] = useState<number>(7);
  const [showExactMiningBonus, setShowExactMiningBonus] = useState<boolean>(false);
  const [dailyStreak, setDailyStreak] = useState<number>(20); // Current daily streak
  const [selectedLanguage, setSelectedLanguage] = useState<string>('EN');
  const [isSharePressed, setIsSharePressed] = useState<boolean>(false);
  const [miningRates, setMiningRates] = useState<MiningRates>({
    baseRates: {
      online: 10,
      walking: {
        stepsRequired: 10,
        ratePerStep: 0.1,
        total: 1
      },
      clicking: {
        ratePerClick: 0.01,
        clicks: 1,
        total: 0.01,
        clicksRequired: 1000
      }
    },
    boosters: {
      online: 1, // 100%
      circleOfTrust: {
        members: 7,
        ratePerMember: 0.142857142857, // 14.2857142857%
        total: 1 // 100%
      },
      bonds: {
        count: 87,
        ratePerBond: 0.01, // 0.1
        total: 0.87
      }
    },
    bonuses: {
      online: 1,
      shares: {
        count: 187,
        ratePerShare: 0.001, // 0.1%
        total: 0.187 // 18.7%
      },
      dailyStreak: {
        days: 20,
        ratePerDay: 0.05, // 5% per day
        total: 1.0, // 100% (20 days * 5% capped)
        maxBonus: 1.0 // 100% cap
      }
    }
  });
  
  useEffect(() => {
    // Calculate daily streak bonus
    const calculateStreakBonus = (days: number) => {
      const bonus = days * 0.05; // 5% per day
      return Math.min(bonus, 1.0); // Cap at 100%
    };

    // Update mining rates with calculated streak bonus
    setMiningRates(prev => ({
      ...prev,
      bonuses: {
        ...prev.bonuses,
        dailyStreak: {
          days: dailyStreak,
          ratePerDay: 0.05,
          total: calculateStreakBonus(dailyStreak),
          maxBonus: 1.0
        }
      }
    }));
  }, [dailyStreak]);

  const calculateTotalMiningRate = () => {
    const { baseRates, boosters, bonuses } = miningRates;
    const baseTotal = baseRates.online + baseRates.walking.total + baseRates.clicking.total;
    const boosterMultiplier = boosters.online + boosters.circleOfTrust.total + boosters.bonds.total;
    const bonusMultiplier = bonuses.online + bonuses.shares.total + bonuses.dailyStreak.total;
    
    return baseTotal * boosterMultiplier * bonusMultiplier;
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
    const { baseRates, boosters, bonuses } = miningRates;
    const baseTotal = baseRates.online + baseRates.walking.total + baseRates.clicking.total;
    const boosterMultiplier = boosters.online + boosters.circleOfTrust.total + boosters.bonds.total;
    const bonusMultiplier = bonuses.online + bonuses.shares.total + bonuses.dailyStreak.total;
    const total = baseTotal * boosterMultiplier * bonusMultiplier;
    
    return {
      baseTotal: baseTotal.toFixed(2),
      boosterMultiplier: boosterMultiplier.toFixed(2),
      bonusMultiplier: (bonusMultiplier * 100).toFixed(1) + '%',
      total: total.toFixed(2)
    };
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.topHeader}>
          <View style={styles.onlineIndicator}>
            <View style={styles.onlineDot} />
            <Text style={styles.onlineText}>12,435 Online</Text>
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

        <Card title="Base Rate" style={styles.baseRateCard}>
          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="power-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Online</Text>
              </View>
              <Text style={styles.rateValue}>{miningRates.baseRates.online}</Text>
            </View>
            <Text style={styles.rateDescription}>
              Verify to get online, fixed rate at 10 CO.
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="footsteps-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Walking</Text>
              </View>
              <Text style={styles.rateValue}>
                {miningRates.baseRates.walking.stepsRequired} x {miningRates.baseRates.walking.ratePerStep} = {miningRates.baseRates.walking.total}
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              Physically walk to register steps. Each 1000 steps accounts for 0.1 CO
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="finger-print-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Clicking</Text>
              </View>
              <Text style={styles.rateValue}>
                {miningRates.baseRates.clicking.clicks} x {miningRates.baseRates.clicking.ratePerClick} = {miningRates.baseRates.clicking.total}
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              Manually click to earn 0.01 CO every 1000 clicks. Clicks are timegated at 1 click per second.
            </Text>
          </View>
        </Card>

        <Card title="Boosters" style={styles.boostersCard}>
          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="power-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Online</Text>
              </View>
              <Text style={styles.rateValue}>{miningRates.boosters.online}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="people-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Circle of Trust</Text>
              </View>
              <Text style={styles.rateValue}>
                {miningRates.boosters.circleOfTrust.members} x {miningRates.boosters.circleOfTrust.ratePerMember * 100} = {miningRates.boosters.circleOfTrust.total}
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              You must have 7 members online each window to be dispensed CNA airdrops, the magic number Snek has cemented in Cardano culture.
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="git-merge-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Bonds</Text>
              </View>
              <Text style={styles.rateValue}>
                {miningRates.boosters.bonds.count} x {miningRates.boosters.bonds.ratePerBond} = {miningRates.boosters.bonds.total}
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              The Player has declared bonds with {miningRates.boosters.bonds.count} other online users. Bonds are the platform's friends list. Once you have 100 bonds online each window you receive the max booster.
            </Text>
          </View>
        </Card>

        <Card title="Bonuses" style={styles.bonusesCard}>
          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="power-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Online</Text>
              </View>
              <Text style={styles.rateValue}>{miningRates.bonuses.online * 100}%</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="share-social-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Shares</Text>
              </View>
              <Text style={styles.rateValue}>
                {miningRates.bonuses.shares.count} x {miningRates.bonuses.shares.ratePerShare * 100}% = {miningRates.bonuses.shares.total * 100}%
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              A player can have unlimited shares, rewards are capped at 1000 people! In this example {miningRates.bonuses.shares.count} are currently online in this window.
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="flame-outline" size={20} color="#000000" />
                <Text style={styles.rateName}>Streak</Text>
              </View>
              <Text style={styles.rateValue}>
                {miningRates.bonuses.dailyStreak.days} x {miningRates.bonuses.dailyStreak.ratePerDay * 100}% = {Math.min(miningRates.bonuses.dailyStreak.total * 100, miningRates.bonuses.dailyStreak.maxBonus * 100).toFixed(0)}%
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
  }
});

export default MiningRateScreen; 