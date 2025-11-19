/**
 * Enhanced Wallet Display Component
 * - Customizable (expandable/reducible content)
 * - On-chain content always visible (cannot be removed)
 * - Links to voting stuff for DReps - QR
 * - Custom widget and badge focused for shops
 * - Deep insight into wallet with templates (temperature checks)
 * - Network clusters of transactions visualization
 * - Incoming and outgoing transactions
 * - Coins in block validation of their pools
 * - AI integration on any action
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Modal,
  TextInput,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/UnifiedAuthContext';
import EDIShapeVisual from '../edi/EDIShapeVisual';
import EdinburghDecentralisationIndexService, { TrueEDIScore } from '../../services/EdinburghDecentralisationIndexService';
import WalletOptInVotingService from '../../services/WalletOptInVotingService';
// QR Code will be generated using a library or service
// import QRCode from 'react-native-qrcode-svg';

interface EnhancedWalletDisplayProps {
  walletAddress: string;
  currency?: string;
  onAirdropToJoin?: () => void;
  onAirdropToQueue?: (queueId: string) => void;
  onCustomize?: () => void;
}

interface WalletTemplate {
  id: string;
  name: string;
  description: string;
  checks: Array<{
    type: 'temperature' | 'activity' | 'balance' | 'transactions';
    threshold: number;
    condition: 'above' | 'below' | 'equals';
  }>;
}

const EnhancedWalletDisplay: React.FC<EnhancedWalletDisplayProps> = ({
  walletAddress,
  currency = 'USD',
  onAirdropToJoin,
  onAirdropToQueue,
  onCustomize,
}) => {
  const { user } = useAuth();
  const [expandedSections, setExpandedSections] = useState<Set<string>>(new Set(['onchain']));
  const [trueEDI, setTrueEDI] = useState<TrueEDIScore | null>(null);
  const [showQR, setShowQR] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [templates, setTemplates] = useState<WalletTemplate[]>([]);
  const [showNetworkClusters, setShowNetworkClusters] = useState(false);
  const [showAIModal, setShowAIModal] = useState(false);
  const [aiQuery, setAiQuery] = useState('');

  useEffect(() => {
    loadTrueEDI();
    loadTemplates();
  }, [walletAddress]);

  const loadTrueEDI = async () => {
    try {
      const ediService = EdinburghDecentralisationIndexService;
      // Get chains this wallet interacts with
      const chainIds = ['cardano', 'ergo']; // TODO: Get actual chains
      const trueEDIResult = await ediService.calculateTrueEDI(walletAddress, chainIds);
      setTrueEDI(trueEDIResult);
    } catch (error) {
      console.error('Error loading TRUE EDI:', error);
    }
  };

  const loadTemplates = async () => {
    // Load wallet templates for temperature checks
    // TODO: Load from storage/service
    setTemplates([
      {
        id: 'temp1',
        name: 'High Activity Check',
        description: 'Wallet with high transaction volume',
        checks: [
          { type: 'transactions', threshold: 100, condition: 'above' },
          { type: 'activity', threshold: 50, condition: 'above' },
        ],
      },
    ]);
  };

  const toggleSection = (section: string) => {
    const newExpanded = new Set(expandedSections);
    if (newExpanded.has(section)) {
      newExpanded.delete(section);
    } else {
      newExpanded.add(section);
    }
    setExpandedSections(newExpanded);
  };

  const handleAIAction = async (action: string) => {
    setAiQuery(action);
    setShowAIModal(true);
    // TODO: Integrate with AI service
  };

  return (
    <ScrollView style={styles.container}>
      {/* Header */}
      <View style={styles.header}>
        <View style={styles.headerLeft}>
          <Text style={styles.walletAddress}>{walletAddress.slice(0, 12)}...</Text>
          <Text style={styles.currencyLabel}>Currency: {currency}</Text>
        </View>
        <View style={styles.headerRight}>
          <TouchableOpacity onPress={() => setShowQR(true)} style={styles.iconButton}>
            <Ionicons name="qr-code-outline" size={24} color="#3154A5" />
          </TouchableOpacity>
          <TouchableOpacity onPress={onCustomize} style={styles.iconButton}>
            <Ionicons name="settings-outline" size={24} color="#3154A5" />
          </TouchableOpacity>
        </View>
      </View>

      {/* Airdropped Value - Clearly displayed */}
      <View style={styles.airdroppedSection}>
        <Text style={styles.airdroppedLabel}>Airdropped Value</Text>
        <Text style={styles.airdroppedValue}>$12,450.00</Text>
        <View style={styles.airdropActions}>
          <TouchableOpacity style={styles.airdropButton} onPress={onAirdropToJoin}>
            <Ionicons name="add-circle" size={20} color="#FFFFFF" />
            <Text style={styles.airdropButtonText}>Airdrop to Join</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* TRUE EDI Display */}
      {trueEDI && (
        <View style={styles.ediSection}>
          <Text style={styles.sectionTitle}>TRUE EDI</Text>
          <Text style={styles.ediSubtitle}>
            Wallet EDI: {trueEDI.walletEDI.toFixed(1)} + Chains EDI: {trueEDI.chainsEDI.toFixed(1)} = {trueEDI.trueEDI.toFixed(1)}
          </Text>
          <EDIShapeVisual trueEDI={trueEDI} size={200} />
        </View>
      )}

      {/* On-Chain Content - Always Visible (Cannot be removed) */}
      <View style={styles.onChainSection}>
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => toggleSection('onchain')}
        >
          <Ionicons name="link" size={20} color="#3154A5" />
          <Text style={styles.sectionTitle}>On-Chain Content</Text>
          <Ionicons
            name={expandedSections.has('onchain') ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#6B7280"
          />
        </TouchableOpacity>
        {expandedSections.has('onchain') && (
          <View style={styles.sectionContent}>
            <View style={styles.onChainItem}>
              <Text style={styles.onChainLabel}>Balance</Text>
              <Text style={styles.onChainValue}>1,250.50 ADA</Text>
            </View>
            <View style={styles.onChainItem}>
              <Text style={styles.onChainLabel}>Transactions</Text>
              <Text style={styles.onChainValue}>1,234</Text>
            </View>
            <View style={styles.onChainItem}>
              <Text style={styles.onChainLabel}>Staked</Text>
              <Text style={styles.onChainValue}>500.00 ADA</Text>
            </View>
          </View>
        )}
      </View>

      {/* Voting Links for DReps */}
      <View style={styles.votingSection}>
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => toggleSection('voting')}
        >
          <Ionicons name="checkmark-circle" size={20} color="#3154A5" />
          <Text style={styles.sectionTitle}>Voting & DReps</Text>
          <Ionicons
            name={expandedSections.has('voting') ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#6B7280"
          />
        </TouchableOpacity>
        {expandedSections.has('voting') && (
          <View style={styles.sectionContent}>
            <TouchableOpacity style={styles.votingButton}>
              <Ionicons name="people" size={20} color="#3154A5" />
              <Text style={styles.votingButtonText}>CORep Delegation</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.votingButton}>
              <Ionicons name="create" size={20} color="#3154A5" />
              <Text style={styles.votingButtonText}>Caster Proposals</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.votingButton} onPress={() => setShowQR(true)}>
              <Ionicons name="qr-code" size={20} color="#3154A5" />
              <Text style={styles.votingButtonText}>Voting QR Code</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Queues Created */}
      <View style={styles.queuesSection}>
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => toggleSection('queues')}
        >
          <Ionicons name="list" size={20} color="#3154A5" />
          <Text style={styles.sectionTitle}>Queues Created</Text>
          <Ionicons
            name={expandedSections.has('queues') ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#6B7280"
          />
        </TouchableOpacity>
        {expandedSections.has('queues') && (
          <View style={styles.sectionContent}>
            <Text style={styles.emptyText}>No queues created yet</Text>
            {/* TODO: List queues created by this wallet */}
          </View>
        )}
      </View>

      {/* Network Clusters Visualization */}
      <View style={styles.clustersSection}>
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => {
            toggleSection('clusters');
            setShowNetworkClusters(!showNetworkClusters);
          }}
        >
          <Ionicons name="git-network" size={20} color="#3154A5" />
          <Text style={styles.sectionTitle}>Network Clusters</Text>
          <Ionicons
            name={expandedSections.has('clusters') ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#6B7280"
          />
        </TouchableOpacity>
        {expandedSections.has('clusters') && (
          <View style={styles.sectionContent}>
            <Text style={styles.clusterInfo}>
              Transaction network visualization showing connections between addresses
            </Text>
            {/* TODO: Render network cluster visualization */}
            <TouchableOpacity
              style={styles.aiButton}
              onPress={() => handleAIAction('Analyze network clusters')}
            >
              <Ionicons name="sparkles" size={20} color="#FFFFFF" />
              <Text style={styles.aiButtonText}>Analyze with AI</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Transactions */}
      <View style={styles.transactionsSection}>
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => toggleSection('transactions')}
        >
          <Ionicons name="swap-horizontal" size={20} color="#3154A5" />
          <Text style={styles.sectionTitle}>Transactions</Text>
          <Ionicons
            name={expandedSections.has('transactions') ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#6B7280"
          />
        </TouchableOpacity>
        {expandedSections.has('transactions') && (
          <View style={styles.sectionContent}>
            <View style={styles.transactionTabs}>
              <TouchableOpacity style={styles.transactionTab}>
                <Text style={styles.transactionTabText}>Incoming</Text>
              </TouchableOpacity>
              <TouchableOpacity style={styles.transactionTab}>
                <Text style={styles.transactionTabText}>Outgoing</Text>
              </TouchableOpacity>
            </View>
            {/* TODO: List transactions */}
            <TouchableOpacity
              style={styles.aiButton}
              onPress={() => handleAIAction('Explain transaction flow')}
            >
              <Ionicons name="sparkles" size={20} color="#FFFFFF" />
              <Text style={styles.aiButtonText}>Analyze with AI</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Templates */}
      <View style={styles.templatesSection}>
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => {
            toggleSection('templates');
            setShowTemplates(!showTemplates);
          }}
        >
          <Ionicons name="document-text" size={20} color="#3154A5" />
          <Text style={styles.sectionTitle}>Templates</Text>
          <Ionicons
            name={expandedSections.has('templates') ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#6B7280"
          />
        </TouchableOpacity>
        {expandedSections.has('templates') && (
          <View style={styles.sectionContent}>
            {templates.map((template) => (
              <TouchableOpacity key={template.id} style={styles.templateCard}>
                <Text style={styles.templateName}>{template.name}</Text>
                <Text style={styles.templateDescription}>{template.description}</Text>
              </TouchableOpacity>
            ))}
            <TouchableOpacity style={styles.createTemplateButton}>
              <Ionicons name="add-circle-outline" size={20} color="#3154A5" />
              <Text style={styles.createTemplateText}>Create Template</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>

      {/* Custom Widgets & Badges */}
      <View style={styles.widgetsSection}>
        <TouchableOpacity
          style={styles.sectionHeader}
          onPress={() => toggleSection('widgets')}
        >
          <Ionicons name="grid" size={20} color="#3154A5" />
          <Text style={styles.sectionTitle}>Widgets & Badges</Text>
          <Ionicons
            name={expandedSections.has('widgets') ? 'chevron-up' : 'chevron-down'}
            size={20}
            color="#6B7280"
          />
        </TouchableOpacity>
        {expandedSections.has('widgets') && (
          <View style={styles.sectionContent}>
            <Text style={styles.emptyText}>No custom widgets yet</Text>
            {/* TODO: Show custom widgets and badges */}
          </View>
        )}
      </View>

      {/* QR Code Modal */}
      <Modal visible={showQR} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowQR(false)}
            >
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>Wallet QR Code</Text>
            <View style={styles.qrPlaceholder}>
              <Ionicons name="qr-code" size={120} color="#3154A5" />
              <Text style={styles.qrPlaceholderText}>QR Code for{'\n'}{walletAddress}</Text>
            </View>
            <Text style={styles.modalSubtitle}>{walletAddress}</Text>
          </View>
        </View>
      </Modal>

      {/* AI Modal */}
      <Modal visible={showAIModal} transparent animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalContent}>
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => setShowAIModal(false)}
            >
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>AI Analysis</Text>
            <TextInput
              style={styles.aiInput}
              value={aiQuery}
              onChangeText={setAiQuery}
              placeholder="Ask AI about this wallet..."
              multiline
            />
            <TouchableOpacity style={styles.aiSubmitButton}>
              <Text style={styles.aiSubmitText}>Analyze</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#FFFFFF',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  headerLeft: {
    flex: 1,
  },
  walletAddress: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
  },
  currencyLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
  headerRight: {
    flexDirection: 'row',
    gap: 12,
  },
  iconButton: {
    padding: 8,
  },
  airdroppedSection: {
    padding: 16,
    backgroundColor: '#F0FDF4',
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  airdroppedLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 4,
  },
  airdroppedValue: {
    fontSize: 32,
    fontWeight: '700',
    color: '#10B981',
    marginBottom: 12,
  },
  airdropActions: {
    flexDirection: 'row',
    gap: 8,
  },
  airdropButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#3154A5',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 8,
  },
  airdropButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  ediSection: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  ediSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 8,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
    gap: 12,
  },
  sectionContent: {
    padding: 16,
  },
  onChainSection: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  onChainItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 8,
  },
  onChainLabel: {
    fontSize: 14,
    color: '#6B7280',
  },
  onChainValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  votingSection: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  votingButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 8,
    gap: 12,
  },
  votingButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  queuesSection: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  clustersSection: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  clusterInfo: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  transactionsSection: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  transactionTabs: {
    flexDirection: 'row',
    marginBottom: 12,
    gap: 8,
  },
  transactionTab: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  transactionTabText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
  },
  templatesSection: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  templateCard: {
    padding: 12,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    marginBottom: 8,
  },
  templateName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  templateDescription: {
    fontSize: 12,
    color: '#6B7280',
  },
  createTemplateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderWidth: 1,
    borderColor: '#3154A5',
    borderRadius: 8,
    gap: 8,
  },
  createTemplateText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
  },
  widgetsSection: {
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  emptyText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    paddingVertical: 16,
  },
  aiButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#9333EA',
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 8,
    gap: 8,
    marginTop: 12,
  },
  aiButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    padding: 24,
    alignItems: 'center',
    minWidth: 300,
  },
  closeButton: {
    position: 'absolute',
    top: 16,
    right: 16,
    padding: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: '#111827',
    marginBottom: 16,
  },
  modalSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 16,
    textAlign: 'center',
  },
  aiInput: {
    width: '100%',
    minHeight: 100,
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#111827',
    marginBottom: 16,
  },
  aiSubmitButton: {
    backgroundColor: '#9333EA',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  aiSubmitText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  qrPlaceholder: {
    width: 200,
    height: 200,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    marginVertical: 16,
  },
  qrPlaceholderText: {
    fontSize: 10,
    color: '#6B7280',
    textAlign: 'center',
    marginTop: 8,
  },
});

export default EnhancedWalletDisplay;

