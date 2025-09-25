import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import LanguageSelector from '../LanguageSelector';

interface MiningRateHeaderProps {
  selectedLanguage: string;
  onLanguageChange: (language: string) => void;
  onShare: () => void;
  isSharePressed: boolean;
  totalRate: number;
}

const MiningRateHeader: React.FC<MiningRateHeaderProps> = ({
  selectedLanguage,
  onLanguageChange,
  onShare,
  isSharePressed,
  totalRate,
}) => {
  const formatRate = (rate: number) => {
    if (rate >= 1000) {
      return (rate / 1000).toFixed(1) + 'K';
    }
    return rate.toFixed(1);
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerContent}>
        <Text style={styles.title}>Mining Rate</Text>
        <Text style={styles.subtitle}>
          Current rate: {formatRate(totalRate)} CO/hour
        </Text>
      </View>
      
      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.shareButton, isSharePressed && styles.shareButtonPressed]}
          onPress={onShare}
        >
          <Ionicons 
            name={isSharePressed ? "checkmark" : "share-outline"} 
            size={20} 
            color={isSharePressed ? "#10B981" : "#3154A5"} 
          />
        </TouchableOpacity>
        
        <LanguageSelector
          selectedLanguage={selectedLanguage}
          onLanguageChange={onLanguageChange}
        />
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 24,
  },
  headerContent: {
    flex: 1,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333333',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    lineHeight: 22,
  },
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  shareButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shareButtonPressed: {
    backgroundColor: '#D1FAE5',
  },
});

export default MiningRateHeader;
