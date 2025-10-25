import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import ScreenAwareProductivityService, { ProductivityTip, FileAction, ProductivitySuggestion } from '../services/ScreenAwareProductivityService';
import CreditOptimizationService from '../services/CreditOptimizationService';

interface ProductivityPanelProps {
  visible: boolean;
  onClose: () => void;
  screenName: string;
  tabName?: string;
  query?: string;
}

const ProductivityPanel: React.FC<ProductivityPanelProps> = ({
  visible,
  onClose,
  screenName,
  tabName,
  query
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [tips, setTips] = useState<ProductivityTip[]>([]);
  const [fileActions, setFileActions] = useState<FileAction[]>([]);
  const [suggestions, setSuggestions] = useState<ProductivitySuggestion[]>([]);
  const [userCredits, setUserCredits] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<'tips' | 'files' | 'suggestions'>('tips');
  
  const productivityService = ScreenAwareProductivityService.getInstance();
  const creditService = CreditOptimizationService.getInstance();

  useEffect(() => {
    if (visible && user?.userId) {
      loadProductivityData();
      loadUserCredits();
    }
  }, [visible, user?.userId, screenName, query]);

  const loadProductivityData = async () => {
    try {
      setIsLoading(true);
      
      // Register screen context
      await productivityService.registerScreenContext(
        user!.userId,
        screenName,
        tabName
      );
      
      // Load productivity data
      const [tipsData, fileActionsData, suggestionsData] = await Promise.all([
        productivityService.getProductivityTips(user!.userId, query),
        productivityService.getFileActions(user!.userId, query),
        productivityService.getProductivitySuggestions(user!.userId, query)
      ]);
      
      setTips(tipsData);
      setFileActions(fileActionsData);
      setSuggestions(suggestionsData);
    } catch (error) {
      console.error('Error loading productivity data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const loadUserCredits = async () => {
    try {
      const credits = await creditService.getUserCredits(user!.userId);
      setUserCredits(credits);
    } catch (error) {
      console.error('Error loading user credits:', error);
    }
  };

  const handleTipPress = async (tip: ProductivityTip) => {
    if (tip.requiresCredits && tip.creditsRequired) {
      if (!userCredits || userCredits.remainingCredits < tip.creditsRequired) {
        Alert.alert(
          'Insufficient Credits',
          `You need ${tip.creditsRequired} credits for this action. Would you like to purchase credits?`,
          [
            { text: 'Cancel' },
            { text: 'Purchase Credits', onPress: () => showCreditPackages() }
          ]
        );
        return;
      }
    }
    
    // Execute the tip action
    Alert.alert('Action Executed', `Executing: ${tip.title}`);
  };

  const handleFileActionPress = async (action: FileAction) => {
    if (action.requiresCredits && action.creditsRequired) {
      if (!userCredits || userCredits.remainingCredits < action.creditsRequired) {
        Alert.alert(
          'Insufficient Credits',
          `You need ${action.creditsRequired} credits for this action. Would you like to purchase credits?`,
          [
            { text: 'Cancel' },
            { text: 'Purchase Credits', onPress: () => showCreditPackages() }
          ]
        );
        return;
      }
    }
    
    // Execute the file action
    Alert.alert('File Action', `Executing: ${action.name}`);
  };

  const handleSuggestionPress = async (suggestion: ProductivitySuggestion) => {
    if (suggestion.requiresCredits && suggestion.creditsRequired) {
      if (!userCredits || userCredits.remainingCredits < suggestion.creditsRequired) {
        Alert.alert(
          'Insufficient Credits',
          `You need ${suggestion.creditsRequired} credits for this suggestion. Would you like to purchase credits?`,
          [
            { text: 'Cancel' },
            { text: 'Purchase Credits', onPress: () => showCreditPackages() }
          ]
        );
        return;
      }
    }
    
    // Execute the suggestion
    Alert.alert('Suggestion Executed', `Executing: ${suggestion.title}`);
  };

  const showCreditPackages = () => {
    const packages = creditService.getAvailablePackages();
    const packageList = packages.map(pkg => 
      `${pkg.name}: ${pkg.credits} credits for $${pkg.price}`
    ).join('\n');
    
    Alert.alert('Credit Packages', packageList);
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
    title: {
      fontSize: 20,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
    },
    creditsInfo: {
      flexDirection: 'row',
      alignItems: 'center',
    },
    creditsText: {
      fontSize: 14,
      color: isDark ? '#B0B0B0' : '#666666',
      marginLeft: 4,
    },
    tabContainer: {
      flexDirection: 'row',
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      margin: 16,
      borderRadius: 8,
      padding: 4,
    },
    tab: {
      flex: 1,
      paddingVertical: 12,
      paddingHorizontal: 16,
      borderRadius: 6,
      alignItems: 'center',
    },
    activeTab: {
      backgroundColor: '#3154A5',
    },
    tabText: {
      fontSize: 14,
      fontWeight: '600',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
    },
    activeTabText: {
      color: '#FFFFFF',
    },
    content: {
      flex: 1,
      padding: 16,
    },
    section: {
      marginBottom: 24,
    },
    sectionTitle: {
      fontSize: 18,
      fontWeight: 'bold',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      marginBottom: 12,
    },
    item: {
      backgroundColor: isDark ? '#2A2A2A' : '#F5F5F5',
      padding: 16,
      borderRadius: 12,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: isDark ? '#333' : '#E5E5E5',
    },
    itemHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      marginBottom: 8,
    },
    itemTitle: {
      fontSize: 16,
      fontWeight: '600',
      color: isDark ? '#FFFFFF' : '#1A1A1A',
      flex: 1,
    },
    priorityBadge: {
      paddingHorizontal: 8,
      paddingVertical: 4,
      borderRadius: 4,
      marginLeft: 8,
    },
    priorityHigh: {
      backgroundColor: '#FF4444',
    },
    priorityMedium: {
      backgroundColor: '#FFA500',
    },
    priorityLow: {
      backgroundColor: '#4CAF50',
    },
    priorityText: {
      color: '#FFFFFF',
      fontSize: 12,
      fontWeight: '600',
    },
    itemDescription: {
      fontSize: 14,
      color: isDark ? '#B0B0B0' : '#666666',
      marginBottom: 8,
    },
    itemAction: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    actionButton: {
      backgroundColor: '#3154A5',
      paddingVertical: 8,
      paddingHorizontal: 16,
      borderRadius: 6,
      flexDirection: 'row',
      alignItems: 'center',
    },
    actionButtonText: {
      color: '#FFFFFF',
      fontSize: 14,
      fontWeight: '600',
      marginLeft: 4,
    },
    creditsRequired: {
      fontSize: 12,
      color: isDark ? '#FFA500' : '#FF6B35',
      marginTop: 4,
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
    emptyState: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      padding: 32,
    },
    emptyText: {
      fontSize: 16,
      color: isDark ? '#B0B0B0' : '#666666',
      textAlign: 'center',
    },
  });

  const getPriorityStyle = (priority: string) => {
    switch (priority) {
      case 'high': return styles.priorityHigh;
      case 'medium': return styles.priorityMedium;
      case 'low': return styles.priorityLow;
      default: return styles.priorityLow;
    }
  };

  const renderTips = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>💡 Productivity Tips</Text>
      {tips.map((tip) => (
        <View key={tip.id} style={styles.item}>
          <View style={styles.itemHeader}>
            <Text style={styles.itemTitle}>{tip.title}</Text>
            <View style={[styles.priorityBadge, getPriorityStyle(tip.priority)]}>
              <Text style={styles.priorityText}>{tip.priority.toUpperCase()}</Text>
            </View>
          </View>
          <Text style={styles.itemDescription}>{tip.description}</Text>
          <View style={styles.itemAction}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleTipPress(tip)}
            >
              <Ionicons name="play" size={16} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>Execute</Text>
            </TouchableOpacity>
            {tip.requiresCredits && (
              <Text style={styles.creditsRequired}>
                {tip.creditsRequired} credit{tip.creditsRequired !== 1 ? 's' : ''} required
              </Text>
            )}
          </View>
        </View>
      ))}
    </View>
  );

  const renderFileActions = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>📁 File Actions</Text>
      {fileActions.map((action) => (
        <View key={action.id} style={styles.item}>
          <View style={styles.itemHeader}>
            <Text style={styles.itemTitle}>{action.name}</Text>
          </View>
          <Text style={styles.itemDescription}>{action.description}</Text>
          <View style={styles.itemAction}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleFileActionPress(action)}
            >
              <Ionicons name="folder-open" size={16} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>Open</Text>
            </TouchableOpacity>
            {action.requiresCredits && (
              <Text style={styles.creditsRequired}>
                {action.creditsRequired} credit{action.creditsRequired !== 1 ? 's' : ''} required
              </Text>
            )}
          </View>
        </View>
      ))}
    </View>
  );

  const renderSuggestions = () => (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>🚀 Suggestions</Text>
      {suggestions.map((suggestion) => (
        <View key={suggestion.id} style={styles.item}>
          <View style={styles.itemHeader}>
            <Text style={styles.itemTitle}>{suggestion.title}</Text>
            <Text style={styles.creditsRequired}>
              Priority: {suggestion.priority}/10
            </Text>
          </View>
          <Text style={styles.itemDescription}>{suggestion.description}</Text>
          <Text style={styles.creditsRequired}>
            Estimated time: {suggestion.estimatedTime}
          </Text>
          <View style={styles.itemAction}>
            <TouchableOpacity
              style={styles.actionButton}
              onPress={() => handleSuggestionPress(suggestion)}
            >
              <Ionicons name="rocket" size={16} color="#FFFFFF" />
              <Text style={styles.actionButtonText}>Start</Text>
            </TouchableOpacity>
            {suggestion.requiresCredits && (
              <Text style={styles.creditsRequired}>
                {suggestion.creditsRequired} credit{suggestion.creditsRequired !== 1 ? 's' : ''} required
              </Text>
            )}
          </View>
        </View>
      ))}
    </View>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.modal}>
        <View style={styles.header}>
          <Text style={styles.title}>Productivity Panel</Text>
          <View style={styles.creditsInfo}>
            <Ionicons name="star" size={16} color="#FFD700" />
            <Text style={styles.creditsText}>
              {userCredits?.remainingCredits || 0} credits
            </Text>
          </View>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
          </TouchableOpacity>
        </View>

        <View style={styles.tabContainer}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'tips' && styles.activeTab]}
            onPress={() => setActiveTab('tips')}
          >
            <Text style={[styles.tabText, activeTab === 'tips' && styles.activeTabText]}>
              Tips
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'files' && styles.activeTab]}
            onPress={() => setActiveTab('files')}
          >
            <Text style={[styles.tabText, activeTab === 'files' && styles.activeTabText]}>
              Files
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'suggestions' && styles.activeTab]}
            onPress={() => setActiveTab('suggestions')}
          >
            <Text style={[styles.tabText, activeTab === 'suggestions' && styles.activeTabText]}>
              Suggestions
            </Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {isLoading ? (
            <View style={styles.loadingContainer}>
              <Ionicons name="hourglass" size={48} color={isDark ? '#FFFFFF' : '#1A1A1A'} />
              <Text style={styles.loadingText}>Loading productivity data...</Text>
            </View>
          ) : (
            <>
              {activeTab === 'tips' && renderTips()}
              {activeTab === 'files' && renderFileActions()}
              {activeTab === 'suggestions' && renderSuggestions()}
            </>
          )}
        </ScrollView>
      </View>
    </Modal>
  );
};

export default ProductivityPanel;
