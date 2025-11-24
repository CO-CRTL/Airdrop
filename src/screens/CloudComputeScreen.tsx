/**
 * Cloud Compute Screen
 * Shows all cloud integrations, partners, and compute processing stats
 * Displays EDI scores and links to stocks
 */

import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, ActivityIndicator, Modal, Alert } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SafeAreaView } from 'react-native-safe-area-context';
import AppHeader from '../components/AppHeader';
import EDIDiagramCard from '../components/edi/EDIDiagramCard';
import DecentralizationCompass from '../components/compass/DecentralizationCompass';
import EdinburghDecentralisationIndexService, { EDIScore } from '../services/EdinburghDecentralisationIndexService';
import { useAuth } from '../context/UnifiedAuthContext';
import OAuthService from '../services/OAuthService';
import OnChainActionIndicator from '../components/OnChainActionIndicator';

export interface CloudProvider {
  id: string;
  name: string;
  type: 'parent' | 'partner';
  computeProcessing: number; // PB processed
  totalPBProduced: number;
  stockLink?: string;
  stockSymbol?: string;
  integrations: Array<{
    service: string;
    compute: number; // PB
    setupUrl: string;
    description: string;
  }>;
  edi?: EDIScore;
  website: string;
  logo?: string;
}

const CloudComputeScreen: React.FC = () => {
  const [providers, setProviders] = useState<CloudProvider[]>([]);
  const [selectedProvider, setSelectedProvider] = useState<CloudProvider | null>(null);
  const [loading, setLoading] = useState(true);
  const [oauthProviders, setOauthProviders] = useState<string[]>([]);
  const [isProcessingAction, setIsProcessingAction] = useState(false);
  const [pendingTransactions, setPendingTransactions] = useState<any[]>([]);
  const { user } = useAuth();
  const ediService = EdinburghDecentralisationIndexService;
  const oauthService = OAuthService.getInstance();

  // Update on state load triggered by actions
  const handleActionTrigger = useCallback(() => {
    setIsProcessingAction(true);
    loadProviders();
    if (user?.userId) {
      loadOAuthProviders();
    }
    // Simulate on-chain action processing
    setTimeout(() => {
      setIsProcessingAction(false);
    }, 2000);
  }, [user?.userId]);

  useEffect(() => {
    loadProviders();
    if (user?.userId) {
      loadOAuthProviders();
    }
  }, [user?.userId]);

  const loadOAuthProviders = async () => {
    if (!user?.userId) return;
    try {
      const providers = await oauthService.getConnectedProviders(user.userId);
      setOauthProviders(providers);
    } catch (error) {
      console.error('Error loading OAuth providers:', error);
    }
  };

  const loadProviders = async () => {
    setLoading(true);
    try {
      // Mock data - replace with actual API calls
      const mockProviders: CloudProvider[] = [
        {
          id: 'aws',
          name: 'Amazon Web Services',
          type: 'parent',
          computeProcessing: 150.5,
          totalPBProduced: 2500.3,
          stockLink: 'https://finance.yahoo.com/quote/AMZN',
          stockSymbol: 'AMZN',
          integrations: [
            {
              service: 'EC2',
              compute: 80.2,
              setupUrl: 'https://aws.amazon.com/ec2/',
              description: 'Elastic Compute Cloud'
            },
            {
              service: 'Lambda',
              compute: 45.3,
              setupUrl: 'https://aws.amazon.com/lambda/',
              description: 'Serverless compute'
            },
            {
              service: 'S3',
              compute: 25.0,
              setupUrl: 'https://aws.amazon.com/s3/',
              description: 'Object storage'
            }
          ],
          website: 'https://aws.amazon.com'
        },
        {
          id: 'gcp',
          name: 'Google Cloud Platform',
          type: 'parent',
          computeProcessing: 120.8,
          totalPBProduced: 1800.5,
          stockLink: 'https://finance.yahoo.com/quote/GOOGL',
          stockSymbol: 'GOOGL',
          integrations: [
            {
              service: 'Compute Engine',
              compute: 65.4,
              setupUrl: 'https://cloud.google.com/compute',
              description: 'Virtual machines'
            },
            {
              service: 'Cloud Functions',
              compute: 35.2,
              setupUrl: 'https://cloud.google.com/functions',
              description: 'Serverless functions'
            },
            {
              service: 'Cloud Storage',
              compute: 20.2,
              setupUrl: 'https://cloud.google.com/storage',
              description: 'Object storage'
            }
          ],
          website: 'https://cloud.google.com'
        },
        {
          id: 'azure',
          name: 'Microsoft Azure',
          type: 'parent',
          computeProcessing: 95.3,
          totalPBProduced: 1500.8,
          stockLink: 'https://finance.yahoo.com/quote/MSFT',
          stockSymbol: 'MSFT',
          integrations: [
            {
              service: 'Virtual Machines',
              compute: 50.1,
              setupUrl: 'https://azure.microsoft.com/services/virtual-machines/',
              description: 'Azure VMs'
            },
            {
              service: 'Functions',
              compute: 30.5,
              setupUrl: 'https://azure.microsoft.com/services/functions/',
              description: 'Serverless compute'
            },
            {
              service: 'Blob Storage',
              compute: 14.7,
              setupUrl: 'https://azure.microsoft.com/services/storage/blobs/',
              description: 'Object storage'
            }
          ],
          website: 'https://azure.microsoft.com'
        },
        {
          id: 'groq',
          name: 'Groq',
          type: 'partner',
          computeProcessing: 12.5,
          totalPBProduced: 85.2,
          integrations: [
            {
              service: 'LPU Inference',
              compute: 12.5,
              setupUrl: 'https://groq.com',
              description: 'AI inference compute'
            }
          ],
          website: 'https://groq.com'
        },
        {
          id: 'huawei',
          name: 'Huawei Cloud',
          type: 'parent',
          computeProcessing: 68.4,
          totalPBProduced: 420.7,
          integrations: [
            {
              service: 'ECS',
              compute: 35.2,
              setupUrl: 'https://www.huaweicloud.com/product/ecs.html',
              description: 'Elastic Cloud Server - Asia-optimized'
            },
            {
              service: 'FunctionGraph',
              compute: 18.5,
              setupUrl: 'https://www.huaweicloud.com/product/functiongraph.html',
              description: 'Serverless compute with Cardano support'
            },
            {
              service: 'OBS',
              compute: 10.3,
              setupUrl: 'https://www.huaweicloud.com/product/obs.html',
              description: 'Object Storage - Blockchain-compatible'
            },
            {
              service: 'Blockchain Service',
              compute: 4.4,
              setupUrl: 'https://www.huaweicloud.com/product/bcs.html',
              description: 'Cardano/ADA integration support'
            }
          ],
          website: 'https://www.huaweicloud.com'
        }
      ];

      // Calculate EDI for each provider
      for (const provider of mockProviders) {
        const edi = await ediService.calculateEDI(
          provider.id,
          'cloud',
          {
            governanceType: provider.type === 'parent' ? 'corporate' : 'hybrid',
            nodeCount: provider.computeProcessing * 1000, // Estimate nodes
            geographicDistribution: 0.8,
            cloudProviderDiversity: 0.7,
            dataCenterCount: Math.floor(provider.computeProcessing / 10),
            topHolderPercentage: provider.type === 'parent' ? 30 : 50,
            holderDistribution: 0.6,
            institutionalOwnership: 0.7,
            dataStorageType: 'distributed',
            dataReplication: 3,
            dataAccessControl: 'permissioned',
            networkTopology: 'mesh',
            connectionDensity: 0.8,
            redundancy: 0.9
          }
        );
        provider.edi = edi;
      }

      setProviders(mockProviders);
    } catch (error) {
      console.error('Error loading cloud providers:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatPB = (pb: number): string => {
    if (pb >= 1000) {
      return `${(pb / 1000).toFixed(2)} EB`;
    }
    return `${pb.toFixed(2)} PB`;
  };

  if (loading) {
    return (
      <SafeAreaView style={styles.container}>
        <AppHeader title="Cloud Compute" />
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#3154A5" />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Cloud Compute" />
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.title}>All Integrations & Partners</Text>
          <Text style={styles.subtitle}>
            Total Compute: {formatPB(providers.reduce((sum, p) => sum + p.computeProcessing, 0))}
          </Text>
          {oauthProviders.length > 0 && (
            <View style={styles.oauthSection}>
              <Text style={styles.oauthTitle}>Connected OAuth Providers:</Text>
              <View style={styles.oauthList}>
                {oauthProviders.map((provider) => (
                  <View key={provider} style={styles.oauthItem}>
                    <Ionicons name="checkmark-circle" size={16} color="#00D4AA" />
                    <Text style={styles.oauthText}>
                      {provider.charAt(0).toUpperCase() + provider.slice(1)}
                    </Text>
                  </View>
                ))}
              </View>
            </View>
          )}
          {oauthProviders.length === 0 && user?.userId && (
            <View style={styles.oauthWarning}>
              <Ionicons name="information-circle" size={20} color="#FF6B35" />
              <Text style={styles.oauthWarningText}>
                Connect OAuth providers to access cloud features
              </Text>
            </View>
          )}
        </View>

        {providers.map(provider => (
          <CloudProviderCard
            key={provider.id}
            provider={provider}
            onPress={() => setSelectedProvider(provider)}
          />
        ))}

        {selectedProvider && (
          <CloudProviderDetailModal
            provider={selectedProvider}
            onClose={() => setSelectedProvider(null)}
          />
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

interface CloudProviderCardProps {
  provider: CloudProvider;
  onPress: () => void;
}

const CloudProviderCard: React.FC<CloudProviderCardProps> = ({ provider, onPress }) => {
  return (
    <TouchableOpacity style={styles.providerCard} onPress={onPress} activeOpacity={0.7}>
      <View style={styles.providerHeader}>
        <View style={styles.providerInfo}>
          <Text style={styles.providerName}>{provider.name}</Text>
          <View style={styles.providerMeta}>
            <View style={styles.typeBadge}>
              <Text style={styles.typeBadgeText}>
                {provider.type === 'parent' ? 'Parent' : 'Partner'}
              </Text>
            </View>
            {provider.stockSymbol && (
              <TouchableOpacity 
                style={styles.stockLink}
                onPress={(e) => {
                  e.stopPropagation();
                  // Open stock link
                }}
              >
                <Ionicons name="trending-up" size={14} color="#3154A5" />
                <Text style={styles.stockLinkText}>{provider.stockSymbol}</Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
        {provider.edi && (
          <View style={styles.ediContainer}>
            <DecentralizationCompass edi={provider.edi} size="small" showScore={true} />
          </View>
        )}
      </View>

      <View style={styles.statsRow}>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Processing</Text>
          <Text style={styles.statValue}>{provider.computeProcessing.toFixed(1)} PB</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Total Produced</Text>
          <Text style={styles.statValue}>{provider.totalPBProduced.toFixed(1)} PB</Text>
        </View>
        <View style={styles.stat}>
          <Text style={styles.statLabel}>Services</Text>
          <Text style={styles.statValue}>{provider.integrations.length}</Text>
        </View>
      </View>

      {provider.edi && (
        <View style={styles.ediSection}>
          <EDIDiagramCard edi={provider.edi} compact showInfoIcons={true} />
        </View>
      )}

      <View style={styles.arrowContainer}>
        <Ionicons name="chevron-forward" size={20} color="#6B7280" />
      </View>
    </TouchableOpacity>
  );
};

interface CloudProviderDetailModalProps {
  provider: CloudProvider;
  onClose: () => void;
}

const CloudProviderDetailModal: React.FC<CloudProviderDetailModalProps> = ({ provider, onClose }) => {
  return (
    <Modal
      visible={true}
      transparent
      animationType="slide"
      onRequestClose={onClose}
    >
      <SafeAreaView style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{provider.name}</Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
          </View>

          <ScrollView>
            {/* Stats */}
            <View style={styles.detailStats}>
              <View style={styles.detailStat}>
                <Text style={styles.detailStatLabel}>Current Processing</Text>
                <Text style={styles.detailStatValue}>{provider.computeProcessing.toFixed(2)} PB</Text>
              </View>
              <View style={styles.detailStat}>
                <Text style={styles.detailStatLabel}>Total Produced</Text>
                <Text style={styles.detailStatValue}>{provider.totalPBProduced.toFixed(2)} PB</Text>
              </View>
            </View>

            {/* EDI */}
            {provider.edi && (
              <View style={styles.detailSection}>
                <Text style={styles.detailSectionTitle}>Decentralisation Index</Text>
                <EDIDiagramCard edi={provider.edi} compact={false} />
              </View>
            )}

            {/* Integrations */}
            <View style={styles.detailSection}>
              <Text style={styles.detailSectionTitle}>Services & Integrations</Text>
              {provider.integrations.map((integration, index) => (
                <View key={index} style={styles.integrationCard}>
                  <View style={styles.integrationHeader}>
                    <Text style={styles.integrationName}>{integration.service}</Text>
                    <Text style={styles.integrationCompute}>{integration.compute.toFixed(1)} PB</Text>
                  </View>
                  <Text style={styles.integrationDescription}>{integration.description}</Text>
                  <TouchableOpacity 
                    style={styles.setupButton}
                    onPress={() => {
                      // Open setup URL
                    }}
                  >
                    <Ionicons name="settings-outline" size={16} color="#3154A5" />
                    <Text style={styles.setupButtonText}>Set Up Account</Text>
                  </TouchableOpacity>
                </View>
              ))}
            </View>

            {/* Stock link */}
            {provider.stockLink && (
              <TouchableOpacity style={styles.stockButton}>
                <Ionicons name="trending-up" size={20} color="#FFFFFF" />
                <Text style={styles.stockButtonText}>View Stock: {provider.stockSymbol}</Text>
              </TouchableOpacity>
            )}
          </ScrollView>
        </View>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  scrollView: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  actionIndicator: {
    padding: 8,
    alignItems: 'flex-end',
  },
  header: {
    padding: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  providerCard: {
    backgroundColor: '#FFFFFF',
    margin: 16,
    marginBottom: 8,
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  providerHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  providerInfo: {
    flex: 1,
  },
  providerName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 8,
  },
  providerMeta: {
    flexDirection: 'row',
    gap: 8,
    alignItems: 'center',
  },
  typeBadge: {
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  typeBadgeText: {
    fontSize: 10,
    fontWeight: '600',
    color: '#3154A5',
  },
  stockLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  stockLinkText: {
    fontSize: 12,
    color: '#3154A5',
    fontWeight: '500',
  },
  ediContainer: {
    marginLeft: 12,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  stat: {
    alignItems: 'center',
  },
  statLabel: {
    fontSize: 10,
    color: '#6B7280',
    marginBottom: 4,
  },
  statValue: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
  },
  ediSection: {
    marginTop: 12,
    paddingTop: 12,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  arrowContainer: {
    position: 'absolute',
    right: 16,
    top: '50%',
    transform: [{ translateY: -10 }],
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    paddingTop: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '700',
    color: '#111827',
  },
  detailStats: {
    flexDirection: 'row',
    padding: 16,
    gap: 16,
  },
  detailStat: {
    flex: 1,
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 12,
  },
  detailStatLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 8,
  },
  detailStatValue: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
  },
  detailSection: {
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  detailSectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
  },
  integrationCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
  },
  integrationHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  integrationName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
  },
  integrationCompute: {
    fontSize: 14,
    fontWeight: '700',
    color: '#3154A5',
  },
  integrationDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 12,
  },
  setupButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    alignSelf: 'flex-start',
    backgroundColor: '#EEF2FF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
  },
  setupButtonText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#3154A5',
  },
  stockButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    backgroundColor: '#3154A5',
    padding: 16,
    margin: 16,
    borderRadius: 12,
  },
  stockButtonText: {
    fontSize: 16,
    fontWeight: '700',
    color: '#FFFFFF',
  },
});

export default CloudComputeScreen;

