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

const CircleOfTrustScreen: React.FC = () => {
  const [circleSize, setCircleSize] = useState<number>(3);
  const [maxCircleSize, setMaxCircleSize] = useState<number>(7);
  const [trustScore, setTrustScore] = useState<number>(0);
  
  useEffect(() => {
    // In a real app, this would fetch data from API
    // For demo, we'll use static values
    setCircleSize(3);
    setMaxCircleSize(7);
    calculateTrustScore(3, 7);
  }, []);
  
  const calculateTrustScore = (size: number, max: number) => {
    // Simple calculation for demo purposes
    const score = Math.round((size / max) * 100);
    setTrustScore(score);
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

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Circle of Trust</Text>
        </View>

        <Card title="Circle of Trust">
          <View style={styles.circleInfoContainer}>
            <View style={styles.circleImageContainer}>
              <Image 
                source={getCircleImage()} 
                style={styles.circleImage}
                resizeMode="contain"
              />
            </View>
            <View style={styles.circleStatsContainer}>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Trust Score</Text>
                <Text style={styles.statValue}>{trustScore}/100</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Circle Size</Text>
                <Text style={styles.statValue}>{circleSize}/{maxCircleSize}</Text>
              </View>
              <View style={styles.statRow}>
                <Text style={styles.statLabel}>Mining Bonus</Text>
                <Text style={styles.statValue}>+{Math.round(trustScore / 10)}%</Text>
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
        </Card>
        
        <Card title="Circle Members">
          <View style={styles.membersList}>
            {circleSize > 0 ? (
              [...Array(circleSize)].map((_, index) => (
                <View key={index} style={styles.memberItem}>
                  <View style={styles.memberAvatar}>
                    <Ionicons name="person" size={24} color="#3154A5" />
                  </View>
                  <View style={styles.memberInfo}>
                    <Text style={styles.memberName}>Member {index + 1}</Text>
                    <Text style={styles.memberStatus}>Active</Text>
                  </View>
                  <View style={styles.memberAction}>
                    <Ionicons name="ellipsis-vertical" size={20} color="#6B7280" />
                  </View>
                </View>
              ))
            ) : (
              <Text style={styles.emptyText}>No members in your circle yet</Text>
            )}
          </View>
        </Card>
        
        <Card title="Circle Benefits">
          <View style={styles.benefitsContainer}>
            <View style={styles.benefitItem}>
              <View style={styles.benefitIcon}>
                <Ionicons name="trending-up" size={24} color="#3154A5" />
              </View>
              <View style={styles.benefitInfo}>
                <Text style={styles.benefitTitle}>Increased Mining Rate</Text>
                <Text style={styles.benefitDescription}>Earn more CO tokens with each daily mining</Text>
              </View>
            </View>
            
            <View style={styles.benefitItem}>
              <View style={styles.benefitIcon}>
                <Ionicons name="gift" size={24} color="#3154A5" />
              </View>
              <View style={styles.benefitInfo}>
                <Text style={styles.benefitTitle}>Special Rewards</Text>
                <Text style={styles.benefitDescription}>Unlock exclusive rewards and bonuses</Text>
              </View>
            </View>
            
            <View style={styles.benefitItem}>
              <View style={styles.benefitIcon}>
                <Ionicons name="shield-checkmark" size={24} color="#3154A5" />
              </View>
              <View style={styles.benefitInfo}>
                <Text style={styles.benefitTitle}>Trust Verification</Text>
                <Text style={styles.benefitDescription}>Higher trust score for verified transactions</Text>
              </View>
            </View>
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
  circleInfoContainer: {
    flexDirection: 'row',
    padding: 16,
  },
  circleImageContainer: {
    width: '60%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleImage: {
    width: '100%',
    height: 180,
  },
  circleStatsContainer: {
    width: '40%',
    justifyContent: 'center',
  },
  statRow: {
    marginBottom: 16,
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
  actionButtonsContainer: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    paddingHorizontal: 16,
    paddingBottom: 16,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#3154A5',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    flex: 1,
    marginHorizontal: 8,
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
    marginLeft: 8,
  },
  membersList: {
    padding: 8,
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  memberAvatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#EBF5FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333333',
  },
  memberStatus: {
    fontSize: 14,
    color: '#10B981',
  },
  memberAction: {
    padding: 8,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    textAlign: 'center',
    padding: 24,
  },
  benefitsContainer: {
    padding: 8,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  benefitIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    backgroundColor: '#EBF5FF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  benefitInfo: {
    flex: 1,
  },
  benefitTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  benefitDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
});

export default CircleOfTrustScreen; 