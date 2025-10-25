import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Animated,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import SmartCrossReferenceService from '../services/SmartCrossReferenceService';

interface SmartSearchNotificationProps {
  visible: boolean;
  message: string;
  action: string;
  onPress: () => void;
  onClose: () => void;
  searchQuery: string;
  webResults: any[];
  userId: string;
}

const SmartSearchNotification: React.FC<SmartSearchNotificationProps> = ({
  visible,
  message,
  action,
  onPress,
  onClose,
  searchQuery,
  webResults,
  userId
}) => {
  const { theme } = useTheme();
  const [showCrossReference, setShowCrossReference] = useState(false);
  const [instantResult, setInstantResult] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [slideAnim] = useState(new Animated.Value(-100));
  
  const smartCrossReference = SmartCrossReferenceService.getInstance();

  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, {
        toValue: 0,
        useNativeDriver: true,
        tension: 100,
        friction: 8,
      }).start();
    } else {
      Animated.timing(slideAnim, {
        toValue: -100,
        duration: 300,
        useNativeDriver: true,
      }).start();
    }
  }, [visible]);

  const handleCrossReference = async () => {
    try {
      setIsLoading(true);
      
      // Get instant free cross-reference
      const result = await smartCrossReference.getInstantCrossReference(
        searchQuery,
        webResults,
        userId
      );
      
      setInstantResult(result);
      setShowCrossReference(true);
    } catch (error) {
      console.error('Error getting cross-reference:', error);
      Alert.alert('Error', 'Failed to get cross-reference');
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpgradeToClaudePlus = async () => {
    try {
      setIsLoading(true);
      
      // Get detailed analysis (this would check credits)
      const result = await smartCrossReference.getDetailedAnalysis(
        searchQuery,
        webResults,
        userId,
        1 // User's current credits
      );
      
      if (result.success && result.result) {
        setInstantResult(result.result);
        setShowCrossReference(true);
      } else {
        Alert.alert(
          'Insufficient Credits',
          result.error || 'You need credits to get detailed analysis. Would you like to purchase credits?',
          [
            { text: 'Cancel' },
            { text: 'Purchase Credits', onPress: () => {/* Navigate to credit purchase */} }
          ]
        );
      }
    } catch (error) {
      console.error('Error getting detailed analysis:', error);
      Alert.alert('Error', 'Failed to get detailed analysis');
    } finally {
      setIsLoading(false);
    }
  };

  const isDark = theme === 'dark';

  const styles = StyleSheet.create({
    container: {
      position: 'absolute',
      top: 0,
      left: 0,
      right: 0,
      zIndex: 1000,
    },
    notification: {
      backgroundColor: isDark ? '#2A2A2A' : '#FFFFFF',
      margin: 16,
      borderRadius: 12,
      padding: 16,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
      shadowColor: '#000',
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.25,
      shadowRadius: 8,
      elevation: 5,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      marginBottom: 12,
    },
    icon: {
      marginRight: 12,
    },
    content: {
      flex: 1,
    },
    message: {
      fontSize: 16,
      fontWeight: '600',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 8,
    },
    actionButton: {
      backgroundColor: '#3154A5',
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
    },
    actionButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
      marginLeft: 8,
    },
    closeButton: {
      position: 'absolute',
      top: 8,
      right: 8,
      padding: 8,
    },
    crossReferenceModal: {
      flex: 1,
      backgroundColor: isDark ? '#1A1A1A' : '#FFFFFF',
    },
    crossReferenceHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#333' : '#E5E5E5',
    },
    crossReferenceTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
    },
    crossReferenceContent: {
      padding: 16,
    },
    snippet: {
      fontSize: 16,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      lineHeight: 24,
      marginBottom: 16,
    },
    confidence: {
      fontSize: 14,
      color: isDark ? '#B0B0B0' : '#666666',
      marginBottom: 16,
    },
    insights: {
      marginBottom: 16,
    },
    insightTitle: {
      fontSize: 16,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 8,
    },
    insightItem: {
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      padding: 12,
      borderRadius: 8,
      marginBottom: 8,
    },
    insightText: {
      fontSize: 14,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
    },
    upgradeButton: {
      backgroundColor: '#4CAF50',
      paddingVertical: 12,
      paddingHorizontal: 20,
      borderRadius: 8,
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      marginTop: 16,
    },
    upgradeButtonText: {
      color: '#FFFFFF',
      fontSize: 16,
      fontWeight: '600',
      marginLeft: 8,
    },
    loadingContainer: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      padding: 20,
    },
    loadingText: {
      fontSize: 16,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginLeft: 12,
    },
  });

  if (!visible) return null;

  return (
    <>
      <Animated.View style={[styles.container, { transform: [{ translateY: slideAnim }] }]}>
        <View style={styles.notification}>
          <TouchableOpacity style={styles.closeButton} onPress={onClose}>
            <Ionicons name="close" size={20} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          </TouchableOpacity>
          
          <View style={styles.header}>
            <Ionicons 
              name="bulb" 
              size={24} 
              color="#FFD700" 
              style={styles.icon}
            />
            <View style={styles.content}>
              <Text style={styles.message}>{message}</Text>
            </View>
          </View>
          
          <TouchableOpacity 
            style={styles.actionButton} 
            onPress={handleCrossReference}
            disabled={isLoading}
          >
            <Ionicons name="search" size={20} color="#FFFFFF" />
            <Text style={styles.actionButtonText}>
              {isLoading ? 'Getting Cross-Reference...' : action}
            </Text>
          </TouchableOpacity>
        </View>
      </Animated.View>

      <Modal
        visible={showCrossReference}
        animationType="slide"
        presentationStyle="pageSheet"
      >
        <View style={styles.crossReferenceModal}>
          <View style={styles.crossReferenceHeader}>
            <Text style={styles.crossReferenceTitle}>AI Cross-Reference</Text>
            <TouchableOpacity onPress={() => setShowCrossReference(false)}>
              <Ionicons name="close" size={24} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
            </TouchableOpacity>
          </View>
          
          <View style={styles.crossReferenceContent}>
            {instantResult && (
              <>
                <Text style={styles.snippet}>{instantResult.snippet}</Text>
                <Text style={styles.confidence}>
                  Confidence: {Math.round(instantResult.confidence * 100)}%
                </Text>
                
                {instantResult.keyInsights && instantResult.keyInsights.length > 0 && (
                  <View style={styles.insights}>
                    <Text style={styles.insightTitle}>Key Insights:</Text>
                    {instantResult.keyInsights.map((insight: string, index: number) => (
                      <View key={index} style={styles.insightItem}>
                        <Text style={styles.insightText}>{insight}</Text>
                      </View>
                    ))}
                  </View>
                )}
                
                {instantResult.isFree && (
                  <TouchableOpacity 
                    style={styles.upgradeButton} 
                    onPress={handleUpgradeToClaudePlus}
                    disabled={isLoading}
                  >
                    <Ionicons name="star" size={20} color="#FFFFFF" />
                    <Text style={styles.upgradeButtonText}>
                      {isLoading ? 'Getting Detailed Analysis...' : instantResult.upgradePrompt}
                    </Text>
                  </TouchableOpacity>
                )}
              </>
            )}
            
            {isLoading && (
              <View style={styles.loadingContainer}>
                <Ionicons name="hourglass" size={24} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
                <Text style={styles.loadingText}>Analyzing search results...</Text>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </>
  );
};

export default SmartSearchNotification;
