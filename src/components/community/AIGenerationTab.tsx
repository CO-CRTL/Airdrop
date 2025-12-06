import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Switch,
  Modal,
  Image,
  Dimensions
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import AIGenerationService, { AIGenerationPlan, UserAIBalance } from '../../services/AIGenerationService';
import { useAuth } from '../../context/UnifiedAuthContext';

interface AIGenerationTabProps {
  visible: boolean;
  onClose: () => void;
}

const { width } = Dimensions.get('window');

const AIGenerationTab: React.FC<AIGenerationTabProps> = ({ visible, onClose }) => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<'generate' | 'plans' | 'history'>('generate');
  const [userBalance, setUserBalance] = useState<UserAIBalance | null>(null);
  const [plans, setPlans] = useState<AIGenerationPlan[]>([]);
  const [loading, setLoading] = useState(false);
  const [aiService] = useState(() => AIGenerationService.getInstance());

  // Generation form state
  const [prompt, setPrompt] = useState('');
  const [generationType, setGenerationType] = useState<'image' | 'video'>('image');
  const [concurrentGenerations, setConcurrentGenerations] = useState(1);
  const [videoDuration, setVideoDuration] = useState(4);
  const [showAdvancedSettings, setShowAdvancedSettings] = useState(false);

  useEffect(() => {
    if (visible) {
      loadUserData();
    }
  }, [visible]);

  const loadUserData = async () => {
    try {
      setLoading(true);
      const balance = await aiService.getUserBalance();
      const availablePlans = aiService.getAvailablePlans();
      
      setUserBalance(balance);
      setPlans(availablePlans);
    } catch (error) {
      console.error('Error loading user data:', error);
      Alert.alert('Error', 'Failed to load user data');
    } finally {
      setLoading(false);
    }
  };

  const handleGenerate = async () => {
    if (!prompt.trim()) {
      Alert.alert('Error', 'Please enter a prompt');
      return;
    }

    try {
      setLoading(true);
      
      const canGenerate = await aiService.canGenerateContent(
        generationType, 
        concurrentGenerations
      );

      if (!canGenerate.canGenerate) {
        Alert.alert('Cannot Generate', canGenerate.reason || 'Unknown error');
        return;
      }

      const request = {
        type: generationType,
        prompt: prompt.trim(),
        imagePoints: canGenerate.cost.imagePoints,
        videoPoints: canGenerate.cost.videoPoints,
        concurrentGenerations,
        videoDuration: generationType === 'video' ? videoDuration : undefined,
        settings: {
          quality: 'high' as const,
          aspectRatio: '1:1'
        }
      };

      const result = await aiService.generateContent(request);
      
      Alert.alert(
        'Generation Complete!', 
        `Your ${generationType} has been generated successfully.`,
        [
          { text: 'View Result', onPress: () => console.log('View result:', result) },
          { text: 'OK' }
        ]
      );

      // Refresh balance
      await loadUserData();
      setPrompt(''); we should recommend Creative page
    } catch (error) {
      console.error('Error generating content:', error);
      Alert.alert('Error', 'Failed to generate content');
    } finally {
      setLoading(false);
    }
  };

  const handlePurchasePlan = async (plan: AIGenerationPlan) => {
    if (plan.type === 'active') {
      Alert.alert('Info', 'Active credits are automatically granted based on your status');
      return;
    }

    Alert.alert(
      'Purchase Plan',
      `Purchase ${plan.name} for ${plan.priceADA} ADA?\n\nYou will receive:\n• ${plan.imagePoints} Image Points\n• ${plan.videoPoints} Video Points`,
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Purchase', 
          onPress: async () => {
            try {
              setLoading(true);
              const success = await aiService.purchasePlan(plan.id, plan.priceADA);
              if (success) {
                Alert.alert('Success', 'Plan purchased successfully!');
                await loadUserData();
              } else {
                Alert.alert('Error', 'Failed to purchase plan');
              }
            } catch (error) {
              console.error('Error purchasing plan:', error);
              Alert.alert('Error', 'Failed to purchase plan');
            } finally {
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  const renderGenerationTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.balanceCard}>
        <Text style={styles.balanceTitle}>Your Balance</Text>
        <View style={styles.balanceRow}>
          <View style={styles.balanceItem}>
            <Ionicons name="image" size={20} color="#4CAF50" />
            <Text style={styles.balanceText}>{userBalance?.imagePoints || 0} IP</Text>
          </View>
          <View style={styles.balanceItem}>
            <Ionicons name="videocam" size={20} color="#2196F3" />
            <Text style={styles.balanceText}>{userBalance?.videoPoints || 0} VP</Text>
          </View>
        </View>
        <Text style={styles.activeCredits}>
          Active Credits: {userBalance?.activeCredits || 0}
        </Text>
      </View>

      <View style={styles.generationForm}>
        <Text style={styles.sectionTitle}>Generate Content</Text>
        
        <View style={styles.typeSelector}>
          <TouchableOpacity
            style={[styles.typeButton, generationType === 'image' && styles.typeButtonActive]}
            onPress={() => setGenerationType('image')}
          >
            <Ionicons name="image" size={20} color={generationType === 'image' ? '#fff' : '#666'} />
            <Text style={[styles.typeButtonText, generationType === 'image' && styles.typeButtonTextActive]}>
              Image (1 IP)
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.typeButton, generationType === 'video' && styles.typeButtonActive]}
            onPress={() => setGenerationType('video')}
          >
            <Ionicons name="videocam" size={20} color={generationType === 'video' ? '#fff' : '#666'} />
            <Text style={[styles.typeButtonText, generationType === 'video' && styles.typeButtonTextActive]}>
              Video (1 VP)
            </Text>
          </TouchableOpacity>
        </View>

        <TextInput
          style={styles.promptInput}
          placeholder="Describe what you want to generate..."
          value={prompt}
          onChangeText={setPrompt}
          multiline
          numberOfLines={3}
        />

        {generationType === 'video' && (
          <View style={styles.videoSettings}>
            <Text style={styles.settingLabel}>Video Duration (seconds)</Text>
            <View style={styles.durationSelector}>
              {[2, 4, 6, 8].map(duration => (
                <TouchableOpacity
                  key={duration}
                  style={[styles.durationButton, videoDuration === duration && styles.durationButtonActive]}
                  onPress={() => setVideoDuration(duration)}
                >
                  <Text style={[styles.durationButtonText, videoDuration === duration && styles.durationButtonTextActive]}>
                    {duration}s
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        )}

        <View style={styles.concurrentSelector}>
          <Text style={styles.settingLabel}>Concurrent Generations</Text>
          <View style={styles.concurrentButtons}>
            {[1, 2, 3, 4].map(count => (
              <TouchableOpacity
                key={count}
                style={[styles.concurrentButton, concurrentGenerations === count && styles.concurrentButtonActive]}
                onPress={() => setConcurrentGenerations(count)}
              >
                <Text style={[styles.concurrentButtonText, concurrentGenerations === count && styles.concurrentButtonTextActive]}>
                  {count}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity
          style={[styles.generateButton, loading && styles.generateButtonDisabled]}
          onPress={handleGenerate}
          disabled={loading}
        >
          <Ionicons name="sparkles" size={20} color="#fff" />
          <Text style={styles.generateButtonText}>
            {loading ? 'Generating...' : 'Generate Content'}
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderPlansTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Available Plans</Text>
      
      {plans.map(plan => (
        <View key={plan.id} style={styles.planCard}>
          <View style={styles.planHeader}>
            <Text style={styles.planName}>{plan.name}</Text>
            <Text style={styles.planPrice}>
              {plan.priceADA === 0 ? 'Free' : `${plan.priceADA} ADA`}
            </Text>
          </View>
          
          <View style={styles.planDetails}>
            <View style={styles.planPoints}>
              <View style={styles.pointItem}>
                <Ionicons name="image" size={16} color="#4CAF50" />
                <Text style={styles.pointText}>{plan.imagePoints} IP</Text>
              </View>
              <View style={styles.pointItem}>
                <Ionicons name="videocam" size={16} color="#2196F3" />
                <Text style={styles.pointText}>{plan.videoPoints} VP</Text>
              </View>
            </View>
            
            <View style={styles.planFeatures}>
              {plan.features.map((feature, index) => (
                <Text key={index} style={styles.featureText}>• {feature}</Text>
              ))}
            </View>
          </View>
          
          <TouchableOpacity
            style={styles.purchaseButton}
            onPress={() => handlePurchasePlan(plan)}
          >
            <Text style={styles.purchaseButtonText}>
              {plan.type === 'active' ? 'Automatic' : 'Purchase'}
            </Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );

  const renderHistoryTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={styles.sectionTitle}>Generation History</Text>
      <View style={styles.placeholder}>
        <Ionicons name="time" size={48} color="#ccc" />
        <Text style={styles.placeholderText}>No generations yet</Text>
        <Text style={styles.placeholderSubtext}>Your AI generation history will appear here</Text>
      </View>
    </ScrollView>
  );

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet">
      <View style={styles.container}>
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#666" />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>AI Generation</Text>
          <View style={styles.placeholder} />
        </View>

        <View style={styles.tabBar}>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'generate' && styles.tabActive]}
            onPress={() => setActiveTab('generate')}
          >
            <Ionicons name="sparkles" size={20} color={activeTab === 'generate' ? '#007AFF' : '#666'} />
            <Text style={[styles.tabText, activeTab === 'generate' && styles.tabTextActive]}>
              Generate
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'plans' && styles.tabActive]}
            onPress={() => setActiveTab('plans')}
          >
            <Ionicons name="card" size={20} color={activeTab === 'plans' ? '#007AFF' : '#666'} />
            <Text style={[styles.tabText, activeTab === 'plans' && styles.tabTextActive]}>
              Plans
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.tab, activeTab === 'history' && styles.tabActive]}
            onPress={() => setActiveTab('history')}
          >
            <Ionicons name="time" size={20} color={activeTab === 'history' ? '#007AFF' : '#666'} />
            <Text style={[styles.tabText, activeTab === 'history' && styles.tabTextActive]}>
              History
            </Text>
          </TouchableOpacity>
        </View>

        {activeTab === 'generate' && renderGenerationTab()}
        {activeTab === 'plans' && renderPlansTab()}
        {activeTab === 'history' && renderHistoryTab()}
      </View>

    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  closeButton: {
    padding: 8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
  },
  placeholder: {
    width: 40,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#e0e0e0',
  },
  tab: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 16,
    gap: 8,
  },
  tabActive: {
    borderBottomWidth: 2,
    borderBottomColor: '#007AFF',
  },
  tabText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  tabTextActive: {
    color: '#007AFF',
  },
  tabContent: {
    flex: 1,
    padding: 20,
  },
  balanceCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  balanceTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 12,
  },
  balanceRow: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 8,
  },
  balanceItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  balanceText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  activeCredits: {
    fontSize: 14,
    color: '#666',
  },
  generationForm: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 16,
  },
  typeSelector: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  typeButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e0e0e0',
    gap: 8,
  },
  typeButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  typeButtonText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  typeButtonTextActive: {
    color: '#fff',
  },
  promptInput: {
    borderWidth: 1,
    borderColor: '#e0e0e0',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    textAlignVertical: 'top',
    marginBottom: 20,
    minHeight: 80,
  },
  videoSettings: {
    marginBottom: 20,
  },
  settingLabel: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    marginBottom: 8,
  },
  durationSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  durationButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  durationButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  durationButtonText: {
    fontSize: 14,
    color: '#666',
  },
  durationButtonTextActive: {
    color: '#fff',
  },
  concurrentSelector: {
    marginBottom: 20,
  },
  concurrentButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  concurrentButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  concurrentButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  concurrentButtonText: {
    fontSize: 14,
    color: '#666',
  },
  concurrentButtonTextActive: {
    color: '#fff',
  },
  generateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    paddingVertical: 16,
    borderRadius: 8,
    gap: 8,
  },
  generateButtonDisabled: {
    backgroundColor: '#ccc',
  },
  generateButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
  planCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 20,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  planName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
  },
  planPrice: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  planDetails: {
    marginBottom: 16,
  },
  planPoints: {
    flexDirection: 'row',
    gap: 20,
    marginBottom: 12,
  },
  pointItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  pointText: {
    fontSize: 14,
    color: '#333',
    fontWeight: '500',
  },
  planFeatures: {
    gap: 4,
  },
  featureText: {
    fontSize: 14,
    color: '#666',
  },
  purchaseButton: {
    backgroundColor: '#007AFF',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  purchaseButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#fff',
  },
});

export default AIGenerationTab;
