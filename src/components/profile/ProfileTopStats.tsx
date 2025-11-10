import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PlatformInfo {
  platform: string;
  count: number;
  following: number;
}

interface ProfileTopStatsProps {
  stats: {
    totalPy: number;
    totalCoins?: number;
    friends?: number;
    totalAirdrops: number;
    adaValue?: number;
    isStaked?: boolean;
    // ERGO stats
    adaPy?: number;
    ergPy?: number;
    adaCo?: number;
    ergCo?: number;
    // Friends platforms
    friendPlatforms?: PlatformInfo[];
  };
}

type ChainFilter = 'ADA' | 'ERG' | 'ALL';

const ProfileTopStats: React.FC<ProfileTopStatsProps> = ({ stats }) => {
  const [chainFilter, setChainFilter] = useState<ChainFilter>('ALL');
  const [hoveredStat, setHoveredStat] = useState<string | null>(null);

  const formatNumber = (num: number): string => {
    if (num >= 1000000) {
      return (num / 1000000).toFixed(1) + 'M';
    } else if (num >= 1000) {
      return (num / 1000).toFixed(1) + 'K';
    }
    return num.toString();
  };

  const formatADA = (ada: number): string => {
    if (ada >= 1000000) {
      return (ada / 1000000).toFixed(1) + 'M';
    } else if (ada >= 1000) {
      return (ada / 1000).toFixed(1) + 'K';
    }
    return ada.toFixed(2);
  };

  // Calculate PY and CO balances based on filter
  const getPyDisplay = () => {
    if (chainFilter === 'ADA') return stats.adaPy ?? 0;
    if (chainFilter === 'ERG') return stats.ergPy ?? 0;
    return (stats.adaPy ?? 0) + (stats.ergPy ?? 0);
  };

  const getCoDisplay = () => {
    if (chainFilter === 'ADA') return stats.adaCo ?? 0;
    if (chainFilter === 'ERG') return stats.ergCo ?? 0;
    return (stats.adaCo ?? 0) + (stats.ergCo ?? 0);
  };

  const getChainSplit = () => {
    const adaPy = stats.adaPy ?? 0;
    const ergPy = stats.ergPy ?? 0;
    const adaCo = stats.adaCo ?? 0;
    const ergCo = stats.ergCo ?? 0;
    
    const totalPy = adaPy + ergPy;
    const totalCo = adaCo + ergCo;
    
    return {
      adaPyPercent: totalPy > 0 ? (adaPy / totalPy) * 100 : 50,
      ergPyPercent: totalPy > 0 ? (ergPy / totalPy) * 100 : 50,
      adaCoPercent: totalCo > 0 ? (adaCo / totalCo) * 100 : 50,
      ergCoPercent: totalCo > 0 ? (ergCo / totalCo) * 100 : 50,
      adaPy,
      ergPy,
      adaCo,
      ergCo,
    };
  };

  const split = getChainSplit();

  const topStats = [
    {
      icon: 'wallet-outline',
      label: 'Py',
      value: getPyDisplay().toFixed(2),
      color: '#3154A5',
      split: chainFilter === 'ALL' ? { ada: split.adaPy, erg: split.ergPy } : undefined,
    },
    {
      icon: 'coin-outline',
      label: 'Coins',
      value: getCoDisplay().toString(),
      color: '#F59E0B',
      split: chainFilter === 'ALL' ? { ada: split.adaCo, erg: split.ergCo } : undefined,
    },
    {
      icon: 'people-outline',
      label: 'Friends',
      value: (stats.friends ?? 0).toString(),
      color: '#8B5CF6',
      platforms: stats.friendPlatforms || [],
    },
    {
      icon: 'gift-outline',
      label: 'Airdrops',
      value: stats.totalAirdrops.toString(),
      color: '#10B981',
    },
    {
      icon: 'diamond-outline',
      label: stats.isStaked ? 'Staked' : 'Unstaked',
      value: formatADA(stats.adaValue ?? 0),
      color: stats.isStaked ? '#10B981' : '#EF4444',
    },
  ];

  const getPlatformIcon = (platform: string): string => {
    const iconMap: { [key: string]: string } = {
      discord: 'logo-discord',
      snapchat: 'logo-snapchat',
      instagram: 'logo-instagram',
      twitter: 'logo-twitter',
      facebook: 'logo-facebook',
      twitch: 'logo-twitch',
      youtube: 'logo-youtube',
      telegram: 'send',
      whatsapp: 'logo-whatsapp',
    };
    return iconMap[platform.toLowerCase()] || 'globe-outline';
  };

  return (
    <View style={styles.container}>
      {/* Chain Filter Toggle */}
      <View style={styles.filterContainer}>
        <TouchableOpacity
          style={[styles.filterButton, chainFilter === 'ADA' && styles.filterButtonActive]}
          onPress={() => setChainFilter('ADA')}
        >
          <Ionicons name="cash-outline" size={16} color={chainFilter === 'ADA' ? '#fff' : '#6B7280'} />
          <Text style={[styles.filterButtonText, chainFilter === 'ADA' && styles.filterButtonTextActive]}>
            ADA
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, chainFilter === 'ERG' && styles.filterButtonActive]}
          onPress={() => setChainFilter('ERG')}
        >
          <Ionicons name="cube-outline" size={16} color={chainFilter === 'ERG' ? '#fff' : '#6B7280'} />
          <Text style={[styles.filterButtonText, chainFilter === 'ERG' && styles.filterButtonTextActive]}>
            ERG
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.filterButton, chainFilter === 'ALL' && styles.filterButtonActive]}
          onPress={() => setChainFilter('ALL')}
        >
          <Ionicons name="apps-outline" size={16} color={chainFilter === 'ALL' ? '#fff' : '#6B7280'} />
          <Text style={[styles.filterButtonText, chainFilter === 'ALL' && styles.filterButtonTextActive]}>
            ALL
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.statsGrid}>
        {topStats.map((stat, index) => {
          const showSplit = chainFilter === 'ALL' && stat.split;
          const adaPercent = stat.split ? (stat.split.ada / (stat.split.ada + stat.split.erg)) * 100 : 50;
          
          return (
            <View
              key={index}
              style={styles.statItem}
              onTouchStart={() => setHoveredStat(stat.label)}
              onTouchEnd={() => setHoveredStat(null)}
              onMouseEnter={() => setHoveredStat(stat.label)}
              onMouseLeave={() => setHoveredStat(null)}
            >
              <View style={[styles.statIcon, { backgroundColor: `${stat.color}20` }]}>
                <Ionicons name={stat.icon as any} size={20} color={stat.color} />
              </View>
              
              {showSplit && (
                <View style={styles.splitIndicator}>
                  <View 
                    style={[styles.splitBar, { 
                      backgroundColor: '#0047FF', 
                      width: `${adaPercent}%` 
                    }]}
                    onMouseEnter={() => setHoveredStat(`${stat.label}-ada`)}
                    onMouseLeave={() => setHoveredStat(hoveredStat === `${stat.label}-ada` ? null : hoveredStat)}
                  />
                  <View 
                    style={[styles.splitBar, { 
                      backgroundColor: '#FF6B35', 
                      width: `${100 - adaPercent}%` 
                    }]}
                    onMouseEnter={() => setHoveredStat(`${stat.label}-erg`)}
                    onMouseLeave={() => setHoveredStat(hoveredStat === `${stat.label}-erg` ? null : hoveredStat)}
                  />
                </View>
              )}
              
              <Text style={styles.statValue}>{stat.value}</Text>
              <Text style={styles.statLabel}>{stat.label}</Text>
              
              {/* Tooltip on hover - shows numbers on circles without clicking */}
              {hoveredStat === stat.label && showSplit && (
                <View style={styles.tooltip}>
                  <Text style={styles.tooltipText}>
                    {stat.split.ada.toFixed(2)} ADA ({adaPercent.toFixed(1)}%)
                  </Text>
                  <Text style={styles.tooltipText}>
                    {stat.split.erg.toFixed(2)} ERG ({(100 - adaPercent).toFixed(1)}%)
                  </Text>
                </View>
              )}
              
              {/* Hover on ADA circle - show number */}
              {hoveredStat === `${stat.label}-ada` && showSplit && (
                <View style={[styles.tooltip, styles.circleTooltip]}>
                  <Text style={styles.tooltipText}>
                    {stat.split.ada.toFixed(2)} ADA
                  </Text>
                  <Text style={styles.tooltipSubtext}>
                    {adaPercent.toFixed(1)}% of total
                  </Text>
                </View>
              )}
              
              {/* Hover on ERG circle - show number */}
              {hoveredStat === `${stat.label}-erg` && showSplit && (
                <View style={[styles.tooltip, styles.circleTooltip]}>
                  <Text style={styles.tooltipText}>
                    {stat.split.erg.toFixed(2)} ERG
                  </Text>
                  <Text style={styles.tooltipSubtext}>
                    {(100 - adaPercent).toFixed(1)}% of total
                  </Text>
                </View>
              )}
              
              {/* Friends platforms tooltip on hover */}
              {hoveredStat === stat.label && stat.label === 'Friends' && stat.platforms && stat.platforms.length > 0 && (
                <View style={styles.tooltip}>
                  <Text style={styles.tooltipTitle}>Friends Across Platforms</Text>
                  {stat.platforms.map((platform, idx) => (
                    <View key={idx} style={styles.platformRow}>
                      <Ionicons 
                        name={getPlatformIcon(platform.platform) as any} 
                        size={14} 
                        color="#FFFFFF" 
                        style={styles.platformIcon}
                      />
                      <Text style={styles.tooltipText}>
                        {platform.platform.charAt(0).toUpperCase() + platform.platform.slice(1)}: {platform.count}
                        {platform.following > 0 && ` (${platform.following} following)`}
                      </Text>
                    </View>
                  ))}
                </View>
              )}
            </View>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  statValue: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 2,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  filterContainer: {
    flexDirection: 'row',
    marginBottom: 16,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
    padding: 4,
  },
  filterButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    gap: 4,
  },
  filterButtonActive: {
    backgroundColor: '#3154A5',
  },
  filterButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  filterButtonTextActive: {
    color: '#FFFFFF',
  },
  splitIndicator: {
    width: '100%',
    height: 4,
    borderRadius: 2,
    overflow: 'hidden',
    flexDirection: 'row',
    marginBottom: 4,
  },
  splitBar: {
    height: '100%',
  },
  tooltip: {
    position: 'absolute',
    top: -60,
    backgroundColor: '#1F2937',
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 6,
    minWidth: 120,
    zIndex: 10,
  },
  circleTooltip: {
    top: -50,
    minWidth: 100,
  },
  tooltipSubtext: {
    color: '#9CA3AF',
    fontSize: 10,
    marginTop: 2,
  },
  tooltipText: {
    color: '#FFFFFF',
    fontSize: 11,
    marginVertical: 1,
  },
  tooltipTitle: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  platformRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 2,
  },
  platformIcon: {
    marginRight: 6,
  },
});

export default ProfileTopStats;
