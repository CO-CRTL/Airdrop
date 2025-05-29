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

const getProgressColor = (count: number) => {
  if (count >= 5) return '#8B5CF6'; // Purple for Strong
  if (count >= 4) return '#10B981'; // Green for Good
  return '#F59E0B'; // Yellow for Weak
};

const getProgressStatus = (count: number) => {
  if (count >= 5) return 'Strong';
  if (count >= 4) return 'Good';
  return 'Weak';
};

const CircleOfTrustScreen: React.FC = () => {
  const [circleSize, setCircleSize] = useState<number>(2);
  const [maxCircleSize, setMaxCircleSize] = useState<number>(7);
  const [showExactBonus, setShowExactBonus] = useState<boolean>(false);
  
  useEffect(() => {
    // In a real app, this would fetch data from API
    // For demo, we'll use static values
    setCircleSize(2);
    setMaxCircleSize(7);
  }, []);
  
  const calculateTrustScore = (size: number, max: number) => {
    // Simple calculation for demo purposes
    const score = Math.round((size / max) * 100);
    setCircleSize(score);
  };
  
  const getCircleImage = () => {
    if (circleSize === 0) {
      return require('../../assets/CircleOfTrust/0of3.png');
    }
    
    if (circleSize === maxCircleSize) {
      return require('../../assets/CircleOfTrust/MAX.png');
    }
    
    switch(circleSize) {
      case 1:
        return require('../../assets/CircleOfTrust/1of5.png');
      case 2:
        return require('../../assets/CircleOfTrust/2of7.png');
      case 3:
        return require('../../assets/CircleOfTrust/3of7.png');
      case 5:
        return require('../../assets/CircleOfTrust/5of7.png');
      default:
        return require('../../assets/CircleOfTrust/3of7.png');
    }
  };

  const renderProgressBar = () => {
    const segments = 7;
    const progressColor = getProgressColor(circleSize);
    const status = getProgressStatus(circleSize);

    return (
      <View style={styles.progressContainer}>
        <View style={styles.progressBarContainer}>
          <View style={[styles.progressBar, { width: `${(circleSize / segments) * 100}%`, backgroundColor: progressColor }]} />
        </View>
        <View style={styles.progressLabels}>
          <View style={styles.progressLeftLabels}>
            <Text style={styles.progressCount}>{circleSize}/{segments}</Text>
            <Text style={[styles.progressStatus, { color: progressColor }]}>{status}</Text>
          </View>
          <Text style={[styles.miningBonus, { color: progressColor }]}>
            +{(circleSize * 14.2857142857).toFixed(2)}% Mining Rate
          </Text>
        </View>
      </View>
    );
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Circle of Trust</Text>
        </View>

        <Card title="Trust Overview">
          <View style={styles.statsGrid}>
            <View style={styles.statItem}>
              <Text style={styles.statLabel}>Trust Score</Text>
              <Text style={styles.statValue}>{Math.round((circleSize / maxCircleSize) * 100)}/100</Text>
            </View>
            <TouchableOpacity 
              style={styles.statItem}
              onPress={() => setShowExactBonus(!showExactBonus)}
            >
              <Text style={styles.statLabel}>Mining Bonus</Text>
              <Text style={styles.statValue}>
                {showExactBonus 
                  ? `${((circleSize / maxCircleSize) * 100).toFixed(8)}%`
                  : `+${((circleSize / maxCircleSize) * 100).toFixed(2)}%`
                }
              </Text>
            </TouchableOpacity>
          </View>

          <ProgressBar
            current={circleSize}
            max={maxCircleSize}
            label="Mining Rate"
            showPercentage={true}
          />
        </Card>

        <Card title="Circle of Trust">
          {renderProgressBar()}
          <View style={styles.overviewContainer}>
            <View style={styles.sectionsRow}>
              <View style={styles.membersSection}>
                <Text style={styles.sectionTitle}>Active Members</Text>
                <View style={styles.membersList}>
                  {[...Array(7)].map((_, index) => (
                    <View key={index} style={[
                      styles.memberItem,
                      { opacity: index < circleSize ? 1 : 0.4 }
                    ]}>
                      <View style={[
                        styles.memberAvatar,
                        { backgroundColor: index < circleSize ? '#EBF5FF' : '#F3F4F6' }
                      ]}>
                        <Ionicons 
                          name="person" 
                          size={16} 
                          color={index < circleSize ? '#3154A5' : '#9CA3AF'} 
                        />
                      </View>
                      <Text style={[
                        styles.memberName,
                        { color: index < circleSize ? '#333333' : '#9CA3AF' }
                      ]}>Member {index + 1}</Text>
                      <Text style={[
                        styles.memberStatus,
                        { color: index < circleSize ? '#10B981' : '#9CA3AF' }
                      ]}>{index < circleSize ? 'Active' : 'Offline'}</Text>
                    </View>
                  ))}
                </View>
              </View>
            </View>

            <View style={styles.actionButtonsContainer}>
              <TouchableOpacity style={styles.actionButton}>
                <Ionicons name="person-add-outline" size={20} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>Add Member</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.actionButton}>
                <Ionicons name="share-social-outline" size={20} color="#FFFFFF" />
                <Text style={styles.actionButtonText}>Share Link</Text>
              </TouchableOpacity>
            </View>
          </View>
        </Card>

        <Card title="Mining Statistics">
          <View style={styles.placeholderContainer}>
            <Text style={styles.placeholderText}>Additional mining statistics will be displayed here</Text>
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
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  sectionsRow: {
    flex: 1,
  },
  membersSection: {
    flex: 1,
    gap: 8,
  },
  membersList: {
    gap: 4,
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    paddingVertical: 6,
    backgroundColor: '#F9FAFB',
    borderRadius: 6,
  },
  memberAvatar: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#EBF5FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
  },
  memberName: {
    flex: 1,
    fontSize: 13,
    color: '#333333',
  },
  memberStatus: {
    fontSize: 11,
    color: '#10B981',
  },
  actionButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
  actionButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    fontSize: 14,
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    padding: 12,
  },
  overviewContainer: {
    padding: 16,
    gap: 24,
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
  progressContainer: {
    padding: 16,
    paddingTop: 0,
  },
  progressBarContainer: {
    height: 8,
    backgroundColor: '#E5E7EB',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressBar: {
    height: '100%',
    borderRadius: 4,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
  },
  progressLeftLabels: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  progressCount: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
  },
  progressStatus: {
    fontSize: 14,
    fontWeight: '600',
  },
  miningBonus: {
    fontSize: 14,
    fontWeight: '600',
  },
});

export default CircleOfTrustScreen; 