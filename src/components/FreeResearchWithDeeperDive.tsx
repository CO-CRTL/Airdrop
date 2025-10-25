import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
  Modal,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import SmartCrossReferenceService from '../services/SmartCrossReferenceService';
import CreditOptimizationService from '../services/CreditOptimizationService';

interface FreeResearchWithDeeperDiveProps {
  query: string;
  webResults: any[];
  onDeeperDive: (query: string, webResults: any[]) => void;
  onClose: () => void;
}

const FreeResearchWithDeeperDive: React.FC<FreeResearchWithDeeperDiveProps> = ({
  query,
  webResults,
  onDeeperDive,
  onClose
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [freeAnalysis, setFreeAnalysis] = useState<string>('');
  const [isLoading, setIsLoading] = useState(false);
  const [userCredits, setUserCredits] = useState<any>(null);
  
  const smartCrossReference = SmartCrossReferenceService.getInstance();
  const creditService = CreditOptimizationService.getInstance();

  useEffect(() => {
    if (user?.userId) {
      loadUserCredits();
      generateFreeAnalysis();
    }
  }, [query, webResults, user?.userId]);

  const loadUserCredits = async () => {
    try {
      const credits = await creditService.getUserCredits(user!.userId);
      setUserCredits(credits);
    } catch (error) {
      console.error('Error loading user credits:', error);
    }
  };

  const generateFreeAnalysis = async () => {
    try {
      setIsLoading(true);
      
      // Get free cross-reference analysis
      const result = await smartCrossReference.getInstantCrossReference(
        query,
        webResults,
        user!.userId
      );
      
      setFreeAnalysis(result.snippet);
    } catch (error) {
      console.error('Error generating free analysis:', error);
      setFreeAnalysis('Unable to generate free analysis at this time.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleDeeperDive = () => {
    if (!userCredits || userCredits.remainingCredits < 1) {
      Alert.alert(
        'Insufficient Credits',
        'You need 1 credit for deeper analysis. Would you like to purchase credits?',
        [
          { text: 'Cancel' },
          { text: 'Purchase Credits', onPress: () => showCreditPurchase() }
        ]
      );
      return;
    }

    // Proceed with deeper dive
    onDeeperDive(query, webResults);
    onClose();
  };

  const showCreditPurchase = () => {
    Alert.alert(
      'Purchase AI Credits',
      'Choose your payment method:',
      [
        { text: 'Credit Card (Stripe)', onPress: () => purchaseCredits('stripe') },
        { text: 'PayPal', onPress: () => purchaseCredits('paypal') },
        { text: 'Crypto (ADA/SNEK/CO/PY)', onPress: () => purchaseCredits('crypto') },
        { text: 'Cancel' }
      ]
    );
  };

  const purchaseCredits = (method: string) => {
    // This would integrate with payment processing
    Alert.alert('Payment', `Redirecting to ${method} payment...`);
  };

  const isDark = theme === 'dark';

  const styles = StyleSheet.create({
    modal: {
      flex: 1,
      backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF',
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#333' : '#E5E5E5',
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
    },
    content: {
      flex: 1,
      padding: 16,
    },
    freeAnalysisContainer: {
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      padding: 16,
      borderRadius: 12,
      marginBottom: 16,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
    },
    freeAnalysisTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 8,
      flexDirection: 'row',
      alignItems: 'center',
    },
    freeAnalysisText: {
      fontSize: 14,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      lineHeight: 20,
    },
    freeBadge: {
      backgroundColor: '#4CAF50',
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 4,
      marginLeft: 8,
    },
    freeBadgeText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '600',
    },
    deeperDiveContainer: {
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      padding: 16,
      borderRadius: 12,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
    },
    deeperDiveTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 8,
    },
    deeperDiveDescription: {
      fontSize: 14,
      color: isDark ? '#B0B0B0' : '#666666',
      marginBottom: 16,
      lineHeight: 20,
    },
    deeperDiveFeatures: {
      marginBottom: 16,
    },
    featureItem: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 8,
    },
    featureIcon: {
      marginRight: 8,
    },
    featureText: {
      fontSize: 14,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      flex: 1,
    },
    deeperDiveButton: {
      backgroundColor: '#3154A5',
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    deeperDiveButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
      marginLeft: 8,
    },
    creditsInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 12,
    },
    creditsText: {
      fontSize: 14,
      color: isDark ? '#B0B0B0' : '#666666',
      marginLeft: 4,
    },
    loadingContainer: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
    },
    loadingText: {
      fontSize: 16,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginTop: 12,
    },
  });

  if (isLoading) {
    return (
      <Modal visible={true} animationType="slide" presentationStyle="pageSheet">
        <View style={styles.modal}>
          <View style={styles.header}>
            <Text style={styles.headerTitle}>Free Research Analysis</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
            </TouchableOpacity>
          </View>
          <View style={styles.loadingContainer}>
            <Ionicons name="hourglass" size={48} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
            <Text style={styles.loadingText}>Generating free analysis...</Text>
          </View>
        </View>
      </Modal>
    );
  }

  return (
    <Modal visible={true} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.modal}>
        <View style={styles.header}>
          <Text style={styles.headerTitle}>Research Analysis</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {/* Free Analysis */}
          <View style={styles.freeAnalysisContainer}>
            <View style={styles.freeAnalysisTitle}>
              <Text>Free Analysis</Text>
              <View style={styles.freeBadge}>
                <Text style={styles.freeBadgeText}>FREE</Text>
              </View>
            </View>
            <Text style={styles.freeAnalysisText}>{freeAnalysis}</Text>
          </View>

          {/* Deeper Dive Option */}
          <View style={styles.deeperDiveContainer}>
            <Text style={styles.deeperDiveTitle}>Deeper Analysis</Text>
            <Text style={styles.deeperDiveDescription}>
              Get advanced insights with Claude+ for more detailed analysis
            </Text>

            <View style={styles.deeperDiveFeatures}>
              <View style={styles.featureItem}>
                <Ionicons name="search" size={16} color="#3154A5" style={styles.featureIcon} />
                <Text style={styles.featureText}>Advanced cross-referencing</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="key" size={16} color="#3154A5" style={styles.featureIcon} />
                <Text style={styles.featureText}>Keyword insights and meanings</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="school" size={16} color="#3154A5" style={styles.featureIcon} />
                <Text style={styles.featureText}>Educational focus for teachers/students</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="document" size={16} color="#3154A5" style={styles.featureIcon} />
                <Text style={styles.featureText}>File-based analysis</Text>
              </View>
              <View style={styles.featureItem}>
                <Ionicons name="phone-portrait" size={16} color="#3154A5" style={styles.featureIcon} />
                <Text style={styles.featureText}>Screen-aware responses</Text>
              </View>
            </View>

            <TouchableOpacity
              style={styles.deeperDiveButton}
              onPress={handleDeeperDive}
            >
              <Ionicons name="rocket" size={20} color="#FFFFFF" />
              <Text style={styles.deeperDiveButtonText}>
                Deeper Analysis (1 Credit)
              </Text>
            </TouchableOpacity>

            <View style={styles.creditsInfo}>
              <Ionicons name="star" size={16} color="#FFD700" />
              <Text style={styles.creditsText}>
                You have {userCredits?.remainingCredits || 0} credits
              </Text>
            </View>
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
};

export default FreeResearchWithDeeperDive;
