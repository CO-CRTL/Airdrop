import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface Bond {
  id: string;
  name: string;
  avatar?: string;
  isOnline?: boolean;
}

interface BondsSectionProps {
  bonds: Bond[];
  circleOfTrust: string[];
  onAddBond: () => void;
  onRemoveBond: (bondId: string) => void;
  onToggleCircleOfTrust: (bondId: string) => void;
  onViewBond: (bond: Bond) => void;
  onBlockBond?: (bondId: string) => void;
}

const BondsSection: React.FC<BondsSectionProps> = ({
  bonds,
  circleOfTrust,
  onAddBond,
  onRemoveBond,
  onToggleCircleOfTrust,
  onViewBond,
  onBlockBond,
}) => {
  const isInCircleOfTrust = (bondId: string) => circleOfTrust.includes(bondId);

  const onlineBonds = bonds.filter(bond => bond.isOnline);
  const offlineBonds = bonds.filter(bond => !bond.isOnline);

  const renderBondItem = (bond: Bond) => (
    <TouchableOpacity
      key={bond.id}
      style={styles.bondItem}
      onPress={() => onViewBond(bond)}
    >
      <View style={styles.bondInfo}>
        <View style={styles.avatarContainer}>
          <Image
            source={{ uri: bond.avatar || 'https://via.placeholder.com/50' }}
            style={styles.avatar}
          />
          {bond.isOnline && <View style={styles.onlineIndicator} />}
        </View>
        
        <View style={styles.bondDetails}>
          <Text style={styles.bondName}>{bond.name}</Text>
          <Text style={styles.bondStatus}>
            {bond.isOnline ? 'Online' : 'Offline'}
          </Text>
        </View>
      </View>

      <View style={styles.bondActions}>
        <TouchableOpacity
          style={[
            styles.circleButton,
            isInCircleOfTrust(bond.id) && styles.circleButtonActive
          ]}
          onPress={() => onToggleCircleOfTrust(bond.id)}
        >
          <Ionicons
            name={isInCircleOfTrust(bond.id) ? "star" : "star-outline"}
            size={16}
            color={isInCircleOfTrust(bond.id) ? "#F59E0B" : "#6B7280"}
          />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.blockButton}
          onPress={() => onBlockBond?.(bond.id)}
        >
          <Ionicons name="ban" size={16} color="#EF4444" />
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.removeButton}
          onPress={() => onRemoveBond(bond.id)}
        >
          <Ionicons name="close" size={16} color="#EF4444" />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerInfo}>
          <Text style={styles.title}>Bonds</Text>
          <Text style={styles.subtitle}>
            {bonds.length} total • {onlineBonds.length} online
          </Text>
        </View>
        <TouchableOpacity style={styles.addButton} onPress={onAddBond}>
          <Ionicons name="add" size={20} color="#3154A5" />
        </TouchableOpacity>
      </View>

      {bonds.length === 0 ? (
        <View style={styles.emptyState}>
          <View style={styles.emptyIcon}>
            <Ionicons name="people-outline" size={32} color="#6B7280" />
          </View>
          <Text style={styles.emptyTitle}>No Bonds Yet</Text>
          <Text style={styles.emptyDescription}>
            Add bonds to build your network and earn more rewards together
          </Text>
          <TouchableOpacity style={styles.addFirstButton} onPress={onAddBond}>
            <Ionicons name="add-circle-outline" size={20} color="#FFFFFF" />
            <Text style={styles.addFirstButtonText}>Add Your First Bond</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <ScrollView style={styles.bondsList} showsVerticalScrollIndicator={false}>
          {/* Online Bonds */}
          {onlineBonds.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Online ({onlineBonds.length})</Text>
              {onlineBonds.map(renderBondItem)}
            </View>
          )}

          {/* Offline Bonds */}
          {offlineBonds.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Offline ({offlineBonds.length})</Text>
              {offlineBonds.map(renderBondItem)}
            </View>
          )}
        </ScrollView>
      )}

      {/* Circle of Trust Summary */}
      {circleOfTrust.length > 0 && (
        <View style={styles.circleSummary}>
          <View style={styles.circleInfo}>
            <Ionicons name="star" size={16} color="#F59E0B" />
            <Text style={styles.circleText}>
              {circleOfTrust.length} in Circle of Trust
            </Text>
          </View>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  headerInfo: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginTop: 2,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 40,
  },
  emptyIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 8,
  },
  emptyDescription: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    marginBottom: 24,
    lineHeight: 20,
  },
  addFirstButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  addFirstButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
    marginLeft: 8,
  },
  bondsList: {
    maxHeight: 300,
  },
  section: {
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    marginBottom: 8,
  },
  bondItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  bondInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 12,
  },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
  },
  onlineIndicator: {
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
  bondDetails: {
    flex: 1,
  },
  bondName: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333333',
    marginBottom: 2,
  },
  bondStatus: {
    fontSize: 12,
    color: '#6B7280',
  },
  bondActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  circleButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleButtonActive: {
    backgroundColor: '#FEF3C7',
  },
  removeButton: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#FEF2F2',
    alignItems: 'center',
    justifyContent: 'center',
  },
  circleSummary: {
    marginTop: 16,
    paddingTop: 16,
    borderTopWidth: 1,
    borderTopColor: '#F3F4F6',
  },
  circleInfo: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  circleText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
  },
});

export default BondsSection;
