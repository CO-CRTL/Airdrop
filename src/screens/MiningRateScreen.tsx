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
  };
}

const MiningRateScreen: React.FC = () => {
  const [circleSize, setCircleSize] = useState<number>(2);
  const [maxCircleSize, setMaxCircleSize] = useState<number>(7);
  const [showExactMiningBonus, setShowExactMiningBonus] = useState<boolean>(false);
  const [miningRates, setMiningRates] = useState<MiningRates>({
    baseRates: {
      online: 10,
      walking: {
        stepsRequired: 1000,
        ratePerStep: 0.001,
        total: 1
      },
      clicking: {
        ratePerClick: 0.00001,
        clicks: 39,
        total: 0.00039,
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
        ratePerShare: 0.0001, // 0.01%
        total: 0.187 // 18.7%
      }
    }
  });
  
  useEffect(() => {
    // In a real app, this would fetch data from API
    // For demo, we use the values initialized in state
  }, []);

  const calculateTotalMiningRate = () => {
    const { baseRates, boosters, bonuses } = miningRates;
    const baseTotal = baseRates.online + baseRates.walking.total + baseRates.clicking.total;
    const boosterMultiplier = boosters.online + boosters.circleOfTrust.total + boosters.bonds.total;
    const bonusMultiplier = bonuses.online + bonuses.shares.total;
    
    return baseTotal * boosterMultiplier * bonusMultiplier;
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Mining Rate</Text>
        </View>

        <Card title="Base Rate">
          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="power-outline" size={20} color="#3154A5" />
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
                <Ionicons name="footsteps-outline" size={20} color="#3154A5" />
                <Text style={styles.rateName}>Walking</Text>
              </View>
              <Text style={styles.rateValue}>
                {miningRates.baseRates.walking.stepsRequired} x {miningRates.baseRates.walking.ratePerStep} = {miningRates.baseRates.walking.total}
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              Physically walk to register steps. Each step accounts for {miningRates.baseRates.walking.ratePerStep} CO. Rewards are given every 1000 steps. Not available on desktop.
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="finger-print-outline" size={20} color="#3154A5" />
                <Text style={styles.rateName}>Clicking</Text>
              </View>
              <Text style={styles.rateValue}>
                {miningRates.baseRates.clicking.clicks} x {miningRates.baseRates.clicking.ratePerClick} = {miningRates.baseRates.clicking.total}
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              Manually click on the app, each click counts for {miningRates.baseRates.clicking.ratePerClick} CO. Clicks are bundled every 1000 clicks and capped at 1 Click Per Second.
            </Text>
          </View>
        </Card>

        <Card title="Boosters">
          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="power-outline" size={20} color="#3154A5" />
                <Text style={styles.rateName}>Online</Text>
              </View>
              <Text style={styles.rateValue}>{miningRates.boosters.online}</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="people-outline" size={20} color="#3154A5" />
                <Text style={styles.rateName}>Circle of Trust</Text>
              </View>
              <Text style={styles.rateValue}>
                {miningRates.boosters.circleOfTrust.members} x {miningRates.boosters.circleOfTrust.ratePerMember * 100}% = {miningRates.boosters.circleOfTrust.total}
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              Include members you trust to be active. The magic number to aim for is 7.
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="git-merge-outline" size={20} color="#3154A5" />
                <Text style={styles.rateName}>Bonds</Text>
              </View>
              <Text style={styles.rateValue}>
                {miningRates.boosters.bonds.count} x {miningRates.boosters.bonds.ratePerBond} = {miningRates.boosters.bonds.total}
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              Bonds are the friends list on the chat page. Bonds can go above 100 but capped at 100 online each window.
            </Text>
          </View>
        </Card>

        <Card title="Bonuses">
          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="power-outline" size={20} color="#3154A5" />
                <Text style={styles.rateName}>Online</Text>
              </View>
              <Text style={styles.rateValue}>{miningRates.bonuses.online * 100}%</Text>
            </View>
          </View>

          <View style={styles.divider} />

          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="share-social-outline" size={20} color="#3154A5" />
                <Text style={styles.rateName}>Shares</Text>
              </View>
              <Text style={styles.rateValue}>
                {miningRates.bonuses.shares.count} x {miningRates.bonuses.shares.ratePerShare * 100}% = {miningRates.bonuses.shares.total * 100}%
              </Text>
            </View>
            <Text style={styles.rateDescription}>
              A player can have unlimited shares, rewards are capped at 1000 people! This is tracked by a personalised share link.
            </Text>
          </View>

          <View style={styles.divider} />

          <View style={styles.rateItem}>
            <View style={styles.rateRow}>
              <View style={styles.rateLabel}>
                <Ionicons name="analytics-outline" size={20} color="#3154A5" />
                <Text style={styles.rateName}>Usage</Text>
              </View>
              <Text style={styles.rateValue}>Future</Text>
            </View>
            <Text style={styles.rateDescription}>
              Future bonus rewards for your loyal activity.
            </Text>
          </View>
        </Card>

        <View style={styles.totalRate}>
          <Text style={styles.totalRateLabel}>CO today:</Text>
          <View style={styles.totalValueContainer}>
            <Text style={styles.totalRateValue}>{calculateTotalMiningRate().toFixed(2)}</Text>
            <Image 
              source={require('../../assets/BalanceDashboard/trueCOlogo.png')}
              style={styles.coLogo}
              resizeMode="contain"
            />
          </View>
        </View>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333333',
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
    color: '#333333',
  },
  rateValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#3154A5',
  },
  rateDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 4,
  },
  divider: {
    height: 1,
    backgroundColor: '#E5E7EB',
    marginVertical: 12,
    marginHorizontal: 8,
  },
  totalRate: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#EBF5FF',
    borderRadius: 8,
    marginVertical: 8,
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