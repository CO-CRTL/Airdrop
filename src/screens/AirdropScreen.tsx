import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  SafeAreaView,
  ScrollView,
  Platform,
  TouchableOpacity,
  Alert,
  ActivityIndicator
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

import Card from '../components/Card';
import Button from '../components/Button';
import InputField from '../components/InputField';
import AirdropService, { AirdropCreate, AirdropDetails } from '../services/AirdropService';
import CardanoBlockchainService from '../services/CardanoBlockchainService';

const AirdropScreen: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'create' | 'active'>('active');
  const [loading, setLoading] = useState(false);
  const [activeAirdrops, setActiveAirdrops] = useState<AirdropDetails[]>([]);
  
  // Create airdrop form state
  const [formData, setFormData] = useState<AirdropCreate>({
    tokenPolicyId: '',
    tokenName: '',
    amount: 0,
    totalValue: 0,
    description: '',
    duration: 30 // 30 days default
  });

  useEffect(() => {
    loadActiveAirdrops();
  }, []);

  const loadActiveAirdrops = async () => {
    try {
      setLoading(true);
      const airdrops = await AirdropService.getActiveAirdrops();
      setActiveAirdrops(airdrops);
    } catch (error) {
      console.error('Error loading airdrops:', error);
      Alert.alert('Error', 'Failed to load airdrops');
    } finally {
      setLoading(false);
    }
  };

  const handleCreateAirdrop = async () => {
    try {
      // Validate form
      if (!formData.tokenPolicyId || !formData.tokenName || formData.amount <= 0 || formData.totalValue < 50) {
        Alert.alert('Invalid Input', 'Please fill all fields correctly. Minimum value is 50 ADA.');
        return;
      }

      // Validate token first
      const isValidToken = await AirdropService.validateToken(formData.tokenPolicyId, formData.tokenName);
      if (!isValidToken) {
        Alert.alert('Invalid Token', 'The specified token could not be validated.');
        return;
      }

      setLoading(true);

      // Create airdrop
      const airdropId = await AirdropService.createAirdrop(formData);
      
      if (airdropId) {
        Alert.alert(
          'Airdrop Created!',
          'Your airdrop has been successfully created and tokens have been transferred to the Future Dispenser wallet.',
          [
            {
              text: 'OK',
              onPress: () => {
                // Reset form
                setFormData({
                  tokenPolicyId: '',
                  tokenName: '',
                  amount: 0,
                  totalValue: 0,
                  description: '',
                  duration: 30
                });
                // Reload airdrops
                loadActiveAirdrops();
                // Switch to active tab
                setActiveTab('active');
              }
            }
          ]
        );
      }
    } catch (error) {
      console.error('Error creating airdrop:', error);
      Alert.alert('Error', error instanceof Error ? error.message : 'Failed to create airdrop');
    } finally {
      setLoading(false);
    }
  };

  const renderCreateForm = () => (
    <Card title="Create New Airdrop" style={styles.formCard}>
      <Text style={styles.subtitle}>
        Distribute any Cardano native token to CO holders. Minimum value: 50 ADA.
      </Text>
      
      <InputField
        label="Token Policy ID"
        placeholder="e.g., policy1234567890abcdef..."
        value={formData.tokenPolicyId}
        onChangeText={(text) => setFormData(prev => ({ ...prev, tokenPolicyId: text }))}
      />
      
      <InputField
        label="Token Name"
        placeholder="e.g., MyToken"
        value={formData.tokenName}
        onChangeText={(text) => setFormData(prev => ({ ...prev, tokenName: text }))}
      />
      
      <InputField
        label="Amount"
        placeholder="Number of tokens to airdrop"
        value={formData.amount.toString()}
        onChangeText={(text) => setFormData(prev => ({ ...prev, amount: parseFloat(text) || 0 }))}
        keyboardType="numeric"
      />
      
      <InputField
        label="Total Value (ADA)"
        placeholder="Minimum 50 ADA"
        value={formData.totalValue.toString()}
        onChangeText={(text) => setFormData(prev => ({ ...prev, totalValue: parseFloat(text) || 0 }))}
        keyboardType="numeric"
      />
      
      <InputField
        label="Description (Optional)"
        placeholder="Describe your airdrop..."
        value={formData.description}
        onChangeText={(text) => setFormData(prev => ({ ...prev, description: text }))}
        multiline
      />
      
      <InputField
        label="Duration (Days)"
        placeholder="How many days available for claiming"
        value={formData.duration?.toString() || ''}
        onChangeText={(text) => setFormData(prev => ({ ...prev, duration: parseInt(text) || 30 }))}
        keyboardType="numeric"
      />
      
      <View style={styles.infoBox}>
        <Ionicons name="information-circle" size={20} color="#3154A5" />
        <Text style={styles.infoText}>
          Tokens will be distributed proportionally based on each user's CO balance. 
          Only users with exactly 7 members online in their window will be eligible.
        </Text>
      </View>
      
      <Button
        title="Create Airdrop"
        onPress={handleCreateAirdrop}
        loading={loading}
        disabled={formData.totalValue < 50}
        style={styles.createButton}
      />
    </Card>
  );

  const renderActiveAirdrops = () => (
    <View>
      <View style={styles.headerRow}>
        <Text style={styles.sectionTitle}>Active Airdrops</Text>
        <TouchableOpacity onPress={loadActiveAirdrops} style={styles.refreshButton}>
          <Ionicons name="refresh" size={20} color="#3154A5" />
        </TouchableOpacity>
      </View>
      
      {loading ? (
        <ActivityIndicator size="large" color="#3154A5" style={styles.loader} />
      ) : activeAirdrops.length > 0 ? (
        activeAirdrops.map((airdrop) => (
          <Card key={airdrop.id} style={styles.airdropCard}>
            <View style={styles.airdropHeader}>
              <Text style={styles.tokenName}>{airdrop.tokenName}</Text>
              <View style={styles.statusBadge}>
                <Text style={styles.statusText}>{airdrop.status}</Text>
              </View>
            </View>
            
            <View style={styles.airdropDetails}>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Total Amount:</Text>
                <Text style={styles.detailValue}>{airdrop.totalAmount.toLocaleString()}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Total Value:</Text>
                <Text style={styles.detailValue}>{airdrop.totalValue} ADA</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Available:</Text>
                <Text style={styles.detailValue}>{airdrop.available.toLocaleString()}</Text>
              </View>
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Distributor:</Text>
                <Text style={styles.detailValue}>{airdrop.distributor}</Text>
              </View>
            </View>
            
            {airdrop.description && (
              <Text style={styles.description}>{airdrop.description}</Text>
            )}
            
            <Text style={styles.createdAt}>
              Created: {new Date(airdrop.createdAt).toLocaleDateString()}
            </Text>
          </Card>
        ))
      ) : (
        <Card style={styles.emptyCard}>
          <View style={styles.emptyContent}>
            <Ionicons name="gift-outline" size={48} color="#6B7280" />
            <Text style={styles.emptyTitle}>No Active Airdrops</Text>
            <Text style={styles.emptySubtitle}>
              Be the first to create an airdrop for the community!
            </Text>
          </View>
        </Card>
      )}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <View style={styles.tabContainer}>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'active' && styles.activeTab]}
          onPress={() => setActiveTab('active')}
        >
          <Text style={[styles.tabText, activeTab === 'active' && styles.activeTabText]}>
            Active Airdrops
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.tab, activeTab === 'create' && styles.activeTab]}
          onPress={() => setActiveTab('create')}
        >
          <Text style={[styles.tabText, activeTab === 'create' && styles.activeTabText]}>
            Create Airdrop
          </Text>
        </TouchableOpacity>
        </View>
      
      <ScrollView style={styles.scrollView} contentContainerStyle={styles.content}>
        {activeTab === 'create' ? renderCreateForm() : renderActiveAirdrops()}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F3F4F6',
  },
  tabContainer: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 16,
    marginTop: Platform.OS === 'android' ? 40 : 16,
    borderRadius: 8,
    padding: 4,
  },
  tab: {
    flex: 1,
    paddingVertical: 12,
    alignItems: 'center',
    borderRadius: 6,
  },
  activeTab: {
    backgroundColor: '#3154A5',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
  },
  activeTabText: {
    color: '#FFFFFF',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  content: {
    paddingBottom: 32,
  },
  formCard: {
    marginBottom: 16,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 20,
    lineHeight: 20,
  },
  infoBox: {
    flexDirection: 'row',
    backgroundColor: '#EBF5FF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  infoText: {
    fontSize: 12,
    color: '#3154A5',
    marginLeft: 8,
    flex: 1,
    lineHeight: 16,
  },
  createButton: {
    marginTop: 8,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333333',
  },
  refreshButton: {
    padding: 8,
  },
  loader: {
    marginVertical: 32,
  },
  airdropCard: {
    marginBottom: 16,
  },
  airdropHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  tokenName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333333',
  },
  statusBadge: {
    backgroundColor: '#10B981',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    fontSize: 12,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  airdropDetails: {
    marginBottom: 12,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  detailValue: {
    fontSize: 14,
    color: '#333333',
    fontWeight: '500',
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
    lineHeight: 20,
  },
  createdAt: {
    fontSize: 12,
    color: '#9CA3AF',
  },
  emptyCard: {
    paddingVertical: 48,
  },
  emptyContent: {
    alignItems: 'center',
  },
  emptyTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#6B7280',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});

export default AirdropScreen; 