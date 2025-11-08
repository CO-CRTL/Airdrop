/**
 * Referral Code Settings Component
 * 
 * Allows users to set referral codes for everything (like API keys)
 * Similar interface to ProviderManagerModal
 * Tracks earnings across all brands
 */

import React, { useState, useEffect, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  Modal,
  Animated,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/UnifiedAuthContext';
import ReferralCodeService, { ReferralCode } from '../../services/ReferralCodeService';
import ReferralRedirectService from '../../services/ReferralRedirectService';

interface ReferralCodeSettingsProps {
  visible: boolean;
  onClose: () => void;
}

const ReferralCodeSettings: React.FC<ReferralCodeSettingsProps> = ({ visible, onClose }) => {
  const { user } = useAuth();
  const referralCodeService = ReferralCodeService.getInstance();
  const referralRedirectService = ReferralRedirectService.getInstance();

  const [referralCodes, setReferralCodes] = useState<ReferralCode[]>([]);
  const [editingProvider, setEditingProvider] = useState<string | null>(null);
  const [newCode, setNewCode] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('exchange');
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  
  // Discord.dev-style validation
  const [invalidInputs, setInvalidInputs] = useState<Set<string>>(new Set());
  const [shakeAnimations, setShakeAnimations] = useState<Map<string, Animated.Value>>(new Map());
  const [lastValidCodes, setLastValidCodes] = useState<Map<string, string>>(new Map());
  const [editingCodes, setEditingCodes] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    if (visible && user?.userId) {
      loadReferralCodes();
    } else if (!visible) {
      // Reset invalid inputs to last valid or "mine" when closing
      resetInvalidInputs();
    }
  }, [visible, user?.userId]);

  const resetInvalidInputs = () => {
    invalidInputs.forEach(providerId => {
      const lastValid = lastValidCodes.get(providerId) || 'mine';
      const code = referralCodes.find(c => c.providerId === providerId);
      if (code) {
        code.referralCode = lastValid;
      }
    });
    setInvalidInputs(new Set());
    setEditingCodes(new Map());
  };

  const loadReferralCodes = async () => {
    if (!user?.userId) return;
    const codes = await referralCodeService.getReferralCodes(user.userId);
    setReferralCodes(codes);
    
    // Initialize last valid codes
    const validMap = new Map<string, string>();
    codes.forEach(code => {
      if (code.referralCode && code.referralCode.trim() && code.referralCode !== 'mine') {
        validMap.set(code.providerId, code.referralCode);
      }
    });
    setLastValidCodes(validMap);
  };

  const validateReferralCode = (code: string): { valid: boolean; reason?: string } => {
    if (!code || code.trim().length === 0) {
      return { valid: false, reason: 'Referral code is empty' };
    }
    
    if (code.trim().toLowerCase() === 'mine') {
      return { valid: true }; // "mine" is always valid (default)
    }
    
    if (code.length < 3) {
      return { valid: false, reason: 'Referral code is too short' };
    }
    
    if (!/^[a-zA-Z0-9_-]+$/.test(code)) {
      return { valid: false, reason: 'Referral code contains invalid characters' };
    }
    
    return { valid: true };
  };

  const validateAndShake = (providerId: string, code: string): boolean => {
    const validation = validateReferralCode(code);
    
    if (!validation.valid) {
      // Add to invalid set
      setInvalidInputs(prev => new Set(prev).add(providerId));
      
      // Create shake animation
      const shake = new Animated.Value(0);
      Animated.sequence([
        Animated.timing(shake, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 10, duration: 50, useNativeDriver: true }),
        Animated.timing(shake, { toValue: -10, duration: 50, useNativeDriver: true }),
        Animated.timing(shake, { toValue: 0, duration: 50, useNativeDriver: true }),
      ]).start(() => {
        // Clean up animation after it completes
        setShakeAnimations(prev => {
          const next = new Map(prev);
          next.delete(providerId);
          return next;
        });
      });
      
      setShakeAnimations(prev => new Map(prev).set(providerId, shake));
      return false;
    }
    
    // Valid - remove from invalid set
    setInvalidInputs(prev => {
      const next = new Set(prev);
      next.delete(providerId);
      return next;
    });
    
    // Save as last valid
    if (code.trim().toLowerCase() !== 'mine') {
      setLastValidCodes(prev => new Map(prev).set(providerId, code));
    }
    
    return true;
  };

  const getDefaultCode = (providerId: string): string => {
    const code = referralCodes.find(c => c.providerId === providerId);
    if (!code || !code.referralCode || code.referralCode.trim().length === 0) {
      return 'mine'; // Default fallback
    }
    if (invalidInputs.has(providerId)) {
      return lastValidCodes.get(providerId) || 'mine';
    }
    return code.referralCode;
  };

  const handleSaveCode = async () => {
    if (!user?.userId || !selectedProvider) {
      Alert.alert('Error', 'Please select a provider');
      return;
    }

    // Validate before saving
    if (!validateAndShake(selectedProvider, newCode)) {
      Alert.alert('Invalid Code', 'Please enter a valid referral code or use "mine" as default');
      return;
    }

    // Block save if invalid
    if (invalidInputs.has(selectedProvider)) {
      return;
    }

    const codeToSave = newCode.trim() || 'mine';

    // Get provider info from ReferralRedirectService
    const referralLink = referralRedirectService.getReferralLink(selectedProvider);
    
    const referralCode: ReferralCode = {
      providerId: selectedProvider,
      providerName: referralLink?.name || selectedProvider,
      referralCode: codeToSave,
      category: selectedCategory as any,
      isFavorite: false,
      earnings: {
        total: 0,
        currency: 'USD',
        lastUpdated: new Date().toISOString(),
      },
      addedAt: new Date().toISOString(),
    };

    const success = await referralCodeService.saveReferralCode(user.userId, referralCode);
    if (success) {
      Alert.alert('Success', 'Referral code saved!');
      setNewCode('');
      setSelectedProvider('');
      setEditingProvider(null);
      await loadReferralCodes();
    } else {
      Alert.alert('Error', 'Failed to save referral code');
    }
  };

  const handleEditCode = (providerId: string, currentCode: string) => {
    setEditingProvider(providerId);
    const defaultCode = getDefaultCode(providerId);
    setEditingCodes(prev => new Map(prev).set(providerId, defaultCode));
  };

  const handleCodeChange = (providerId: string, value: string) => {
    setEditingCodes(prev => new Map(prev).set(providerId, value));
    // Real-time validation - show red ring immediately, no shake yet
    const validation = validateReferralCode(value);
    if (!validation.valid) {
      setInvalidInputs(prev => new Set(prev).add(providerId));
    } else {
      // Valid - remove from invalid set immediately (goes green)
      setInvalidInputs(prev => {
        const next = new Set(prev);
        next.delete(providerId);
        return next;
      });
      // Save as last valid
      if (value.trim().toLowerCase() !== 'mine') {
        setLastValidCodes(prev => new Map(prev).set(providerId, value));
      }
    }
  };

  const handleCodeBlur = (providerId: string, value: string) => {
    // Shake animation on blur if invalid
    const validation = validateReferralCode(value);
    if (!validation.valid) {
      validateAndShake(providerId, value);
    }
  };

  const handleSaveEdit = async (providerId: string) => {
    if (!user?.userId) return;
    
    const editedCode = editingCodes.get(providerId) || 'mine';
    
    // Validate before saving
    if (!validateAndShake(providerId, editedCode)) {
      Alert.alert('Invalid Code', 'Please enter a valid referral code or use "mine" as default');
      return;
    }

    // Block save if invalid
    if (invalidInputs.has(providerId)) {
      return;
    }

    const code = referralCodes.find(c => c.providerId === providerId);
    if (!code) return;

    const updatedCode: ReferralCode = {
      ...code,
      referralCode: editedCode.trim() || 'mine',
    };

    const success = await referralCodeService.saveReferralCode(user.userId, updatedCode);
    if (success) {
      setEditingProvider(null);
      setEditingCodes(prev => {
        const next = new Map(prev);
        next.delete(providerId);
        return next;
      });
      await loadReferralCodes();
    }
  };

  const handleDeleteCode = async (providerId: string) => {
    if (!user?.userId) return;

    Alert.alert(
      'Delete Referral Code',
      'Are you sure you want to delete this referral code?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            const success = await referralCodeService.deleteReferralCode(user.userId, providerId);
            if (success) {
              await loadReferralCodes();
            }
          },
        },
      ]
    );
  };

  const handleToggleFavorite = async (providerId: string, currentFavorite: boolean) => {
    if (!user?.userId) return;
    await referralCodeService.setFavorite(user.userId, providerId, !currentFavorite);
    await loadReferralCodes();
  };

  const categories = [
    'exchange',
    'cloud',
    'shopping',
    'payment',
    'education',
    'gaming',
    'travel',
    'insurance',
    'trading',
    'telecom',
    'subscription',
    'oauth',
  ];

  // Get providers from ReferralRedirectService
  const getAllProviders = () => {
    const providers: Array<{ id: string; name: string; category: string }> = [];
    // This would get all providers from ReferralRedirectService
    // For now, using common providers
    return [
      { id: 'coinbase', name: 'Coinbase', category: 'exchange' },
      { id: 'binance', name: 'Binance', category: 'exchange' },
      { id: 'kraken', name: 'Kraken', category: 'exchange' },
      { id: 'google', name: 'Google', category: 'oauth' },
      { id: 'discord', name: 'Discord', category: 'oauth' },
      { id: 'spotify', name: 'Spotify', category: 'subscription' },
      { id: 'netflix', name: 'Netflix', category: 'subscription' },
    ];
  };

  const availableProviders = getAllProviders().filter(
    p => p.category === selectedCategory
  );

  return (
    <Modal visible={visible} animationType="slide" onRequestClose={onClose}>
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>Referral Codes</Text>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color="#111827" />
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          <Text style={styles.sectionTitle}>Set Referral Codes</Text>
          <Text style={styles.description}>
            Set referral codes for providers (like API keys). Track earnings across all brands.
          </Text>

          {/* Category Selector */}
          <View style={styles.categorySelector}>
            <Text style={styles.label}>Category</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {categories.map(category => (
                <TouchableOpacity
                  key={category}
                  style={[
                    styles.categoryChip,
                    selectedCategory === category && styles.categoryChipActive,
                  ]}
                  onPress={() => {
                    setSelectedCategory(category);
                    setSelectedProvider('');
                  }}
                >
                  <Text
                    style={[
                      styles.categoryChipText,
                      selectedCategory === category && styles.categoryChipTextActive,
                    ]}
                  >
                    {category}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Provider Selector */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Provider</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {availableProviders.map(provider => (
                <TouchableOpacity
                  key={provider.id}
                  style={[
                    styles.providerChip,
                    selectedProvider === provider.id && styles.providerChipActive,
                  ]}
                  onPress={() => setSelectedProvider(provider.id)}
                >
                  <Text
                    style={[
                      styles.providerChipText,
                      selectedProvider === provider.id && styles.providerChipTextActive,
                    ]}
                  >
                    {provider.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {/* Referral Code Input */}
          <View style={styles.inputGroup}>
            <Text style={styles.label}>Referral Code</Text>
            <Animated.View
              style={[
                styles.inputContainer,
                selectedProvider && invalidInputs.has(selectedProvider) && {
                  transform: shakeAnimations.has(selectedProvider) 
                    ? [{ translateX: shakeAnimations.get(selectedProvider)! }]
                    : [],
                },
              ]}
            >
              <TextInput
                style={[
                  styles.input,
                  selectedProvider && invalidInputs.has(selectedProvider) && styles.inputInvalid,
                  selectedProvider && !invalidInputs.has(selectedProvider) && newCode.trim() && styles.inputValid,
                ]}
                value={newCode}
                onChangeText={(text) => {
                  setNewCode(text);
                  if (selectedProvider) {
                    // Real-time validation - show red/green immediately
                    const validation = validateReferralCode(text);
                    if (!validation.valid) {
                      setInvalidInputs(prev => new Set(prev).add(selectedProvider));
                    } else {
                      // Valid - remove from invalid set immediately (goes green)
                      setInvalidInputs(prev => {
                        const next = new Set(prev);
                        next.delete(selectedProvider);
                        return next;
                      });
                      // Save as last valid
                      if (text.trim().toLowerCase() !== 'mine') {
                        setLastValidCodes(prev => new Map(prev).set(selectedProvider, text));
                      }
                    }
                  }
                }}
                onBlur={() => {
                  if (selectedProvider) {
                    // Shake animation on blur if invalid
                    const validation = validateReferralCode(newCode);
                    if (!validation.valid) {
                      validateAndShake(selectedProvider, newCode);
                    }
                  }
                }}
                placeholder="Enter your referral code (or 'mine' for default)"
                placeholderTextColor="#9CA3AF"
                autoCapitalize="none"
              />
              {selectedProvider && invalidInputs.has(selectedProvider) && (
                <View style={styles.invalidIndicator}>
                  <Ionicons name="close-circle" size={20} color="#EF4444" />
                  <Text style={styles.invalidText}>Invalid</Text>
                </View>
              )}
            </Animated.View>
            {selectedProvider && invalidInputs.has(selectedProvider) && (
              <Text style={styles.errorText}>
                Code is invalid. Fix it or use "mine" as default.
              </Text>
            )}
          </View>

          <TouchableOpacity
            style={[
              styles.saveButton,
              (invalidInputs.has(selectedProvider) || !selectedProvider || !newCode.trim()) && styles.saveButtonDisabled,
            ]}
            onPress={() => {
              // Shake on save if invalid
              if (selectedProvider && invalidInputs.has(selectedProvider)) {
                validateAndShake(selectedProvider, newCode);
              }
              handleSaveCode();
            }}
            disabled={invalidInputs.has(selectedProvider) || !selectedProvider || !newCode.trim()}
          >
            <Ionicons name="checkmark-circle" size={20} color="#FFFFFF" />
            <Text style={styles.saveButtonText}>Save & Confirm</Text>
          </TouchableOpacity>

          {/* Existing Referral Codes */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Your Referral Codes</Text>
            {referralCodes.length === 0 ? (
              <Text style={styles.emptyText}>No referral codes set yet</Text>
            ) : (
              referralCodes.map(code => {
                const isEditing = editingProvider === code.providerId;
                const isInvalid = invalidInputs.has(code.providerId);
                const editValue = editingCodes.get(code.providerId) || code.referralCode;
                const displayCode = isInvalid ? (lastValidCodes.get(code.providerId) || 'mine') : code.referralCode;
                
                return (
                  <View
                    key={code.providerId}
                    style={[
                      styles.codeCard,
                      isInvalid && styles.codeCardInvalid,
                    ]}
                  >
                    <View style={styles.codeHeader}>
                      <View style={styles.codeInfo}>
                        <Text style={styles.codeProvider}>{code.providerName}</Text>
                        {isEditing ? (
                          <Animated.View
                            style={[
                              styles.inputContainer,
                              isInvalid && {
                                transform: shakeAnimations.has(code.providerId)
                                  ? [{ translateX: shakeAnimations.get(code.providerId)! }]
                                  : [],
                              },
                            ]}
                          >
                            <TextInput
                              style={[
                                styles.input,
                                styles.editInput,
                                isInvalid && styles.inputInvalid,
                                !isInvalid && editValue.trim() && styles.inputValid,
                              ]}
                              value={editValue}
                              onChangeText={(text) => handleCodeChange(code.providerId, text)}
                              onBlur={() => handleCodeBlur(code.providerId, editValue)}
                              placeholder="Enter code or 'mine'"
                              placeholderTextColor="#9CA3AF"
                              autoCapitalize="none"
                            />
                            {isInvalid && (
                              <View style={styles.invalidIndicator}>
                                <Ionicons name="close-circle" size={20} color="#EF4444" />
                                <Text style={styles.invalidText}>Invalid</Text>
                              </View>
                            )}
                          </Animated.View>
                        ) : (
                          <Text style={[styles.codeValue, isInvalid && styles.codeValueInvalid]}>
                            {displayCode}
                          </Text>
                        )}
                        {isInvalid && !isEditing && (
                          <Text style={styles.invalidLabel}>Invalid - defaults to "mine"</Text>
                        )}
                        <Text style={styles.codeEarnings}>
                          Earnings: ${code.earnings.total.toFixed(2)} {code.earnings.currency}
                        </Text>
                      </View>
                      <View style={styles.codeActions}>
                        {isEditing ? (
                          <>
                            <TouchableOpacity
                              onPress={() => {
                                // Shake on save if invalid
                                if (isInvalid) {
                                  validateAndShake(code.providerId, editValue);
                                }
                                handleSaveEdit(code.providerId);
                              }}
                              style={styles.saveEditButton}
                              disabled={isInvalid}
                            >
                              <Ionicons name="checkmark-circle" size={20} color={isInvalid ? "#9CA3AF" : "#10B981"} />
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => {
                                setEditingProvider(null);
                                setEditingCodes(prev => {
                                  const next = new Map(prev);
                                  next.delete(code.providerId);
                                  return next;
                                });
                                // Reset to last valid
                                if (isInvalid) {
                                  const lastValid = lastValidCodes.get(code.providerId) || 'mine';
                                  const updatedCode = { ...code, referralCode: lastValid };
                                  referralCodeService.saveReferralCode(user!.userId, updatedCode);
                                  loadReferralCodes();
                                }
                              }}
                              style={styles.cancelEditButton}
                            >
                              <Ionicons name="close" size={20} color="#6B7280" />
                            </TouchableOpacity>
                          </>
                        ) : (
                          <>
                            <TouchableOpacity
                              onPress={() => handleEditCode(code.providerId, code.referralCode)}
                            >
                              <Ionicons name="pencil" size={20} color="#3154A5" />
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => handleToggleFavorite(code.providerId, code.isFavorite)}
                            >
                              <Ionicons
                                name={code.isFavorite ? 'star' : 'star-outline'}
                                size={24}
                                color={code.isFavorite ? '#F59E0B' : '#6B7280'}
                              />
                            </TouchableOpacity>
                            <TouchableOpacity
                              onPress={() => handleDeleteCode(code.providerId)}
                              style={styles.deleteButton}
                            >
                              <Ionicons name="trash-outline" size={20} color="#EF4444" />
                            </TouchableOpacity>
                          </>
                        )}
                      </View>
                    </View>
                  </View>
                );
              })
            )}
          </View>
        </ScrollView>
      </View>
    </Modal>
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
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#111827',
  },
  content: {
    flex: 1,
    padding: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#111827',
    marginTop: 16,
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 16,
  },
  categorySelector: {
    marginBottom: 16,
  },
  label: {
    fontSize: 14,
    fontWeight: '600',
    color: '#374151',
    marginBottom: 8,
  },
  categoryChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  categoryChipActive: {
    backgroundColor: '#3154A5',
  },
  categoryChipText: {
    fontSize: 14,
    color: '#6B7280',
  },
  categoryChipTextActive: {
    color: '#FFFFFF',
  },
  inputGroup: {
    marginBottom: 16,
  },
  providerChip: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    marginRight: 8,
  },
  providerChipActive: {
    backgroundColor: '#10B981',
  },
  providerChipText: {
    fontSize: 14,
    color: '#6B7280',
  },
  providerChipTextActive: {
    color: '#FFFFFF',
  },
  inputContainer: {
    position: 'relative',
  },
  input: {
    borderWidth: 1,
    borderColor: '#D1D5DB',
    borderRadius: 8,
    padding: 12,
    fontSize: 14,
    color: '#111827',
  },
  inputInvalid: {
    borderColor: '#EF4444',
    borderWidth: 2,
    backgroundColor: '#FEF2F2',
  },
  inputValid: {
    borderColor: '#10B981',
    borderWidth: 2,
    backgroundColor: '#F0FDF4',
  },
  editInput: {
    marginTop: 8,
    marginBottom: 4,
  },
  invalidIndicator: {
    position: 'absolute',
    right: 8,
    top: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 4,
  },
  invalidText: {
    fontSize: 12,
    color: '#EF4444',
    fontWeight: '600',
  },
  errorText: {
    fontSize: 12,
    color: '#EF4444',
    marginTop: 4,
  },
  codeCardInvalid: {
    borderColor: '#EF4444',
    borderWidth: 2,
    backgroundColor: '#FEF2F2',
  },
  codeValueInvalid: {
    color: '#EF4444',
    textDecorationLine: 'line-through',
  },
  invalidLabel: {
    fontSize: 11,
    color: '#EF4444',
    fontStyle: 'italic',
    marginTop: 2,
  },
  codeInfo: {
    flex: 1,
  },
  saveEditButton: {
    padding: 4,
  },
  cancelEditButton: {
    padding: 4,
  },
  saveButtonDisabled: {
    opacity: 0.5,
    backgroundColor: '#9CA3AF',
  },
  saveButton: {
    backgroundColor: '#3154A5',
    borderRadius: 8,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 24,
  },
  saveButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  section: {
    marginTop: 24,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    padding: 24,
  },
  codeCard: {
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 16,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  codeHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  codeProvider: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  codeValue: {
    fontSize: 14,
    color: '#6B7280',
    fontFamily: 'monospace',
    marginBottom: 4,
  },
  codeEarnings: {
    fontSize: 12,
    color: '#10B981',
    fontWeight: '500',
  },
  codeActions: {
    flexDirection: 'row',
    gap: 12,
    alignItems: 'center',
  },
  deleteButton: {
    padding: 4,
  },
});

export default ReferralCodeSettings;

