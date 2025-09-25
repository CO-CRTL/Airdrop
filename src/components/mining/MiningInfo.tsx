import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface MiningInfoProps {
  onViewTutorial: () => void;
  onViewFaq: () => void;
  onViewTerms: () => void;
}

const MiningInfo: React.FC<MiningInfoProps> = ({
  onViewTutorial,
  onViewFaq,
  onViewTerms,
}) => {
  const infoItems = [
    {
      id: 'tutorial',
      title: 'How to Mine',
      description: 'Learn the basics of mining CO tokens',
      icon: 'school-outline',
      color: '#3154A5',
      onPress: onViewTutorial,
    },
    {
      id: 'faq',
      title: 'FAQ',
      description: 'Frequently asked questions',
      icon: 'help-circle-outline',
      color: '#10B981',
      onPress: onViewFaq,
    },
    {
      id: 'terms',
      title: 'Terms & Conditions',
      description: 'Mining terms and conditions',
      icon: 'document-text-outline',
      color: '#8B5CF6',
      onPress: onViewTerms,
    },
  ];

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Mining Information</Text>
      
      {infoItems.map((item) => (
        <TouchableOpacity
          key={item.id}
          style={styles.infoItem}
          onPress={item.onPress}
        >
          <View style={styles.infoContent}>
            <View style={[styles.iconContainer, { backgroundColor: item.color + '20' }]}>
              <Ionicons name={item.icon as any} size={24} color={item.color} />
            </View>
            
            <View style={styles.textContent}>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text style={styles.itemDescription}>{item.description}</Text>
            </View>
          </View>
          
          <Ionicons name="chevron-forward" size={20} color="#6B7280" />
        </TouchableOpacity>
      ))}

      <View style={styles.tipContainer}>
        <View style={styles.tipHeader}>
          <Ionicons name="bulb-outline" size={20} color="#F59E0B" />
          <Text style={styles.tipTitle}>Pro Tip</Text>
        </View>
        <Text style={styles.tipText}>
          Watch ads to increase your mining rewards and earn more CO tokens!
        </Text>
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
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 16,
  },
  infoItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  infoContent: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  textContent: {
    flex: 1,
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333333',
    marginBottom: 2,
  },
  itemDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  tipContainer: {
    marginTop: 16,
    padding: 12,
    backgroundColor: '#FEF3C7',
    borderRadius: 8,
  },
  tipHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  tipTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#F59E0B',
    marginLeft: 8,
  },
  tipText: {
    fontSize: 14,
    color: '#92400E',
    lineHeight: 20,
  },
});

export default MiningInfo;
