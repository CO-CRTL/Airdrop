import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import Card from '../Card';
import ProgressBar from '../ProgressBar';
import IkigaiIcon from '../../../assets/CircleOfTrust/ikigai-icon.png';

interface CircleMember {
  id: string;
  name: string;
  avatar: string;
  isActive: boolean;
}

interface CircleOfTrustCardProps {
  circleSize: number;
  maxCircleSize: number;
  trustScore: number;
  members: CircleMember[];
  onAddMember: () => void;
  onMemberPress: (member: CircleMember) => void;
  onViewAllMembers: () => void;
}

const CircleOfTrustCard: React.FC<CircleOfTrustCardProps> = ({
  circleSize,
  maxCircleSize,
  trustScore,
  members,
  onAddMember,
  onMemberPress,
  onViewAllMembers,
}) => {
  const getCircleIcon = () => {
    // Use Ikigai icon for Circle of Trust
    return IkigaiIcon;
  };

  const getCircleColor = () => {
    if (circleSize === 0) return '#6B7280';
    if (circleSize < maxCircleSize / 2) return '#F59E0B';
    if (circleSize < maxCircleSize) return '#10B981';
    return '#3154A5';
  };

  return (
    <Card title="Circle of Trust">
      <View style={styles.container}>
        {/* Circle Status */}
        <View style={styles.statusContainer}>
          <View style={styles.circleIconContainer}>
            <Image 
              source={getCircleIcon()} 
              style={styles.circleIcon}
              resizeMode="contain"
            />
          </View>
          <View style={styles.statusInfo}>
            <Text style={styles.circleSizeText}>
              {circleSize} / {maxCircleSize} Members
            </Text>
            <Text style={styles.trustScoreText}>
              Trust Score: {trustScore}%
            </Text>
            <ProgressBar
              current={trustScore}
              max={100}
              progressColor={getCircleColor()}
              label="Trust Score"
            />
          </View>
        </View>

        {/* Members List */}
        <View style={styles.membersSection}>
          <View style={styles.membersHeader}>
            <Text style={styles.membersTitle}>Members</Text>
            {members.length > 3 && (
              <TouchableOpacity onPress={onViewAllMembers}>
                <Text style={styles.viewAllText}>View All</Text>
              </TouchableOpacity>
            )}
          </View>

          <View style={styles.membersList}>
            {members.slice(0, 3).map((member, index) => (
              <TouchableOpacity
                key={member.id}
                style={styles.memberItem}
                onPress={() => onMemberPress(member)}
              >
                <View style={styles.memberAvatar}>
                  <Image
                    source={{ uri: member.avatar }}
                    style={styles.memberAvatarImage}
                  />
                  {member.isActive && <View style={styles.activeIndicator} />}
                </View>
                <View style={styles.memberInfo}>
                  <Text style={styles.memberName}>{member.name}</Text>
                  <Text style={styles.memberStatus}>
                    {member.isActive ? 'Active' : 'Offline'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#6B7280" />
              </TouchableOpacity>
            ))}

            {/* Add Member Button */}
            {circleSize < maxCircleSize && (
              <TouchableOpacity style={styles.addMemberButton} onPress={onAddMember}>
                <View style={styles.addMemberIcon}>
                  <Ionicons name="add" size={24} color="#3154A5" />
                </View>
                <View style={styles.addMemberInfo}>
                  <Text style={styles.addMemberText}>Add Member</Text>
                  <Text style={styles.addMemberSubtext}>
                    Invite someone to your circle
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={16} color="#6B7280" />
              </TouchableOpacity>
            )}
          </View>
        </View>

        {/* Circle Benefits */}
        <View style={styles.benefitsSection}>
          <Text style={styles.benefitsTitle}>Circle Benefits</Text>
          <View style={styles.benefitsList}>
            <View style={styles.benefitItem}>
              <Ionicons name="trending-up" size={20} color="#3154A5" />
              <Text style={styles.benefitText}>Increased Mining Rate</Text>
            </View>
            <View style={styles.benefitItem}>
              <Ionicons name="gift" size={20} color="#3154A5" />
              <Text style={styles.benefitText}>Special Rewards</Text>
            </View>
            <View style={styles.benefitItem}>
              <Ionicons name="shield-checkmark" size={20} color="#3154A5" />
              <Text style={styles.benefitText}>Trust Verification</Text>
            </View>
          </View>
        </View>
      </View>
    </Card>
  );
};

const styles = StyleSheet.create({
  container: {
    // Container styles
  },
  statusContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
  },
  circleIconContainer: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  circleIcon: {
    width: 48,
    height: 48,
  },
  statusInfo: {
    flex: 1,
  },
  circleSizeText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 4,
  },
  trustScoreText: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  membersSection: {
    marginBottom: 24,
  },
  membersHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  membersTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },
  viewAllText: {
    fontSize: 14,
    color: '#3154A5',
    fontWeight: '500',
  },
  membersList: {
    // Members list container
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  memberAvatar: {
    position: 'relative',
    marginRight: 12,
  },
  memberAvatarImage: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  activeIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 12,
    height: 12,
    borderRadius: 6,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333333',
    marginBottom: 2,
  },
  memberStatus: {
    fontSize: 12,
    color: '#6B7280',
  },
  addMemberButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  addMemberIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  addMemberInfo: {
    flex: 1,
  },
  addMemberText: {
    fontSize: 16,
    fontWeight: '500',
    color: '#3154A5',
    marginBottom: 2,
  },
  addMemberSubtext: {
    fontSize: 12,
    color: '#6B7280',
  },
  benefitsSection: {
    // Benefits section
  },
  benefitsTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 12,
  },
  benefitsList: {
    gap: 8,
  },
  benefitItem: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  benefitText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
  },
});

export default CircleOfTrustCard;
