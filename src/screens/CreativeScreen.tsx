/**
 * Creative Screen
 * Build, deploy, and sell on-chain AI models
 * Integrates with Palantir for data pipelines and training
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Alert,
  ActivityIndicator,
  Modal,
  Switch
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import { useOAuthProviderManager } from '../hooks/useOAuthProviderManager';
import PalantirIntegrationService from '../services/PalantirIntegrationService';
import ModelBuilderService, { ModelConfig, ModelType, Blockchain } from '../services/ModelBuilderService';
import ModelMarketplaceService from '../services/ModelMarketplaceService';
import ModelExecutionService from '../services/ModelExecutionService';
import AIModelManagementService from '../services/AIModelManagementService';
import DecentralizedStorageService from '../services/DecentralizedStorageService';
import OnChainModelTrainingService from '../services/OnChainModelTrainingService';
import AIFleetManagementService from '../services/AIFleetManagementService';
import WalletInvestigationService from '../services/WalletInvestigationService';
import CrossChainDataAccessService from '../services/CrossChainDataAccessService';
import OnChainKeyRefreshService from '../services/OnChainKeyRefreshService';
import ArchiveDataService from '../services/ArchiveDataService';
import CustomWidgetService from '../services/CustomWidgetService';
import CoinMarketCustomizationEditor from '../components/market/CoinMarketCustomizationEditor';
import CustomWidgetBuilder from '../components/creative/CustomWidgetBuilder';
import DisplayOverlay from '../components/creative/DisplayOverlay';
import QueueDesigner from '../components/creative/QueueDesigner';
import CreativeOAuthRequirements from '../components/creative/CreativeOAuthRequirements';
import CreativeOAuthHeader from '../components/creative/CreativeOAuthHeader';
import CreativeTodoDropdown from '../components/creative/CreativeTodoDropdown';
import ConstructionCostCalculatorService, { ProjectSpecification, ProjectEstimate } from '../services/ConstructionCostCalculatorService';
import ConstructionCostBreakdown from '../components/construction/ConstructionCostBreakdown';
import MessageList from '../components/chat/MessageList';
import MessageInput from '../components/chat/MessageInput';

type Tab = 'build' | 'marketplace' | 'my_models' | 'palantir' | 'animations' | 'layouts' | 'datasets' | 'widgets' | 'coin_market' | 'builder' | 'queue_designer' | 'construction';

const CreativeScreen: React.FC = () => {
  const { theme } = useTheme();
  const { user, isAuthenticated } = useAuth();
  const { providerSetup } = useOAuthProviderManager();
  const [activeTab, setActiveTab] = useState<Tab>('build');
  const [loading, setLoading] = useState(false);
  const [showLoginPrompt, setShowLoginPrompt] = useState(false);

  // Build tab state
  const [modelName, setModelName] = useState('');
  const [modelDescription, setModelDescription] = useState('');
  const [modelType, setModelType] = useState<ModelType>('crypto_analytics');
  const [blockchain, setBlockchain] = useState<Blockchain>('cardano');
  const [usePalantir, setUsePalantir] = useState(false);

  // Palantir tab state
  const [palantirApiKey, setPalantirApiKey] = useState('');
  const [palantirWorkspace, setPalantirWorkspace] = useState('');
  const [isPalantirConnected, setIsPalantirConnected] = useState(false);

  // Marketplace tab state
  const [listings, setListings] = useState<any[]>([]);
  const [myModels, setMyModels] = useState<any[]>([]);

  // Animations tab state (Lottie files + Adobe suite)
  const [lottieFiles, setLottieFiles] = useState<any[]>([]);
  const [adobeTools, setAdobeTools] = useState<string[]>(['Photoshop', 'Illustrator', 'After Effects', 'Premiere Pro']);

  // Layouts tab state (doesn't save state - similar to Custom screen)
  const [tempLayouts, setTempLayouts] = useState<any[]>([]); // In-memory only, doesn't persist
  const [showLayoutEditor, setShowLayoutEditor] = useState(false);
  const [newLayoutName, setNewLayoutName] = useState('');
  const [newLayoutPurpose, setNewLayoutPurpose] = useState('');
  const [showSaveOverlay, setShowSaveOverlay] = useState(false);

  const modelService = AIModelManagementService.getInstance();
  const storageService = DecentralizedStorageService.getInstance();
  const trainingService = OnChainModelTrainingService;
  const fleetService = AIFleetManagementService;
  const investigationService = WalletInvestigationService;
  const crossChainService = CrossChainDataAccessService;
  const keyRefreshService = OnChainKeyRefreshService;
  const archiveService = ArchiveDataService;
  const widgetService = CustomWidgetService;

  const palantirService = PalantirIntegrationService;
  const modelBuilder = ModelBuilderService;
  const marketplace = ModelMarketplaceService;
  const executionService = ModelExecutionService;

  // Datasets tab state
  const [customDatasets, setCustomDatasets] = useState<any[]>([]);
  const [sequences, setSequences] = useState<any[]>([]);
  const [showSequenceBuilder, setShowSequenceBuilder] = useState(false);
  const [showDatasetCreator, setShowDatasetCreator] = useState(false);

  // Widgets tab state
  const [widgets, setWidgets] = useState<any[]>([]);
  const [websites, setWebsites] = useState<any[]>([]);

  // Construction tab state
  const [projectSpec, setProjectSpec] = useState<ProjectSpecification>({
    type: 'house',
    size: { squareFeet: 2000, floors: 1, bedrooms: 3, bathrooms: 2 }
  });
  const [projectEstimate, setProjectEstimate] = useState<ProjectEstimate | null>(null);
  const [calculating, setCalculating] = useState(false);
  const costCalculator = ConstructionCostCalculatorService.getInstance();
  const [showWidgetCreator, setShowWidgetCreator] = useState(false);
  const [showWebsiteCreator, setShowWebsiteCreator] = useState(false);

  // Coin Market tab state
  const [showCoinMarketEditor, setShowCoinMarketEditor] = useState(false);
  const [showTodoDropdown, setShowTodoDropdown] = useState(false);
  const [showChat, setShowChat] = useState(false);
  const [showPrompt, setShowPrompt] = useState(false);
  const [chatMessages, setChatMessages] = useState<any[]>([]);
  const [autoBuilding, setAutoBuilding] = useState(false);

  useEffect(() => {
    if (user?.userId) {
      checkPalantirConnection();
      loadMyModels();
      loadMarketplace();
      loadDatasets();
      loadWidgets();
    }
  }, [user?.userId]);

  const loadDatasets = () => {
    if (user?.userId) {
      const userSequences = archiveService.getUserSequences(user.userId);
      const userMintedData = archiveService.getUserMintedData(user.userId);
      setSequences(userSequences);
      setCustomDatasets(userMintedData);
    }
  };

  const loadWidgets = () => {
    if (user?.userId) {
      const userWidgets = widgetService.getUserWidgets(user.userId);
      const userWebsites = widgetService.getUserWebsites(user.userId);
      setWidgets(userWidgets);
      setWebsites(userWebsites);
    }
  };

  const checkPalantirConnection = () => {
    if (user?.userId) {
      const config = palantirService.getConfig(user.userId);
      setIsPalantirConnected(!!config);
    }
  };

  const loadMyModels = () => {
    if (user?.userId) {
      const models = modelBuilder.getUserModels(user.userId);
      setMyModels(models);
    }
  };

  const loadMarketplace = () => {
    const activeListings = marketplace.getActiveListings();
    setListings(activeListings);
  };

  const handleConnectPalantir = async () => {
    if (!palantirApiKey || !palantirWorkspace) {
      Alert.alert('Error', 'Please enter API key and workspace ID');
      return;
    }

    setLoading(true);
    try {
      const result = await palantirService.connectPalantir(
        user?.userId || '',
        palantirApiKey,
        palantirWorkspace
      );

      if (result.success) {
        setIsPalantirConnected(true);
        Alert.alert('Success', 'Connected to Palantir Foundry!');
      } else {
        Alert.alert('Error', result.error || 'Failed to connect');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to connect to Palantir');
    } finally {
      setLoading(false);
    }
  };

  const handleBuildModel = async () => {
    if (!modelName || !modelDescription) {
      Alert.alert('Error', 'Please fill in all required fields');
      return;
    }

    setLoading(true);
    try {
      const config: ModelConfig = {
        name: modelName,
        description: modelDescription,
        type: modelType,
        inputSchema: {
          fields: [
            { name: 'input', type: 'number', required: true }
          ]
        },
        outputSchema: {
          fields: [
            { name: 'output', type: 'number', required: false }
          ]
        }
      };

      // Allow users to create custom models for specific datasets
      // Can use Talos, NuNet, or any provider that supports on-chain data gathering
      let trainingProvider: 'palantir' | 'talos' | 'nunet' | undefined;
      let trainingData: string | undefined;
      
      if (usePalantir && isPalantirConnected) {
        trainingProvider = 'palantir';
        // Start training in Palantir
        const training = await palantirService.startModelTraining(
          user?.userId || '',
          {
            modelName,
            modelType,
            dataPipelineId: 'default_pipeline',
            hyperparameters: {}
          }
        );

        if (training.success && training.training) {
          trainingData = training.training.trainingId;
        }
      } else {
        // Use Talos or NuNet for on-chain data gathering and training
        // Users can specify custom datasets
        trainingProvider = 'talos'; // Default to Talos for custom datasets
      }

      const result = await modelBuilder.buildAndDeployModel(
        user?.userId || '',
        config,
        blockchain,
        usePalantir,
        trainingData
      );

      if (result.success && result.model) {
        Alert.alert(
          'Success!',
          `Model deployed on ${blockchain}!\nContract: ${result.model.contractAddress.substring(0, 20)}...`
        );
        setModelName('');
        setModelDescription('');
        loadMyModels();
      } else {
        Alert.alert('Error', result.error || 'Failed to deploy model');
      }
    } catch (error) {
      Alert.alert('Error', 'Failed to build model');
    } finally {
      setLoading(false);
    }
  };

  const handleListModelForSale = async (modelId: string) => {
    Alert.prompt(
      'List Model for Sale',
      'Enter price in ADA:',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'List',
          onPress: async (price) => {
            if (!price) return;

            const result = await marketplace.listModelForSale(
              user?.userId || '',
              modelId,
              { ada: parseFloat(price) },
              'multi_use',
              'Access to on-chain AI model',
              ['Transaction analysis', 'Crypto analytics'],
              100,
              1000 // 1000 uses per key
            );

            if (result.success) {
              Alert.alert('Success', 'Model listed for sale!');
              loadMarketplace();
            } else {
              Alert.alert('Error', result.error || 'Failed to list model');
            }
          }
        }
      ],
      'plain-text'
    );
  };

  const renderBuildTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          🚀 Build On-Chain AI Model
        </Text>
        <Text style={[styles.cardDescription, { color: theme.colors.textSecondary }]}>
          Create AI models that run fully on-chain and can interact with transactions
        </Text>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Model Name</Text>
          <TextInput
            style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
            value={modelName}
            onChangeText={setModelName}
            placeholder="e.g., Crypto Price Predictor"
            placeholderTextColor={theme.colors.textSecondary}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Description</Text>
          <TextInput
            style={[styles.input, styles.textArea, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
            value={modelDescription}
            onChangeText={setModelDescription}
            placeholder="Describe what your model does..."
            placeholderTextColor={theme.colors.textSecondary}
            multiline
            numberOfLines={4}
          />
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Model Type</Text>
          <View style={styles.typeGrid}>
            {(['crypto_analytics', 'transaction_analyzer', 'market_predictor'] as ModelType[]).map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.typeButton,
                  {
                    backgroundColor: modelType === type ? theme.colors.primary : theme.colors.background,
                    borderColor: theme.colors.border
                  }
                ]}
                onPress={() => setModelType(type)}
              >
                <Text style={[
                  styles.typeButtonText,
                  { color: modelType === type ? theme.colors.background : theme.colors.text }
                ]}>
                  {type.replace('_', ' ')}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.inputGroup}>
          <Text style={[styles.label, { color: theme.colors.text }]}>Blockchain</Text>
          <View style={styles.blockchainRow}>
            <TouchableOpacity
              style={[
                styles.blockchainButton,
                {
                  backgroundColor: blockchain === 'cardano' ? theme.colors.primary : theme.colors.background,
                  borderColor: theme.colors.border
                }
              ]}
              onPress={() => setBlockchain('cardano')}
            >
              <Text style={[
                styles.blockchainButtonText,
                { color: blockchain === 'cardano' ? theme.colors.background : theme.colors.text }
              ]}>
                Cardano
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[
                styles.blockchainButton,
                {
                  backgroundColor: blockchain === 'ergo' ? theme.colors.primary : theme.colors.background,
                  borderColor: theme.colors.border
                }
              ]}
              onPress={() => setBlockchain('ergo')}
            >
              <Text style={[
                styles.blockchainButtonText,
                { color: blockchain === 'ergo' ? theme.colors.background : theme.colors.text }
              ]}>
                Ergo (0 fees)
              </Text>
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.inputGroup}>
          <View style={styles.switchRow}>
            <Text style={[styles.label, { color: theme.colors.text }]}>Use Palantir for Training</Text>
            <Switch
              value={usePalantir}
              onValueChange={setUsePalantir}
              disabled={!isPalantirConnected}
              trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
            />
          </View>
          {!isPalantirConnected && (
            <Text style={[styles.hint, { color: theme.colors.textSecondary }]}>
              Connect Palantir in the Palantir tab first
            </Text>
          )}
        </View>

        <TouchableOpacity
          style={[styles.buildButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleBuildModel}
          disabled={loading}
        >
          {loading ? (
            <ActivityIndicator color={theme.colors.background} />
          ) : (
            <>
              <Ionicons name="rocket" size={20} color={theme.colors.background} />
              <Text style={[styles.buildButtonText, { color: theme.colors.background }]}>
                Build & Deploy Model
              </Text>
            </>
          )}
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderPalantirTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          🔗 Palantir Foundry Integration
        </Text>
        <Text style={[styles.cardDescription, { color: theme.colors.textSecondary }]}>
          Connect to Palantir for data pipelines and model training
        </Text>

        {isPalantirConnected ? (
          <View style={styles.connectedStatus}>
            <Ionicons name="checkmark-circle" size={24} color="#10B981" />
            <Text style={[styles.connectedText, { color: theme.colors.text }]}>
              Connected to Palantir Foundry
            </Text>
            <TouchableOpacity
              style={[styles.disconnectButton, { backgroundColor: theme.colors.error }]}
              onPress={() => {
                palantirService.disconnectPalantir(user?.userId || '');
                setIsPalantirConnected(false);
              }}
            >
              <Text style={styles.disconnectButtonText}>Disconnect</Text>
            </TouchableOpacity>
          </View>
        ) : (
          <>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.colors.text }]}>API Key</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
                value={palantirApiKey}
                onChangeText={setPalantirApiKey}
                placeholder="Enter Palantir Foundry API key"
                placeholderTextColor={theme.colors.textSecondary}
                secureTextEntry
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Workspace ID</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
                value={palantirWorkspace}
                onChangeText={setPalantirWorkspace}
                placeholder="Enter workspace ID"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>

            <TouchableOpacity
              style={[styles.connectButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleConnectPalantir}
              disabled={loading}
            >
              {loading ? (
                <ActivityIndicator color={theme.colors.background} />
              ) : (
                <Text style={[styles.connectButtonText, { color: theme.colors.background }]}>
                  Connect to Palantir
                </Text>
              )}
            </TouchableOpacity>
          </>
        )}
      </View>
    </ScrollView>
  );

  const renderMarketplaceTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        Available Models
      </Text>
      {listings.map((listing) => (
        <View key={listing.listingId} style={[styles.listingCard, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.listingName, { color: theme.colors.text }]}>
            {listing.model.config.name}
          </Text>
          <Text style={[styles.listingDescription, { color: theme.colors.textSecondary }]}>
            {listing.model.config.description}
          </Text>
          <View style={styles.listingFooter}>
            <Text style={[styles.listingPrice, { color: theme.colors.primary }]}>
              {listing.price.ada ? `${listing.price.ada} ADA` : `${listing.price.erg} ERG`}
            </Text>
            <TouchableOpacity
              style={[styles.buyButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => Alert.alert('Purchase', 'Purchase flow coming soon')}
            >
              <Text style={styles.buyButtonText}>Buy Key</Text>
            </TouchableOpacity>
          </View>
        </View>
      ))}
    </ScrollView>
  );

  const renderAnimationsTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Lottie Files</Text>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          Off-chain animation files. Upload and manage Lottie animations.
        </Text>
        <TouchableOpacity
          style={[styles.uploadButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => Alert.alert('Upload', 'Lottie file upload coming soon')}
        >
          <Ionicons name="add-circle-outline" size={20} color="#FFF" />
          <Text style={styles.uploadButtonText}>Upload Lottie File</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Adobe Suite</Text>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          Access Adobe creative tools for animations and design.
        </Text>
        <View style={styles.toolsGrid}>
          {adobeTools.map((tool) => (
            <TouchableOpacity
              key={tool}
              style={[styles.toolCard, { backgroundColor: theme.colors.surface }]}
              onPress={() => Alert.alert(tool, `Open ${tool}`)}
            >
              <Ionicons name="brush-outline" size={24} color={theme.colors.primary} />
              <Text style={[styles.toolName, { color: theme.colors.text }]}>{tool}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
    </ScrollView>
  );

  const renderLayoutsTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Temp Layouts</Text>
        <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
          Design temp layouts - play around but doesn't save state (similar to Custom). Log in to save. Use for directed opinions and analysis.
        </Text>
        <TouchableOpacity
          style={[styles.uploadButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => setShowLayoutEditor(true)}
        >
          <Ionicons name="create-outline" size={20} color="#FFF" />
          <Text style={styles.uploadButtonText}>Create New Layout</Text>
        </TouchableOpacity>
      </View>

      {tempLayouts.length > 0 && (
        <View style={styles.section}>
          {tempLayouts.map((layout) => (
            <TouchableOpacity
              key={layout.id}
              style={[styles.layoutCard, { backgroundColor: theme.colors.surface }]}
              onPress={() => Alert.alert('Layout', `Use layout: ${layout.name}`)}
            >
              <Text style={[styles.layoutName, { color: theme.colors.text }]}>{layout.name}</Text>
              <Text style={[styles.layoutPurpose, { color: theme.colors.textSecondary }]}>
                {layout.purpose}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {/* Layout Editor Modal */}
      <Modal visible={showLayoutEditor} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Create Temp Layout</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              placeholder="Layout Name"
              value={newLayoutName}
              onChangeText={setNewLayoutName}
            />
            <TextInput
              style={[styles.input, styles.textArea, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              placeholder="Purpose (e.g., directed opinions, wallet analysis)"
              value={newLayoutPurpose}
              onChangeText={setNewLayoutPurpose}
              multiline
            />
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
              onPress={async () => {
                if (!newLayoutName || !newLayoutPurpose) {
                  Alert.alert('Error', 'Please fill all fields');
                  return;
                }
                
                // If not logged in, just add to temp state (doesn't save)
                if (!user?.userId) {
                  const tempId = `temp_${Date.now()}`;
                  setTempLayouts([...tempLayouts, { id: tempId, name: newLayoutName, purpose: newLayoutPurpose }]);
                  setShowLayoutEditor(false);
                  setNewLayoutName('');
                  setNewLayoutPurpose('');
                  Alert.alert('Layout Created', 'Layout created in memory. Log in to save permanently.');
                  return;
                }

                // If logged in, save to service
                const result = await modelService.createTempLayout(user.userId, {
                  name: newLayoutName,
                  description: `Layout for ${newLayoutPurpose}`,
                  purpose: newLayoutPurpose,
                  model: 'claude',
                  config: {},
                });
                if (result.success) {
                  setTempLayouts([...tempLayouts, { id: result.layoutId, name: newLayoutName, purpose: newLayoutPurpose }]);
                  setShowLayoutEditor(false);
                  setNewLayoutName('');
                  setNewLayoutPurpose('');
                }
              }}
            >
              <Text style={styles.modalButtonText}>
                {user?.userId ? 'Save Layout' : 'Create (Temp)'}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.colors.error }]}
              onPress={() => {
                setShowLayoutEditor(false);
                setNewLayoutName('');
                setNewLayoutPurpose('');
              }}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );

  const renderMyModelsTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
        My Models
      </Text>
      {myModels.map((model) => (
        <View key={model.modelId} style={[styles.modelCard, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.modelName, { color: theme.colors.text }]}>
            {model.config.name}
          </Text>
          <Text style={[styles.modelDescription, { color: theme.colors.textSecondary }]}>
            {model.config.description}
          </Text>
          <View style={styles.modelMeta}>
            <Text style={[styles.modelChain, { color: theme.colors.textSecondary }]}>
              {model.blockchain.toUpperCase()}
            </Text>
            <Text style={[styles.modelUsage, { color: theme.colors.textSecondary }]}>
              {model.usageCount} uses
            </Text>
          </View>
          <TouchableOpacity
            style={[styles.listButton, { backgroundColor: theme.colors.primary }]}
            onPress={() => handleListModelForSale(model.modelId)}
          >
            <Text style={styles.listButtonText}>List for Sale</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );

  const renderCoinMarketTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
        <Text style={[styles.cardTitle, { color: theme.colors.text }]}>
          🪙 Customize Coin Market
        </Text>
        <Text style={[styles.cardDescription, { color: theme.colors.textSecondary }]}>
          Fully customize the Wallet display and Coin Market. Select specific coins, choose API information to display on graphs, and use 3D models, custom pie charts, and per-asset heatmaps.
        </Text>

        <View style={styles.featureList}>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
            <Text style={[styles.featureText, { color: theme.colors.text }]}>
              Customize specific coins on the Coin Market
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
            <Text style={[styles.featureText, { color: theme.colors.text }]}>
              Select API information displayed on graphs
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
            <Text style={[styles.featureText, { color: theme.colors.text }]}>
              3D models, Custom Pie charts, Per asset Heatmaps
            </Text>
          </View>
          <View style={styles.featureItem}>
            <Ionicons name="checkmark-circle" size={20} color={theme.colors.primary} />
            <Text style={[styles.featureText, { color: theme.colors.text }]}>
              State saves automatically
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={[styles.buildButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => setShowCoinMarketEditor(true)}
        >
          <Ionicons name="settings-outline" size={20} color={theme.colors.background} />
          <Text style={[styles.buildButtonText, { color: theme.colors.background }]}>
            Open Coin Market Customization
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );

  const renderDatasetsTab = () => (
    <ScrollView style={styles.tabContent}>
      <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Datasets</Text>
      <Text style={[styles.cardDescription, { color: theme.colors.textSecondary }]}>
        Manage your custom datasets and sequences.
      </Text>
    </ScrollView>
  );

  const renderConstructionTab = () => {
    const handleCalculate = async () => {
      setCalculating(true);
      try {
        const estimate = await costCalculator.calculateProjectCost(projectSpec);
        setProjectEstimate(estimate);
      } catch (error) {
        console.error('Error calculating project cost:', error);
        Alert.alert('Error', 'Failed to calculate project cost');
      } finally {
        setCalculating(false);
      }
    };

    return (
      <ScrollView style={styles.tabContent}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Construction Cost Calculator</Text>
        <Text style={[styles.cardDescription, { color: theme.colors.textSecondary }]}>
          Get AI-powered cost estimates for your construction project with bulk pricing, labor costs, and delivery information.
        </Text>

        {/* Project Type */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Project Type</Text>
          <View style={styles.buttonRow}>
            {(['house', 'addition', 'renovation', 'commercial', 'custom'] as const).map((type) => (
              <TouchableOpacity
                key={type}
                style={[
                  styles.typeButton,
                  { backgroundColor: projectSpec.type === type ? theme.colors.primary : theme.colors.background },
                  projectSpec.type === type && { borderColor: theme.colors.primary, borderWidth: 2 }
                ]}
                onPress={() => setProjectSpec({ ...projectSpec, type })}
              >
                <Text style={[
                  styles.typeButtonText,
                  { color: projectSpec.type === type ? '#FFFFFF' : theme.colors.text }
                ]}>
                  {type.charAt(0).toUpperCase() + type.slice(1)}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        {/* Project Size */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Project Size</Text>
          <View style={styles.inputRow}>
            <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>Square Feet:</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={projectSpec.size.squareFeet?.toString() || ''}
              onChangeText={(text) => setProjectSpec({
                ...projectSpec,
                size: { ...projectSpec.size, squareFeet: parseInt(text) || 0 }
              })}
              keyboardType="numeric"
              placeholder="2000"
            />
          </View>
          <View style={styles.inputRow}>
            <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>Floors:</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={projectSpec.size.floors?.toString() || ''}
              onChangeText={(text) => setProjectSpec({
                ...projectSpec,
                size: { ...projectSpec.size, floors: parseInt(text) || 1 }
              })}
              keyboardType="numeric"
              placeholder="1"
            />
          </View>
          <View style={styles.inputRow}>
            <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>Bedrooms:</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={projectSpec.size.bedrooms?.toString() || ''}
              onChangeText={(text) => setProjectSpec({
                ...projectSpec,
                size: { ...projectSpec.size, bedrooms: parseInt(text) || 0 }
              })}
              keyboardType="numeric"
              placeholder="3"
            />
          </View>
          <View style={styles.inputRow}>
            <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>Bathrooms:</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={projectSpec.size.bathrooms?.toString() || ''}
              onChangeText={(text) => setProjectSpec({
                ...projectSpec,
                size: { ...projectSpec.size, bathrooms: parseInt(text) || 0 }
              })}
              keyboardType="numeric"
              placeholder="2"
            />
          </View>
        </View>

        {/* Location */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Location</Text>
          <View style={styles.inputRow}>
            <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>City:</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={projectSpec.location?.city || ''}
              onChangeText={(text) => setProjectSpec({
                ...projectSpec,
                location: { ...projectSpec.location, city: text }
              })}
              placeholder="Austin"
            />
          </View>
          <View style={styles.inputRow}>
            <Text style={[styles.inputLabel, { color: theme.colors.textSecondary }]}>State:</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={projectSpec.location?.state || ''}
              onChangeText={(text) => setProjectSpec({
                ...projectSpec,
                location: { ...projectSpec.location, state: text }
              })}
              placeholder="TX"
            />
          </View>
        </View>

        {/* Preferences */}
        <View style={[styles.card, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.cardTitle, { color: theme.colors.text }]}>Preferences</Text>
          <View style={styles.switchRow}>
            <Text style={[styles.switchLabel, { color: theme.colors.text }]}>Use Bulk Pricing</Text>
            <Switch
              value={projectSpec.preferences?.useBulkPricing || false}
              onValueChange={(value) => setProjectSpec({
                ...projectSpec,
                preferences: { ...projectSpec.preferences, useBulkPricing: value }
              })}
            />
          </View>
        </View>

        {/* Calculate Button */}
        <TouchableOpacity
          style={[styles.calculateButton, { backgroundColor: theme.colors.primary }]}
          onPress={handleCalculate}
          disabled={calculating}
        >
          {calculating ? (
            <ActivityIndicator color="#FFFFFF" />
          ) : (
            <>
              <Ionicons name="calculator" size={20} color="#FFFFFF" />
              <Text style={styles.calculateButtonText}>Calculate Project Cost</Text>
            </>
          )}
        </TouchableOpacity>

        {/* Results */}
        {projectEstimate && (
          <View style={{ marginTop: 16 }}>
            <ConstructionCostBreakdown estimate={projectEstimate} />
          </View>
        )}
      </ScrollView>
    );
  };

  const renderWidgetsTab = () => (
    <ScrollView style={styles.tabContent}>
      <View style={styles.widgetsHeader}>
        <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>Widgets & Display</Text>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
          onPress={() => setShowDisplayOverlay(true)}
        >
          <Ionicons name="color-palette" size={20} color="#FFFFFF" />
          <Text style={styles.addButtonText}>Display Overlay</Text>
        </TouchableOpacity>
      </View>
      <Text style={[styles.cardDescription, { color: theme.colors.textSecondary }]}>
        Create and manage custom widgets and websites. Use Display Overlay to customize colors.
      </Text>
    </ScrollView>
  );

  // Auto-start building when OAuth is connected
  useEffect(() => {
    if (isAuthenticated && user?.userId && providerSetup?.oauthConnections && providerSetup.oauthConnections.length > 0 && !autoBuilding) {
      triggerAutoBuild();
    }
  }, [isAuthenticated, user?.userId, providerSetup?.oauthConnections, autoBuilding]);

  const triggerAutoBuild = async () => {
    if (autoBuilding) return;
    setAutoBuilding(true);
    
    try {
      // Models choose which free providers to use
      const availableProviders = providerSetup?.oauthConnections || [];
      const freeProviders = availableProviders.filter(p => 
        ['google', 'github', 'discord', 'microsoft'].includes(p)
      );
      
      if (freeProviders.length > 0) {
        // Start building/generating with available free providers
        const buildMessage = {
          id: `msg_${Date.now()}`,
          text: `🚀 Starting Creative board generation with ${freeProviders.length} OAuth provider(s): ${freeProviders.join(', ')}`,
          sender: { id: 'system', username: 'System' },
          timestamp: new Date(),
          type: 'system',
        };
        setChatMessages([buildMessage]);
        setShowChat(true);
        
        // TODO: Trigger actual build/generation process
        // This would call services to start creating the creative board
        console.log('Auto-building with providers:', freeProviders);
      }
    } catch (error) {
      console.error('Error triggering auto-build:', error);
    }
  };

  // Show empty state with popup when not logged in
  if (!isAuthenticated || !user) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
          <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
            Creative - On-Chain AI
          </Text>
          <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
            Build, deploy, and sell AI models
          </Text>
        </View>

        <View style={styles.emptyStateContainer}>
          <View style={styles.emptyStateContent}>
            <Ionicons name="construct-outline" size={64} color={theme.colors.textSecondary} />
            <Text style={[styles.emptyStateTitle, { color: theme.colors.text }]}>
              Connect OAuth to Get Started
            </Text>
            <Text style={[styles.emptyStateDescription, { color: theme.colors.textSecondary }]}>
              Creative boards require OAuth connections to unlock features. Connect providers below to access AI model building, data pipelines, marketplace, and more.
            </Text>
          </View>

          <Modal
            visible={true}
            animationType="slide"
            presentationStyle="pageSheet"
            transparent={false}
          >
            <View style={[styles.modalContainer, { backgroundColor: theme.colors.background }]}>
              <View style={[styles.modalHeader, { backgroundColor: theme.colors.surface }]}>
                <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
                  OAuth Connections Required
                </Text>
              </View>
              <CreativeOAuthRequirements />
            </View>
          </Modal>
        </View>
      </View>
    );
  }

  return (
    <>
    <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
      <View style={[styles.header, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.headerContent}>
          <View style={styles.headerText}>
            <Text style={[styles.headerTitle, { color: theme.colors.text }]}>
              Creative - On-Chain AI
            </Text>
            <Text style={[styles.headerSubtitle, { color: theme.colors.textSecondary }]}>
              Build, deploy, and sell AI models
            </Text>
          </View>
          {!showChat && !showPrompt && (
            <TouchableOpacity
              style={[styles.todoButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => setShowTodoDropdown(true)}
            >
              <Ionicons name="checkmark-done-circle" size={20} color="#FFFFFF" />
              <Text style={styles.todoButtonText}>Todos</Text>
            </TouchableOpacity>
          )}
        </View>
      </View>

      <CreativeOAuthHeader />

      <View style={styles.splitLayout}>
        {/* Main Content */}
        <View style={styles.mainContent}>

      <View style={[styles.tabs, { backgroundColor: theme.colors.surface }]}>
        {(['build', 'palantir', 'marketplace', 'my_models', 'animations', 'layouts', 'datasets', 'widgets', 'coin_market', 'builder', 'queue_designer', 'construction'] as Tab[]).map((tab) => (
          <TouchableOpacity
            key={tab}
            style={[
              styles.tab,
              activeTab === tab && { borderBottomColor: theme.colors.primary, borderBottomWidth: 2 }
            ]}
            onPress={() => setActiveTab(tab)}
          >
            <Text style={[
              styles.tabText,
              { color: activeTab === tab ? theme.colors.primary : theme.colors.textSecondary }
            ]}>
              {tab.replace('_', ' ')}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {activeTab === 'build' && renderBuildTab()}
      {activeTab === 'palantir' && renderPalantirTab()}
      {activeTab === 'marketplace' && renderMarketplaceTab()}
      {activeTab === 'my_models' && renderMyModelsTab()}
      {activeTab === 'animations' && renderAnimationsTab()}
      {activeTab === 'layouts' && renderLayoutsTab()}
      {activeTab === 'datasets' && renderDatasetsTab()}
      {activeTab === 'widgets' && renderWidgetsTab()}
      {activeTab === 'builder' && <CustomWidgetBuilder />}
      {activeTab === 'coin_market' && renderCoinMarketTab()}
      {activeTab === 'construction' && renderConstructionTab()}
      {activeTab === 'queue_designer' && (
        <View style={{ flex: 1 }}>
          <TouchableOpacity
            style={[styles.buildButton, { backgroundColor: theme.colors.primary, margin: 16 }]}
            onPress={() => setShowQueueDesigner(true)}
          >
            <Ionicons name="create-outline" size={20} color={theme.colors.background} />
            <Text style={[styles.buildButtonText, { color: theme.colors.background }]}>
              Open Queue Designer
            </Text>
          </TouchableOpacity>
        </View>
      )}
        </View>

        {/* Chat on the Right */}
        {showChat && (
          <View style={[styles.chatPanel, { backgroundColor: theme.colors.surface }]}>
            <View style={[styles.chatHeader, { borderBottomColor: theme.colors.border }]}>
              <Text style={[styles.chatTitle, { color: theme.colors.text }]}>Creative Assistant</Text>
              <TouchableOpacity onPress={() => setShowChat(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <MessageList
              messages={chatMessages}
              currentUser={user}
              onReact={() => {}}
              onReply={() => {}}
              onAvatarPress={() => {}}
              onRetry={() => {}}
              onLoadMore={() => {}}
              isLoadingMore={false}
              hasMore={false}
              typingUsers={[]}
              onEndReached={() => {}}
              onEndReachedThreshold={0.1}
            />
            <MessageInput
              onSendMessage={(text) => {
                const newMessage = {
                  id: `msg_${Date.now()}`,
                  text,
                  sender: { id: user.userId, username: user.username || 'You' },
                  timestamp: new Date(),
                  type: 'text',
                };
                setChatMessages([...chatMessages, newMessage]);
              }}
              onShowAttachmentOptions={() => {}}
              onShowEmojiPicker={() => {}}
              userId={user.userId}
            />
          </View>
        )}
      </View>
    </View>

    <CoinMarketCustomizationEditor
      visible={showCoinMarketEditor}
      onClose={() => setShowCoinMarketEditor(false)}
    />

    <DisplayOverlay
      visible={showDisplayOverlay}
      onClose={() => setShowDisplayOverlay(false)}
      pageId="creative_display"
    />

    <QueueDesigner
      visible={showQueueDesigner}
      onClose={() => setShowQueueDesigner(false)}
    />

    <CreativeTodoDropdown
      visible={showTodoDropdown}
      onClose={() => setShowTodoDropdown(false)}
      chatVisible={showChat}
      promptVisible={showPrompt}
    />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    padding: 20,
    paddingTop: 60,
  },
  headerTitle: {
    fontSize: 28,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  headerSubtitle: {
    fontSize: 14,
  },
  tabs: {
    flexDirection: 'row',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  tab: {
    flex: 1,
    padding: 16,
    alignItems: 'center',
  },
  tabText: {
    fontSize: 14,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  tabContent: {
    flex: 1,
    padding: 16,
  },
  card: {
    padding: 20,
    borderRadius: 12,
    marginBottom: 16,
  },
  cardTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  cardDescription: {
    fontSize: 14,
    marginBottom: 20,
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  buttonRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  typeButtonText: {
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  blockchainRow: {
    flexDirection: 'row',
    gap: 12,
  },
  blockchainButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  blockchainButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  switchLabel: {
    fontSize: 14,
    fontWeight: '500',
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 12,
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '500',
    minWidth: 100,
  },
  calculateButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
    marginBottom: 16,
  },
  calculateButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#FFFFFF',
  },
  hint: {
    fontSize: 12,
    marginTop: 4,
  },
  buildButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  buildButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  connectedStatus: {
    alignItems: 'center',
    padding: 20,
  },
  connectedText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 16,
  },
  disconnectButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  disconnectButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  connectButton: {
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    marginTop: 8,
  },
  connectButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  listingCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  listingName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  listingDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  listingFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  listingPrice: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  buyButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
  },
  buyButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  modelCard: {
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
  },
  modelName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  modelDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  modelMeta: {
    flexDirection: 'row',
    gap: 16,
    marginBottom: 12,
  },
  modelChain: {
    fontSize: 12,
    fontWeight: '600',
  },
  modelUsage: {
    fontSize: 12,
  },
  listButton: {
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 8,
    alignSelf: 'flex-start',
  },
  listButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  section: {
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 12,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  uploadButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  toolsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  toolCard: {
    width: '48%',
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    gap: 8,
  },
  toolName: {
    fontSize: 14,
    fontWeight: '500',
  },
  layoutCard: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  layoutName: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  layoutPurpose: {
    fontSize: 14,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    padding: 20,
    borderRadius: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#E5E7EB',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  modalButton: {
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  modalButtonText: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  widgetsHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  widgetsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
    marginTop: 16,
  },
  widgetCard: {
    width: '48%',
    padding: 16,
    borderRadius: 12,
    minHeight: 100,
  },
  widgetName: {
    fontSize: 14,
    fontWeight: '600',
  },
  featureList: {
    marginVertical: 16,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  featureText: {
    fontSize: 14,
    flex: 1,
  },
  emptyState: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 32,
    gap: 16,
  },
  emptyText: {
    fontSize: 20,
    fontWeight: '700',
  },
  emptySubtext: {
    fontSize: 14,
    textAlign: 'center',
    maxWidth: 300,
  },
  emptyStateContainer: {
    flex: 1,
  },
  emptyStateContent: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 32,
    paddingTop: 48,
  },
  emptyStateTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
    textAlign: 'center',
  },
  emptyStateDescription: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
    maxWidth: 400,
    marginBottom: 24,
  },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerText: {
    flex: 1,
  },
  todoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    gap: 6,
  },
  todoButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  splitLayout: {
    flex: 1,
    flexDirection: 'row',
  },
  mainContent: {
    flex: showChat ? 0.6 : 1,
  },
  chatPanel: {
    flex: 0.4,
    borderLeftWidth: 1,
    borderLeftColor: '#E5E7EB',
  },
  chatHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderBottomWidth: 1,
  },
  chatTitle: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  modalContainer: {
    flex: 1,
  },
  modalHeader: {
    padding: 20,
    paddingTop: 60,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
  },
});

export default CreativeScreen;

