import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface PartyMember {
  id: string;
  name: string;
  avatar?: string;
  isOnline: boolean;
  lastSeen?: Date;
}

interface PartyDisplayProps {
  partyMembers: PartyMember[];
  onAddMember: () => void;
  onMemberPress: (member: PartyMember) => void;
}

const PartyDisplay: React.FC<PartyDisplayProps> = ({
  partyMembers,
  onAddMember,
  onMemberPress,
}) => {
  const onlineMembers = partyMembers.filter(member => member.isOnline);
  const offlineMembers = partyMembers.filter(member => !member.isOnline);

  const formatLastSeen = (lastSeen?: Date): string => {
    if (!lastSeen) return 'Never';
    
    const now = new Date();
    const diffMs = now.getTime() - lastSeen.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    return `${diffDays}d ago`;
  };

  const renderMember = (member: PartyMember) => (
    <TouchableOpacity
      key={member.id}
      style={styles.memberItem}
      onPress={() => onMemberPress(member)}
    >
      <View style={styles.memberAvatar}>
        {member.avatar ? (
          <Text style={styles.avatarText}>
            {member.name.charAt(0).toUpperCase()}
          </Text>
        ) : (
          <Ionicons name="person" size={16} color="#6B7280" />
        )}
        {member.isOnline && <View style={styles.onlineIndicator} />}
      </View>
      <View style={styles.memberInfo}>
        <Text style={styles.memberName}>{member.name}</Text>
        <Text style={[
          styles.memberStatus,
          { color: member.isOnline ? '#10B981' : '#6B7280' }
        ]}>
          {member.isOnline ? 'Online' : `Last seen ${formatLastSeen(member.lastSeen)}`}
        </Text>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.titleContainer}>
          <Ionicons name="people-circle" size={20} color="#8B5CF6" />
          <Text style={styles.title}>Party</Text>
          <View style={styles.partyBadge}>
            <Text style={styles.partyBadgeText}>
              {onlineMembers.length}/{partyMembers.length}
            </Text>
          </View>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={onAddMember}>
          <Ionicons name="add" size={16} color="#8B5CF6" />
        </TouchableOpacity>
      </View>

      <ScrollView 
        style={styles.membersList}
        showsVerticalScrollIndicator={false}
        horizontal
      >
        {/* Online Members */}
        {onlineMembers.map(renderMember)}
        
        {/* Offline Members */}
        {offlineMembers.map(renderMember)}
        
        {/* Empty State */}
        {partyMembers.length === 0 && (
          <View style={styles.emptyState}>
            <Ionicons name="people-outline" size={32} color="#D1D5DB" />
            <Text style={styles.emptyText}>No party members yet</Text>
            <Text style={styles.emptySubtext}>Add friends to build your party</Text>
          </View>
        )}
      </ScrollView>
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
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  titleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
  },
  partyBadge: {
    backgroundColor: '#8B5CF6',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
  },
  partyBadgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  addButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  membersList: {
    maxHeight: 120,
  },
  memberItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 8,
    marginRight: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    minWidth: 140,
  },
  memberAvatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#E5E7EB',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 8,
    position: 'relative',
  },
  avatarText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: '#10B981',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  memberInfo: {
    flex: 1,
  },
  memberName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 2,
  },
  memberStatus: {
    fontSize: 12,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 20,
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 8,
  },
  emptySubtext: {
    fontSize: 12,
    color: '#9CA3AF',
    marginTop: 4,
  },
});

export default PartyDisplay;
