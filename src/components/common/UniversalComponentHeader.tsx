/**
 * UniversalComponentHeader - Universal header component with action buttons
 * 
 * Features:
 * - ™ BARTER symbol
 * - ? (with circle) AI reference (can swap models if NuNet balance available)
 * - © Copy button
 * - ® Real Minting
 * - °✩ Prediction Market
 * - 𝓲 /ℹ Information on minted back ups
 * - $ (with circle) Donate button
 * - ℠ Send message (QR, Airdrop, Link)
 * - <Share icon> Universal share button
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  Alert,
  Share,
  TouchableWithoutFeedback,
  ScrollView,
  Animated,
} from 'react-native';
import * as Clipboard from 'expo-clipboard';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import { Ionicons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import UniversalActionButtonService from '../../services/UniversalActionButtonService';
import QuickActionsPreferencesService from '../../services/QuickActionsPreferencesService';
import AIChatService from '../../services/AIChatService';
import CredentialMintingService from '../../services/CredentialMintingService';
import AIPromptService, { AIPrompt, ResponseMode } from '../../services/AIPromptService';
import AIModelManagementService from '../../services/AIModelManagementService';
import NunetService from '../../services/NunetService';
import RaidButton from '../raiding/RaidButton';

export interface UniversalHeaderProps {
  title?: string;
  subtitle?: string;
  itemId?: string; // ID of the item (NFT, prediction, auction, etc.)
  itemType?: 'nft' | 'prediction' | 'auction' | 'token' | 'wallet' | 'custom';
  metadata?: {
    address?: string;
    txHash?: string;
    policyId?: string;
    assetId?: string;
    mintedBackups?: any[];
    [key: string]: any;
  };
  onAIRef?: () => void;
  onCopy?: (text: string) => void;
  onMint?: () => void;
  onPrediction?: () => void;
  onInfo?: () => void;
  onDonate?: () => void;
  onSendMessage?: () => void;
  onShare?: (content: string) => void;
  showActions?: boolean[];
}

const UniversalComponentHeader: React.FC<UniversalHeaderProps> = ({
  title,
  subtitle,
  itemId,
  itemType = 'custom',
  metadata = {},
  onAIRef,
  onCopy,
  onMint,
  onPrediction,
  onInfo,
  onDonate,
  onSendMessage,
  onShare,
  showActions, // If not provided, load from user preferences
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const actionService = UniversalActionButtonService.getInstance();
  const universalActions = actionService.getUniversalActions();
  const [showAIChat, setShowAIChat] = useState(false);
  const [aiPrompt, setAIPrompt] = useState('');
  const [aiResponse, setAIResponse] = useState('');
  const [selectedPrompt, setSelectedPrompt] = useState<AIPrompt | null>(null);
  const [showPromptSelector, setShowPromptSelector] = useState(false);
  const [showResponseModeSelector, setShowResponseModeSelector] = useState(false);
  const [longPressTimer, setLongPressTimer] = useState<NodeJS.Timeout | null>(null);
  const promptService = AIPromptService.getInstance();
  const [showMintModal, setShowMintModal] = useState(false);
  const [showHistoricMinting, setShowHistoricMinting] = useState(false);
  const [showPredictionModal, setShowPredictionModal] = useState(false);
  const [showDonateModal, setShowDonateModal] = useState(false);
  const [showMessageModal, setShowMessageModal] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [showDropdown, setShowDropdown] = useState(false);
  const [donateAmount, setDonateAmount] = useState('');
  const [messageText, setMessageText] = useState('');
  const [actionVisibility, setActionVisibility] = useState<boolean[]>(
    showActions || [true, true, true, true, true, true, true, true]
  );
  const dropdownRef = useRef<View>(null);
  const [showModelSelector, setShowModelSelector] = useState(false);
  const [availableModels, setAvailableModels] = useState<any[]>([]);
  const [selectedModel, setSelectedModel] = useState<string>('claude');
  const [nunetBalance, setNunetBalance] = useState(0);
  const modelService = AIModelManagementService.getInstance();
  const nunetService = NunetService.getInstance();
  const arrowRotation = useRef(new Animated.Value(0)).current;

  // Load user preferences if showActions not provided
  useEffect(() => {
    if (!showActions && user?.userId) {
      loadActionPreferences();
    }
  }, [user?.userId, showActions]);

  // Load available AI models and NuNet balance
  useEffect(() => {
    if (user?.userId) {
      loadAIModels();
      loadNunetBalance();
    }
  }, [user?.userId]);

  const loadAIModels = async () => {
    if (!user?.userId) return;
    try {
      const models = await modelService.getAvailableModels(user.userId);
      setAvailableModels(models);
    } catch (error) {
      console.error('Error loading AI models:', error);
    }
  };

  const loadNunetBalance = async () => {
    if (!user?.userId) return;
    try {
      const balance = await nunetService.getBalance(user.userId);
      setNunetBalance(balance);
    } catch (error) {
      console.error('Error loading NuNet balance:', error);
    }
  };

  const loadActionPreferences = async () => {
    if (!user?.userId) return;
    try {
      const visibility = await QuickActionsPreferencesService.getActionVisibilityArray(user.userId);
      setActionVisibility(visibility);
    } catch (error) {
      console.error('Error loading action preferences:', error);
    }
  };

  // Use provided showActions or loaded preferences
  const effectiveShowActions = showActions || actionVisibility;

  const handleCopy = async (text: string) => {
    try {
      await Clipboard.setStringAsync(text);
      Alert.alert('Copied', 'Copied to clipboard');
      onCopy?.(text);
    } catch (error) {
      console.error('Error copying:', error);
    }
  };

  const handleShare = async () => {
    try {
      const shareContent = getShareContent();
      const result = await Share.share({
        message: shareContent,
        title: title || 'Share',
      });
      onShare?.(shareContent);
    } catch (error) {
      console.error('Error sharing:', error);
    }
  };

  const getShareContent = (): string => {
    const baseUrl = 'https://your-platform.com';
    let url = baseUrl;
    
    switch (itemType) {
      case 'nft':
        url = `${baseUrl}/nft/${metadata.assetId || itemId}`;
        break;
      case 'prediction':
        url = `${baseUrl}/prediction/${itemId}`;
        break;
      case 'auction':
        url = `${baseUrl}/auction/${itemId}`;
        break;
      case 'token':
        url = `${baseUrl}/token/${metadata.policyId || itemId}`;
        break;
      case 'wallet':
        url = `${baseUrl}/wallet/${metadata.address || itemId}`;
        break;
    }

    return `${title || 'Check this out'}\n${url}`;
  };

  const handleAIRef = () => {
    if (onAIRef) {
      onAIRef();
    } else {
      // If user has NuNet balance, show model selector first
      if (nunetBalance > 0 && availableModels.length > 2) {
        setShowModelSelector(true);
      } else {
        // Turn component into AI chat (no terminal)
        const defaultPrompt = promptService.getDefaultPrompt();
        setSelectedPrompt(defaultPrompt);
        setAIPrompt(defaultPrompt.prompt);
        setShowAIChat(true);
      }
    }
  };

  const handleModelSelect = async (modelId: string) => {
    setSelectedModel(modelId);
    setShowModelSelector(false);
    // Turn component into AI chat with selected model
    const defaultPrompt = promptService.getDefaultPrompt();
    setSelectedPrompt(defaultPrompt);
    setAIPrompt(defaultPrompt.prompt);
    setShowAIChat(true);
    // The AI chat will use the selected model
  };

  const handleAILongPress = () => {
    // Press and hold: show response mode selector
    setShowResponseModeSelector(true);
  };

  const handleAIPressIn = () => {
    const timer = setTimeout(() => {
      handleAILongPress();
    }, 500); // 500ms long press
    setLongPressTimer(timer);
  };

  const handleAIPressOut = () => {
    if (longPressTimer) {
      clearTimeout(longPressTimer);
      setLongPressTimer(null);
    }
  };

  const handleAIChatSend = async (message: string, responseMode?: ResponseMode) => {
    if (!user?.userId) return;
    
    try {
      const aiService = AIChatService.getInstance();
      // Get or create session for this component
      let session = await aiService.getSessionByChatId(user.userId, `component_${itemId}`);
      
      if (!session) {
        const createResult = await aiService.createSession(user.userId, {
          name: `${title || 'Component'} AI Chat`,
          context: JSON.stringify({ itemId, itemType, metadata }),
        });
        if (createResult.success && createResult.session) {
          session = createResult.session;
        } else {
          throw new Error('Failed to create AI session');
        }
      }

      // Apply response mode if selected
      let finalMessage = message;
      if (responseMode) {
        if (responseMode.source === 'creative' && responseMode.projectId) {
          // Resume from creative project
          finalMessage = `Resume from project ${responseMode.projectId}: ${message}`;
        } else if (responseMode.source === 'drive') {
          // Use drive response template
          finalMessage = `[Drive Response Mode] ${message}`;
        }
      }
      
      const result = await aiService.sendMessage(user.userId, session.id, finalMessage);
      
      if (result.success && result.response) {
        setAIResponse(result.response);
        if (!selectedPrompt) {
          setAIPrompt(''); // Clear prompt after sending if no prompt selected
        }
      }
    } catch (error) {
      console.error('Error sending AI message:', error);
      Alert.alert('Error', 'Failed to send message to AI');
    }
  };

  const handlePromptSelect = (prompt: AIPrompt) => {
    setSelectedPrompt(prompt);
    setAIPrompt(prompt.prompt);
    setShowPromptSelector(false);
  };

  const handleResponseModeSelect = (mode: ResponseMode) => {
    setShowResponseModeSelector(false);
    if (aiPrompt) {
      handleAIChatSend(aiPrompt, mode);
    }
  };

  const handleCopyFromAI = () => {
    // Copy from AI prompt or response
    const textToCopy = aiPrompt || aiResponse || metadata.address || metadata.txHash || itemId || '';
    if (textToCopy) {
      handleCopy(textToCopy);
    }
  };

  const handleMint = async () => {
    if (onMint) {
      onMint();
    } else {
      // Make present data on-chain
      if (!user?.userId) {
        Alert.alert('Authentication Required', 'Please log in to mint on-chain');
        return;
      }

      try {
        const mintService = CredentialMintingService.getInstance();
        const result = await mintService.mintCredential({
          policyId: metadata.policyId || `policy_${itemId}`,
          recipientWallet: metadata.address || user.walletAddress || '',
          credentialData: {
            name: title || 'Minted Data',
            description: subtitle || 'On-chain minted data',
            metadata: metadata,
            timestamp: new Date().toISOString(),
          },
        });

        if (result.success) {
          Alert.alert('Success', `Data minted on-chain!\nTX: ${result.transactionHash}`);
          setShowMintModal(false);
        } else {
          Alert.alert('Error', result.error || 'Failed to mint on-chain');
        }
      } catch (error) {
        console.error('Error minting:', error);
        Alert.alert('Error', 'Failed to mint data on-chain');
      }
    }
  };

  const handleDonate = () => {
    if (onDonate) {
      onDonate();
    } else {
      setShowDonateModal(true);
    }
  };

  const handleSendMessage = () => {
    if (onSendMessage) {
      onSendMessage();
    } else {
      // In-platform sharing
      setShowMessageModal(true);
    }
  };

  const handleUniversalShare = () => {
    // Universal share button - Airdrop, QR, Link
    setShowShareModal(true);
  };

  const handlePrediction = () => {
    if (onPrediction) {
      onPrediction();
    } else {
      // Predictions based on future trading of that data set
      setShowPredictionModal(true);
    }
  };

  const handleInfo = () => {
    if (onInfo) {
      onInfo();
    } else {
      // Show historic data of minting for record of sources
      setShowHistoricMinting(true);
    }
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      {/* Header: <Component name> <Share> > */}
      <View style={styles.headerRow}>
        <View style={styles.titleContainer}>
          {title && (
            <Text style={[styles.title, { color: theme.colors.text }]}>{title}</Text>
          )}
          {subtitle && (
            <Text style={[styles.subtitle, { color: theme.colors.textSecondary }]}>
              {subtitle}
            </Text>
          )}
        </View>

        <View style={styles.headerActions}>
          {/* Share Icon - Universal share button (Link, QR, Airdrop) */}
          {effectiveShowActions[7] && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.background }]}
              onPress={() => setShowShareModal(true)}
            >
              <Ionicons name="share-outline" size={20} color={theme.colors.text} />
            </TouchableOpacity>
          )}

          {/* Expandable Arrow - > (rotates 90 degrees when expanded) */}
          {(effectiveShowActions[0] || effectiveShowActions[1] || effectiveShowActions[3] || 
            effectiveShowActions[2] || effectiveShowActions[4] || effectiveShowActions[5] || 
            effectiveShowActions[6]) && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.background }]}
              onPress={() => {
                const toValue = showDropdown ? 0 : 1;
                Animated.timing(arrowRotation, {
                  toValue,
                  duration: 300,
                  useNativeDriver: true,
                }).start();
                setShowDropdown(!showDropdown);
              }}
            >
              <Animated.View
                style={{
                  transform: [{
                    rotate: arrowRotation.interpolate({
                      inputRange: [0, 1],
                      outputRange: ['0deg', '90deg'],
                    }),
                  }],
                }}
              >
                <Ionicons 
                  name="chevron-forward" 
                  size={20} 
                  color={theme.colors.text}
                />
              </Animated.View>
            </TouchableOpacity>
          )}
        </View>
      </View>

      {/* Expanded Actions Container */}
      {showDropdown && (
        <View style={styles.expandedActionsContainer}>
          {/* ? (with circle) AI Reference - Turns component to AI chat (press and hold for response mode) */}
          {effectiveShowActions[0] && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.background }]}
              onPress={handleAIRef}
              onPressIn={handleAIPressIn}
              onPressOut={handleAIPressOut}
            >
              <View style={[styles.circleIcon, { backgroundColor: theme.colors.primary }]}>
                <Text style={styles.circleText}>?</Text>
              </View>
            </TouchableOpacity>
          )}

          {/* © Copy Button - Gets info from box or AI prompt */}
          {effectiveShowActions[1] && (
            <TouchableOpacity
              style={[styles.actionButton, { backgroundColor: theme.colors.background }]}
              onPress={handleCopyFromAI}
            >
              <Text style={[styles.iconText, { color: theme.colors.text }]}>©</Text>
            </TouchableOpacity>
          )}

          {/* Dropdown Menu */}
          <View style={styles.dropdownContainer} ref={dropdownRef}>
            {showDropdown && (
              <View style={styles.dropdownWrapper}>
                <TouchableWithoutFeedback onPress={() => setShowDropdown(false)}>
                  <View style={styles.dropdownBackdrop} />
                </TouchableWithoutFeedback>
                <View style={[styles.dropdownMenu, { backgroundColor: theme.colors.surface, borderColor: theme.colors.border }]}>
                {/* ™ BARTER symbol */}
                {effectiveShowActions[3] && (
                  <TouchableOpacity
                    style={[styles.dropdownItem, { borderBottomColor: theme.colors.border }]}
                    onPress={() => {
                      // Handle bartering
                      setShowDropdown(false);
                    }}
                  >
                    <Text style={[styles.dropdownItemText, { color: theme.colors.text }]}>™ BARTER</Text>
                  </TouchableOpacity>
                )}

                {/* °✩ Prediction Market */}
                {effectiveShowActions[3] && (
                  <TouchableOpacity
                    style={[styles.dropdownItem, { borderBottomColor: theme.colors.border }]}
                    onPress={() => {
                      handlePrediction();
                      setShowDropdown(false);
                    }}
                  >
                    <Text style={[styles.dropdownItemText, { color: theme.colors.text }]}>°✩ Prediction Market</Text>
                  </TouchableOpacity>
                )}

                {/* ® Real Minting */}
                {effectiveShowActions[2] && (
                  <TouchableOpacity
                    style={[styles.dropdownItem, { borderBottomColor: theme.colors.border }]}
                    onPress={() => {
                      handleMint();
                      setShowDropdown(false);
                    }}
                  >
                    <Text style={[styles.dropdownItemText, { color: theme.colors.text }]}>® Real Minting</Text>
                  </TouchableOpacity>
                )}

                {/* ℹ Information on minted back ups -> Stars + Raiding + $ (with circle) Donate */}
                {effectiveShowActions[4] && (
                  <TouchableOpacity
                    style={[styles.dropdownItem, { borderBottomColor: theme.colors.border }]}
                    onPress={() => {
                      handleInfo();
                      setShowDropdown(false);
                    }}
                  >
                    <View style={styles.dropdownItemContent}>
                      <View style={[styles.circleIconSmall, { backgroundColor: theme.colors.primary }]}>
                        <Text style={styles.circleTextSmall}>ℹ</Text>
                      </View>
                      <View style={styles.infoActionsRow}>
                        <Text style={styles.infoActionIcon}>⭐</Text>
                        <Text style={styles.infoActionIcon}>⚔️</Text>
                        <View style={styles.infoDonationCircle}>
                          <View style={styles.infoDonationCircleBorder} />
                          <Text style={styles.infoDonationText}>$</Text>
                        </View>
                      </View>
                      <Text style={[styles.dropdownItemText, { color: theme.colors.text, marginLeft: 8 }]}>
                        Information on minted back ups
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* $ (with circle) Donate */}
                {effectiveShowActions[5] && (
                  <TouchableOpacity
                    style={[styles.dropdownItem, { borderBottomColor: theme.colors.border }]}
                    onPress={() => {
                      handleDonate();
                      setShowDropdown(false);
                    }}
                  >
                    <View style={styles.dropdownItemContent}>
                      <View style={[styles.circleIconSmall, { backgroundColor: theme.colors.success }]}>
                        <Text style={styles.circleTextSmall}>$</Text>
                      </View>
                      <Text style={[styles.dropdownItemText, { color: theme.colors.text, marginLeft: 8 }]}>
                        Donate
                      </Text>
                    </View>
                  </TouchableOpacity>
                )}

                {/* ℠ In-platform sharing */}
                {effectiveShowActions[6] && (
                  <TouchableOpacity
                    style={styles.dropdownItem}
                    onPress={() => {
                      handleSendMessage();
                      setShowDropdown(false);
                    }}
                  >
                    <Text style={[styles.dropdownItemText, { color: theme.colors.text }]}>℠ In-Platform Sharing</Text>
                  </TouchableOpacity>
                )}
                </View>
              </View>
            )}
          </View>
        )}
      </View>

      {/* AI Chat Modal */}
      <Modal visible={showAIChat} animationType="slide" transparent={false}>
        <View style={[styles.modalOverlay, styles.fullScreenModal]}>
          <View style={[styles.modalContent, styles.fullScreenContent, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>AI Chat</Text>
              <View style={styles.headerActions}>
                <TouchableOpacity
                  style={styles.promptButton}
                  onPress={() => setShowPromptSelector(true)}
                >
                  <Ionicons name="bulb" size={20} color={theme.colors.primary} />
                  <Text style={[styles.promptButtonText, { color: theme.colors.primary }]}>
                    {selectedPrompt?.name || 'Prompts'}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.closeButton}
                  onPress={() => {
                    setShowAIChat(false);
                    setAIPrompt('');
                    setAIResponse('');
                    setSelectedPrompt(null);
                  }}
                >
                  <Ionicons name="close" size={24} color={theme.colors.text} />
                </TouchableOpacity>
              </View>
            </View>

            <View style={styles.chatContainer}>
              <View style={styles.chatMessages}>
                {aiResponse && (
                  <View style={[styles.messageBubble, styles.aiMessage]}>
                    <Text style={styles.messageText}>{aiResponse}</Text>
                  </View>
                )}
              </View>
              <View style={styles.chatInput}>
                <TextInput
                  style={[styles.input, styles.chatTextInput, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
                  value={aiPrompt}
                  onChangeText={setAIPrompt}
                  placeholder={selectedPrompt?.prompt || "Ask AI about this item..."}
                  multiline
                />
                <TouchableOpacity
                  style={[styles.sendButton, { backgroundColor: theme.colors.primary }]}
                  onPress={() => handleAIChatSend(aiPrompt)}
                >
                  <Ionicons name="send" size={20} color="#FFFFFF" />
                </TouchableOpacity>
              </View>
            </View>
          </View>
        </View>
      </Modal>

      {/* Prompt Selector Modal */}
      <Modal visible={showPromptSelector} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.promptModal, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Select Prompt</Text>
              <TouchableOpacity onPress={() => setShowPromptSelector(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.promptList}>
              {promptService.getAllPrompts().map(prompt => (
                <TouchableOpacity
                  key={prompt.id}
                  style={[styles.promptItem, { backgroundColor: theme.colors.background }]}
                  onPress={() => handlePromptSelect(prompt)}
                >
                  <Text style={[styles.promptItemName, { color: theme.colors.text }]}>{prompt.name}</Text>
                  <Text style={[styles.promptItemText, { color: theme.colors.textSecondary }]}>{prompt.prompt}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Response Mode Selector Modal (Press and Hold) */}
      <Modal visible={showResponseModeSelector} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.promptModal, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Response Mode</Text>
              <TouchableOpacity onPress={() => setShowResponseModeSelector(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.promptList}>
              {/* Creative Quick Resume (Last 4) */}
              <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary }]}>Creative Quick Resume</Text>
              {promptService.getCreativeQuickResume().map(mode => (
                <TouchableOpacity
                  key={mode.id}
                  style={[styles.promptItem, { backgroundColor: theme.colors.background }]}
                  onPress={() => handleResponseModeSelect(mode)}
                >
                  <Ionicons name="brush" size={20} color={theme.colors.primary} />
                  <View style={styles.promptItemContent}>
                    <Text style={[styles.promptItemName, { color: theme.colors.text }]}>{mode.name}</Text>
                    <Text style={[styles.promptItemText, { color: theme.colors.textSecondary }]}>{mode.description}</Text>
                  </View>
                </TouchableOpacity>
              ))}

              {/* Drive Response Modes */}
              <Text style={[styles.sectionTitle, { color: theme.colors.textSecondary, marginTop: 16 }]}>Drive</Text>
              {promptService.getDriveResponseModes().length > 0 ? (
                promptService.getDriveResponseModes().map(mode => (
                  <TouchableOpacity
                    key={mode.id}
                    style={[styles.promptItem, { backgroundColor: theme.colors.background }]}
                    onPress={() => handleResponseModeSelect(mode)}
                  >
                    <Ionicons name="folder" size={20} color={theme.colors.primary} />
                    <View style={styles.promptItemContent}>
                      <Text style={[styles.promptItemName, { color: theme.colors.text }]}>{mode.name}</Text>
                      <Text style={[styles.promptItemText, { color: theme.colors.textSecondary }]}>{mode.description}</Text>
                    </View>
                  </TouchableOpacity>
                ))
              ) : (
                <TouchableOpacity
                  style={[styles.promptItem, styles.addButton, { backgroundColor: theme.colors.background }]}
                  onPress={() => {
                    // Navigate to add response mode
                    setShowResponseModeSelector(false);
                  }}
                >
                  <Ionicons name="add-circle" size={24} color={theme.colors.primary} />
                  <Text style={[styles.promptItemName, { color: theme.colors.primary }]}>Add Response Mode</Text>
                </TouchableOpacity>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* Mint Modal - Make present data on-chain */}
      <Modal visible={showMintModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>® Mint Data On-Chain</Text>
            <Text style={[styles.modalText, { color: theme.colors.textSecondary }]}>
              Mint the current data as an on-chain asset.
            </Text>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleMint}
            >
              <Text style={styles.modalButtonText}>Mint On-Chain</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton, { backgroundColor: theme.colors.error }]}
              onPress={() => setShowMintModal(false)}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Historic Minting Data Modal */}
      <Modal visible={showHistoricMinting} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, styles.largeModal, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>ℹ Historic Minting Data</Text>
              <TouchableOpacity onPress={() => setShowHistoricMinting(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <ScrollView style={styles.historicScroll}>
              {metadata.mintedBackups && metadata.mintedBackups.length > 0 ? (
                metadata.mintedBackups.map((backup: any, index: number) => (
                  <View key={index} style={[styles.historicItem, { borderBottomColor: theme.colors.border }]}>
                    <View style={styles.historicHeader}>
                    <Text style={[styles.historicTitle, { color: theme.colors.text }]}>Mint #{index + 1}</Text>
                      {/* Stars + Raid for Minted Backups */}
                      <RaidButton
                        targetId={backup.txHash || `backup_${index}`}
                        targetType="minted_backup"
                        targetTitle={`Minted Backup #${index + 1}`}
                        metadata={{
                          backupId: backup.txHash,
                          mintHash: backup.txHash,
                          chain: backup.chain || 'cardano',
                          insightValue: backup.insightValue || 'Key point in time data',
                        }}
                      />
                    </View>
                    <Text style={[styles.historicText, { color: theme.colors.textSecondary }]}>
                      TX Hash: {backup.txHash || 'N/A'}
                    </Text>
                    <Text style={[styles.historicText, { color: theme.colors.textSecondary }]}>
                      Source: {backup.source || 'N/A'}
                    </Text>
                    <Text style={[styles.historicText, { color: theme.colors.textSecondary }]}>
                      Date: {backup.timestamp ? new Date(backup.timestamp).toLocaleString() : 'N/A'}
                    </Text>
                    <Text style={[styles.insightText, { color: theme.colors.primary }]}>
                      💎 Once minted on-chain, this backup has value unlocking deeper insights into key points in time
                    </Text>
                  </View>
                ))
              ) : (
                <Text style={[styles.modalText, { color: theme.colors.textSecondary }]}>
                  No historic minting data available.
                </Text>
              )}
            </ScrollView>
          </View>
        </View>
      </Modal>

      {/* AI Model Selector Modal - Shows when NuNet balance available */}
      <Modal visible={showModelSelector} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <View style={styles.modalHeader}>
              <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Select AI Model</Text>
              <TouchableOpacity onPress={() => setShowModelSelector(false)}>
                <Ionicons name="close" size={24} color={theme.colors.text} />
              </TouchableOpacity>
            </View>
            <Text style={[styles.modalText, { color: theme.colors.textSecondary }]}>
              Choose an AI model for analysis. NuNet balance: {nunetBalance.toFixed(2)}
            </Text>
            <ScrollView style={styles.modelList}>
              {availableModels.map((model) => (
                <TouchableOpacity
                  key={model.id}
                  style={[
                    styles.modelItem,
                    selectedModel === model.id && { backgroundColor: theme.colors.primary + '20' },
                    { borderBottomColor: theme.colors.border }
                  ]}
                  onPress={() => handleModelSelect(model.id)}
                >
                  <Text style={[styles.modelName, { color: theme.colors.text }]}>
                    {model.name}
                  </Text>
                  {model.defaultFor && (
                    <Text style={[styles.modelDefault, { color: theme.colors.textSecondary }]}>
                      Default for {model.defaultFor}
                    </Text>
                  )}
                  {model.balance !== undefined && (
                    <Text style={[styles.modelBalance, { color: theme.colors.primary }]}>
                      Balance: {model.balance.toFixed(2)}
                    </Text>
                  )}
                </TouchableOpacity>
              ))}
            </ScrollView>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton, { backgroundColor: theme.colors.error }]}
              onPress={() => setShowModelSelector(false)}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Prediction Modal - Based on future trading */}
      <Modal visible={showPredictionModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>°✩ Prediction Market</Text>
            <Text style={[styles.modalText, { color: theme.colors.textSecondary }]}>
              Create predictions based on future trading of this data set.
            </Text>
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => {
                // Navigate to prediction creation
                setShowPredictionModal(false);
                // TODO: Navigate to prediction screen with item context
              }}
            >
              <Text style={styles.modalButtonText}>Create Prediction</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton, { backgroundColor: theme.colors.error }]}
              onPress={() => setShowPredictionModal(false)}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Universal Share Modal - In-App, Airdrop, QR, Link */}
      <Modal visible={showShareModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Share</Text>
            <View style={styles.shareOptions}>
              <TouchableOpacity
                style={[styles.shareOption, { backgroundColor: theme.colors.primary }]}
                onPress={() => {
                  // Share within application
                  if (onShare) {
                    onShare('in-app');
                  }
                  setShowShareModal(false);
                }}
              >
                <Ionicons name="share-social" size={24} color="#FFFFFF" />
                <Text style={styles.shareOptionText}>In-App</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.shareOption, { backgroundColor: theme.colors.primary }]}
                onPress={() => {
                  // Generate Airdrop (Connect Thread)
                  handleShare();
                  setShowShareModal(false);
                }}
              >
                <Ionicons name="gift" size={24} color="#FFFFFF" />
                <Text style={styles.shareOptionText}>Airdrop (Connect Thread)</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.shareOption, { backgroundColor: theme.colors.primary }]}
                onPress={() => {
                  // Generate QR Code
                  handleShare();
                  setShowShareModal(false);
                }}
              >
                <Ionicons name="qr-code" size={24} color="#FFFFFF" />
                <Text style={styles.shareOptionText}>QR Code</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.shareOption, { backgroundColor: theme.colors.primary }]}
                onPress={() => {
                  // Generate Link
                  handleShare();
                  setShowShareModal(false);
                }}
              >
                <Ionicons name="link" size={24} color="#FFFFFF" />
                <Text style={styles.shareOptionText}>Link</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton, { backgroundColor: theme.colors.error }]}
              onPress={() => setShowShareModal(false)}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Donate Modal */}
      <Modal visible={showDonateModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Donate</Text>
            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={donateAmount}
              onChangeText={setDonateAmount}
              placeholder="Amount"
              keyboardType="numeric"
            />
            <TouchableOpacity
              style={[styles.modalButton, { backgroundColor: theme.colors.primary }]}
              onPress={() => {
                // Handle donation
                setShowDonateModal(false);
                setDonateAmount('');
              }}
            >
              <Text style={styles.modalButtonText}>Donate</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton, { backgroundColor: theme.colors.error }]}
              onPress={() => setShowDonateModal(false)}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>

      {/* Send Message Modal */}
      <Modal visible={showMessageModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>Send Message</Text>
            <Text style={[styles.modalText, { color: theme.colors.textSecondary }]}>
              QR Code, Airdrop, or Link
            </Text>
            <TextInput
              style={[styles.input, styles.textArea, { backgroundColor: theme.colors.background, color: theme.colors.text }]}
              value={messageText}
              onChangeText={setMessageText}
              placeholder="Message..."
              multiline
              numberOfLines={4}
            />
            <View style={styles.messageOptions}>
              <TouchableOpacity
                style={[styles.messageOption, { backgroundColor: theme.colors.primary }]}
                onPress={() => {
                  // Generate QR code
                  setShowMessageModal(false);
                }}
              >
                <Text style={styles.modalButtonText}>QR Code</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.messageOption, { backgroundColor: theme.colors.primary }]}
                onPress={() => {
                  // Create airdrop
                  setShowMessageModal(false);
                }}
              >
                <Text style={styles.modalButtonText}>Airdrop</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.messageOption, { backgroundColor: theme.colors.primary }]}
                onPress={() => {
                  // Generate link
                  setShowMessageModal(false);
                }}
              >
                <Text style={styles.modalButtonText}>Link</Text>
              </TouchableOpacity>
            </View>
            <TouchableOpacity
              style={[styles.modalButton, styles.cancelButton, { backgroundColor: theme.colors.error }]}
              onPress={() => setShowMessageModal(false)}
            >
              <Text style={styles.modalButtonText}>Cancel</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  titleContainer: {
    flex: 1,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
  },
  subtitle: {
    fontSize: 12,
    marginTop: 4,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  expandableArrow: {
    transition: 'transform 0.3s ease',
  },
  expandedActionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: 8,
  },
  actionsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  circleIcon: {
    width: 32,
    height: 32,
    borderRadius: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  iconText: {
    fontSize: 18,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    borderRadius: 12,
    padding: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  modalText: {
    fontSize: 14,
    marginBottom: 16,
  },
  input: {
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    marginBottom: 12,
  },
  textArea: {
    minHeight: 100,
    textAlignVertical: 'top',
  },
  modalButton: {
    padding: 14,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 8,
  },
  cancelButton: {
    marginTop: 8,
  },
  modalButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  messageOptions: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  messageOption: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  dropdownContainer: {
    position: 'relative',
    zIndex: 1000,
  },
  dropdownButton: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  dropdownWrapper: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    zIndex: 1000,
  },
  dropdownBackdrop: {
    position: 'absolute',
    top: -10000,
    left: -10000,
    right: -10000,
    bottom: -10000,
    zIndex: 999,
  },
  dropdownMenu: {
    position: 'absolute',
    top: 45,
    right: 0,
    minWidth: 200,
    borderRadius: 8,
    borderWidth: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
    elevation: 5,
    zIndex: 1001,
    paddingVertical: 4,
  },
  dropdownItem: {
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  dropdownItemContent: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  infoActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginLeft: 8,
  },
  infoActionIcon: {
    fontSize: 14,
  },
  infoDonationCircle: {
    position: 'relative',
    width: 16,
    height: 16,
    justifyContent: 'center',
    alignItems: 'center',
  },
  infoDonationCircleBorder: {
    position: 'absolute',
    width: 16,
    height: 16,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#EC4899',
  },
  infoDonationText: {
    fontSize: 10,
    fontWeight: 'bold',
    color: '#EC4899',
    zIndex: 1,
  },
  dropdownItemText: {
    fontSize: 14,
    fontWeight: '500',
  },
  circleIconSmall: {
    width: 24,
    height: 24,
    borderRadius: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  circleTextSmall: {
    color: '#fff',
    fontSize: 12,
    fontWeight: 'bold',
  },
  fullScreenModal: {
    flex: 1,
  },
  fullScreenContent: {
    width: '100%',
    height: '100%',
    borderRadius: 0,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  modeToggle: {
    flexDirection: 'row',
    gap: 8,
  },
  modeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    backgroundColor: '#E5E7EB',
  },
  modeButtonActive: {
    backgroundColor: '#3154A5',
  },
  modeButtonText: {
    color: '#6B7280',
    fontWeight: '600',
  },
  modeButtonTextActive: {
    color: '#FFFFFF',
  },
  closeButton: {
    padding: 8,
  },
  chatContainer: {
    flex: 1,
  },
  chatMessages: {
    flex: 1,
    marginBottom: 16,
  },
  messageBubble: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  aiMessage: {
    backgroundColor: '#F3F4F6',
    alignSelf: 'flex-start',
  },
  messageText: {
    fontSize: 14,
  },
  chatInput: {
    flexDirection: 'row',
    gap: 8,
  },
  chatTextInput: {
    flex: 1,
    minHeight: 40,
  },
  sendButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  largeModal: {
    width: '95%',
    maxHeight: '80%',
  },
  historicScroll: {
    maxHeight: 400,
  },
  historicItem: {
    padding: 12,
    borderBottomWidth: 1,
    marginBottom: 8,
  },
  historicTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  historicText: {
    fontSize: 12,
    marginBottom: 2,
  },
  historicHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  insightText: {
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 8,
    padding: 8,
    backgroundColor: 'rgba(49, 84, 165, 0.1)',
    borderRadius: 4,
  },
  shareOptions: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 16,
  },
  shareOption: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
    gap: 8,
  },
  shareOptionText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  promptButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: '#F3F4F6',
  },
  promptButtonText: {
    fontSize: 12,
    fontWeight: '600',
  },
  modelList: {
    maxHeight: 300,
    marginBottom: 12,
  },
  modelItem: {
    padding: 16,
    borderBottomWidth: 1,
  },
  modelName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  modelDefault: {
    fontSize: 12,
    marginBottom: 4,
  },
  modelBalance: {
    fontSize: 12,
    fontWeight: '600',
  },
  promptModal: {
    width: '90%',
    maxHeight: '80%',
  },
  promptList: {
    maxHeight: 400,
  },
  promptItem: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  promptItemContent: {
    flex: 1,
  },
  promptItemName: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  promptItemText: {
    fontSize: 12,
  },
  addButton: {
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#E5E7EB',
    borderStyle: 'dashed',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    marginBottom: 8,
    textTransform: 'uppercase',
  },
});

export default UniversalComponentHeader;

