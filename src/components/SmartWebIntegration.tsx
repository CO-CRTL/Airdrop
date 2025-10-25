import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import SmartWebSearchBar from './SmartWebSearchBar';
import SmartSearchNotification from './SmartSearchNotification';
import ProductivityPanel from './ProductivityPanel';
import SmartCrossReferenceService from '../services/SmartCrossReferenceService';
import CreditOptimizationService from '../services/CreditOptimizationService';

interface SmartWebIntegrationProps {
  screenName: string;
  tabName?: string;
  onSearchResult?: (results: any) => void;
}

const SmartWebIntegration: React.FC<SmartWebIntegrationProps> = ({
  screenName,
  tabName,
  onSearchResult
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showProductivityPanel, setShowProductivityPanel] = useState(false);
  const [userCredits, setUserCredits] = useState<any>(null);
  const [optimizationRecommendations, setOptimizationRecommendations] = useState<any[]>([]);
  
  const smartCrossReference = SmartCrossReferenceService.getInstance();
  const creditService = CreditOptimizationService.getInstance();

  useEffect(() => {
    if (user?.userId) {
      loadUserCredits();
      loadOptimizationRecommendations();
    }
  }, [user?.userId]);

  const loadUserCredits = async () => {
    try {
      const credits = await creditService.getUserCredits(user!.userId);
      setUserCredits(credits);
    } catch (error) {
      console.error('Error loading user credits:', error);
    }
  };

  const loadOptimizationRecommendations = async () => {
    try {
      const recommendations = await creditService.getOptimizationRecommendations(user!.userId);
      setOptimizationRecommendations(recommendations);
    } catch (error) {
      console.error('Error loading optimization recommendations:', error);
    }
  };

  const handleSearchResult = (results: any) => {
    onSearchResult?.(results);
    
    // Show optimization recommendations if available
    if (optimizationRecommendations.length > 0) {
      showOptimizationTips();
    }
  };

  const showOptimizationTips = () => {
    const tips = optimizationRecommendations.map(rec => rec.message).join('\n');
    Alert.alert(
      '💡 Optimization Tips',
      tips,
      [
        { text: 'Dismiss' },
        { text: 'View Details', onPress: () => setShowProductivityPanel(true) }
      ]
    );
  };

  const handleProductivityPress = () => {
    setShowProductivityPanel(true);
  };

  const isDark = theme === 'dark';

  const styles = StyleSheet.create({
    container: {
      flex: 1,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      padding: 16,
      backgroundColor: isDark ? '#2A2A2A' : '#FFFFFF',
      borderBottomWidth: 1,
      borderBottomColor: isDark ? '#333' : '#E5E5E5',
    },
    headerLeft: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginLeft: 8,
    },
    headerRight: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    creditsInfo: {
      flexDirection: 'row',
      alignItems: 'center',
      marginRight: 16,
    },
    creditsText: {
      fontSize: 14,
      color: isDark ? '#B0B0B0' : '#666666',
      marginLeft: 4,
    },
    productivityButton: {
      backgroundColor: '#4CAF50',
      paddingVertical: 8,
      paddingHorizontal: 12,
      borderRadius: 6,
      flexDirection: 'row',
      alignItems: 'center',
    },
    productivityButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '600',
      marginLeft: 4,
    },
    optimizationBanner: {
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      padding: 12,
      margin: 16,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
      flexDirection: 'row',
      alignItems: 'center',
    },
    optimizationText: {
      flex: 1,
      fontSize: 14,
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginLeft: 8,
    },
    optimizationButton: {
      backgroundColor: '#FFA500',
      paddingVertical: 4,
      paddingHorizontal: 8,
      borderRadius: 4,
    },
    optimizationButtonText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '600',
    },
    searchContainer: {
      flex: 1,
    },
    footer: {
      backgroundColor: isDark ? '#2A2A2A' : '#FFFFFF',
      padding: 16,
      borderTopWidth: 1,
      borderTopColor: isDark ? '#333' : '#E5E5E5',
      flexDirection: 'row',
      justifyContent: 'space-around',
    },
    footerButton: {
      alignItems: 'center',
      padding: 8,
    },
    footerButtonText: {
      fontSize: 12,
      color: isDark ? '#B0B0B0' : '#666666',
      marginTop: 4,
    },
  });

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Ionicons name="globe" size={24} color="#3154A5" />
          <Text style={styles.headerTitle}>Smart Web Search</Text>
        </View>
        <View style={styles.headerRight}>
          <View style={styles.creditsInfo}>
            <Ionicons name="star" size={16} color="#FFD700" />
            <Text style={styles.creditsText}>
              {userCredits?.remainingCredits || 0} credits
            </Text>
          </View>
          <TouchableOpacity
            style={styles.productivityButton}
            onPress={handleProductivityPress}
          >
            <Ionicons name="rocket" size={16} color="#FFFFFF" />
            <Text style={styles.productivityButtonText}>Productivity</Text>
          </TouchableOpacity>
        </View>
      </View>

      {optimizationRecommendations.length > 0 && (
        <TouchableOpacity
          style={styles.optimizationBanner}
          onPress={showOptimizationTips}
        >
          <Ionicons name="bulb" size={20} color="#FFD700" />
          <Text style={styles.optimizationText}>
            {optimizationRecommendations[0].message}
          </Text>
          <TouchableOpacity style={styles.optimizationButton}>
            <Text style={styles.optimizationButtonText}>View</Text>
          </TouchableOpacity>
        </TouchableOpacity>
      )}

      <View style={styles.searchContainer}>
        <SmartWebSearchBar
          onSearchResult={handleSearchResult}
          placeholder="Search the web with AI cross-reference..."
          showClaudeIntegration={true}
        />
      </View>

      <View style={styles.footer}>
        <TouchableOpacity style={styles.footerButton}>
          <Ionicons name="search" size={20} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          <Text style={styles.footerButtonText}>Search</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.footerButton}>
          <Ionicons name="bulb" size={20} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          <Text style={styles.footerButtonText}>AI</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.footerButton}>
          <Ionicons name="folder" size={20} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          <Text style={styles.footerButtonText}>Files</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.footerButton}>
          <Ionicons name="rocket" size={20} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          <Text style={styles.footerButtonText}>Productivity</Text>
        </TouchableOpacity>
      </View>

      <ProductivityPanel
        visible={showProductivityPanel}
        onClose={() => setShowProductivityPanel(false)}
        screenName={screenName}
        tabName={tabName}
      />
    </View>
  );
};

export default SmartWebIntegration;
