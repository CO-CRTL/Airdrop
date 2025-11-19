/**
 * Queue Button Customization Editor
 * 
 * Allows queue creators and creative role users to customize the "Play" button
 * Similar to custom widget screen customization
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  Modal,
  ScrollView,
  Alert,
  Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { QueueButtonCustomization } from '../../services/CustomQueueService';
import SymbolService from '../../services/SymbolService';
import QueueTimerService from '../../services/QueueTimerService';

interface QueueButtonCustomizationEditorProps {
  visible: boolean;
  onClose: () => void;
  onSave: (customization: QueueButtonCustomization) => void;
  initialCustomization?: QueueButtonCustomization;
  canFullCustomize: boolean; // True if user has creative role
}

const QueueButtonCustomizationEditor: React.FC<QueueButtonCustomizationEditorProps> = ({
  visible,
  onClose,
  onSave,
  initialCustomization,
  canFullCustomize,
}) => {
  const { theme } = useTheme();
  const symbolService = SymbolService.getInstance();
  const queueTimerService = QueueTimerService.getInstance();
  const [customization, setCustomization] = useState<QueueButtonCustomization>({
    buttonText: 'Play',
    iconType: 'ionicon',
    iconValue: 'play',
    buttonColor: '#FFFFFF',
    buttonBackgroundColor: '#0047FF',
    buttonBorderColor: '#0047FF',
    buttonBorderRadius: 12,
    buttonFontSize: 16,
    buttonFontWeight: '600',
    buttonPadding: {
      horizontal: 24,
      vertical: 12,
    },
    buttonShadow: {
      enabled: true,
      color: '#000000',
      offset: { width: 0, height: 4 },
      radius: 8,
      opacity: 0.3,
    },
    buttonAnimation: {
      enabled: true,
      type: 'pulse',
      speed: 1,
    },
    showTimer: true, // Show 24h timer by default
    timerPosition: 'top',
    timerFormat: 'compact',
    ...initialCustomization,
  });

  const [previewMode, setPreviewMode] = useState(false);
  const [timerStatus, setTimerStatus] = useState<any>(null);

  useEffect(() => {
    if (visible) {
      // Load timer status for preview
      loadTimerStatus();
    }
  }, [visible]);

  const handleSave = () => {
    onSave(customization);
    onClose();
  };

  const loadTimerStatus = async () => {
    // This would get timer status from queue - for preview purposes
    // In real implementation, would pass queueId and walletAddress
    try {
      const status = await queueTimerService.getMainQueueTimerStatus('');
      setTimerStatus(status);
    } catch (error) {
      console.error('Error loading timer status:', error);
    }
  };

  const renderIcon = () => {
    if (!customization.iconType || !customization.iconValue) {
      return null;
    }

    switch (customization.iconType) {
      case 'ionicon':
        return (
          <Ionicons
            name={customization.iconValue as any}
            size={20}
            color={customization.buttonColor}
          />
        );
      case 'symbol':
        return (
          <Text style={[styles.symbolText, { color: customization.buttonColor }]}>
            {customization.iconValue}
          </Text>
        );
      case 'gif':
      case 'image':
        return (
          <Image
            source={{ uri: customization.iconValue }}
            style={styles.iconImage}
            resizeMode="contain"
          />
        );
      default:
        return null;
    }
  };

  const renderTimer = () => {
    if (!customization.showTimer || !timerStatus) {
      return null;
    }

    const timeText = queueTimerService.formatTimeRemaining(timerStatus.timeRemainingMs);
    const timerStyle = {
      [customization.timerPosition || 'top']: 4,
    };

    return (
      <View style={[styles.timerBadge, timerStyle]}>
        <Ionicons name="time-outline" size={12} color="#FFFFFF" />
        <Text style={styles.timerText}>
          {customization.timerFormat === 'full'
            ? queueTimerService.formatExactTimeRemaining(timerStatus.timeRemainingMs)
            : timeText}
        </Text>
      </View>
    );
  };

  const handleReset = () => {
    Alert.alert(
      'Reset Customization',
      'Are you sure you want to reset to default?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            setCustomization({
              buttonText: 'Play',
              iconType: 'ionicon',
              iconValue: 'play',
              buttonColor: '#FFFFFF',
              buttonBackgroundColor: '#0047FF',
              buttonBorderColor: '#0047FF',
              buttonBorderRadius: 12,
              buttonFontSize: 16,
              buttonFontWeight: '600',
              buttonPadding: {
                horizontal: 24,
                vertical: 12,
              },
              buttonShadow: {
                enabled: true,
                color: '#000000',
                offset: { width: 0, height: 4 },
                radius: 8,
                opacity: 0.3,
              },
              buttonAnimation: {
                enabled: true,
                type: 'pulse',
                speed: 1,
              },
              showTimer: true,
              timerPosition: 'top',
              timerFormat: 'compact',
            });
          },
        },
      ]
    );
  };

  const styles = createStyles(theme);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={false}
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        {/* Header */}
        <View style={styles.header}>
          <TouchableOpacity onPress={onClose}>
            <Ionicons name="close" size={24} color={theme.colors.text} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Customize Play Button</Text>
          <TouchableOpacity onPress={handleSave}>
            <Text style={styles.saveButton}>Save</Text>
          </TouchableOpacity>
        </View>

        <ScrollView style={styles.content}>
          {/* Preview Section */}
          <View style={styles.previewSection}>
            <Text style={styles.sectionTitle}>Preview</Text>
            <View style={styles.previewContainer}>
              <View style={styles.previewButtonWrapper}>
                {renderTimer()}
                <TouchableOpacity
                  style={[
                    styles.previewButton,
                    {
                      backgroundColor: customization.buttonBackgroundColor,
                      borderColor: customization.buttonBorderColor,
                      borderRadius: customization.buttonBorderRadius,
                      paddingHorizontal: customization.buttonPadding?.horizontal || 24,
                      paddingVertical: customization.buttonPadding?.vertical || 12,
                      shadowColor: customization.buttonShadow?.enabled
                        ? customization.buttonShadow.color
                        : 'transparent',
                      shadowOffset: customization.buttonShadow?.offset || { width: 0, height: 4 },
                      shadowRadius: customization.buttonShadow?.radius || 8,
                      shadowOpacity: customization.buttonShadow?.opacity || 0.3,
                    },
                  ]}
                >
                  {renderIcon()}
                  <Text
                    style={[
                      styles.previewButtonText,
                      {
                        color: customization.buttonColor,
                        fontSize: customization.buttonFontSize,
                        fontWeight: customization.buttonFontWeight,
                      },
                    ]}
                  >
                    {customization.buttonText}
                  </Text>
                </TouchableOpacity>
              </View>
            </View>
          </View>

          {/* Basic Customization */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Basic Settings</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Button Text</Text>
              <TextInput
                style={styles.input}
                value={customization.buttonText}
                onChangeText={(text) =>
                  setCustomization({ ...customization, buttonText: text })
                }
                placeholder="Play"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Icon Type</Text>
              <View style={styles.optionRow}>
                {['ionicon', 'symbol', 'gif', 'image'].map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.optionButton,
                      customization.iconType === type && styles.optionButtonSelected,
                    ]}
                    onPress={() =>
                      setCustomization({
                        ...customization,
                        iconType: type as any,
                        iconValue: type === 'symbol' ? symbolService.getCurrentSymbol().symbol : customization.iconValue,
                      })
                    }
                  >
                    <Text
                      style={[
                        styles.optionButtonText,
                        customization.iconType === type && styles.optionButtonTextSelected,
                      ]}
                    >
                      {type}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>
                {customization.iconType === 'ionicon'
                  ? 'Ionicons Name'
                  : customization.iconType === 'symbol'
                  ? 'Symbol Text'
                  : customization.iconType === 'gif'
                  ? 'GIF URL'
                  : 'Image URL'}
              </Text>
              <TextInput
                style={styles.input}
                value={customization.iconValue || ''}
                onChangeText={(value) =>
                  setCustomization({ ...customization, iconValue: value || undefined })
                }
                placeholder={
                  customization.iconType === 'ionicon'
                    ? 'play'
                    : customization.iconType === 'symbol'
                    ? '⚡'
                    : customization.iconType === 'gif'
                    ? 'https://example.com/animation.gif'
                    : 'https://example.com/image.png'
                }
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>
          </View>

          {/* Colors */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Colors</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.label}>Text Color</Text>
              <View style={styles.colorInputRow}>
                <TextInput
                  style={[styles.input, styles.colorInput]}
                  value={customization.buttonColor}
                  onChangeText={(color) =>
                    setCustomization({ ...customization, buttonColor: color })
                  }
                  placeholder="#FFFFFF"
                  placeholderTextColor={theme.colors.textSecondary}
                />
                <View
                  style={[
                    styles.colorPreview,
                    { backgroundColor: customization.buttonColor },
                  ]}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Background Color</Text>
              <View style={styles.colorInputRow}>
                <TextInput
                  style={[styles.input, styles.colorInput]}
                  value={customization.buttonBackgroundColor}
                  onChangeText={(color) =>
                    setCustomization({ ...customization, buttonBackgroundColor: color })
                  }
                  placeholder="#0047FF"
                  placeholderTextColor={theme.colors.textSecondary}
                />
                <View
                  style={[
                    styles.colorPreview,
                    { backgroundColor: customization.buttonBackgroundColor },
                  ]}
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.label}>Border Color</Text>
              <View style={styles.colorInputRow}>
                <TextInput
                  style={[styles.input, styles.colorInput]}
                  value={customization.buttonBorderColor}
                  onChangeText={(color) =>
                    setCustomization({ ...customization, buttonBorderColor: color })
                  }
                  placeholder="#0047FF"
                  placeholderTextColor={theme.colors.textSecondary}
                />
                <View
                  style={[
                    styles.colorPreview,
                    { backgroundColor: customization.buttonBorderColor },
                  ]}
                />
              </View>
            </View>
          </View>

          {/* Advanced Customization (Creative Role Only) */}
          {canFullCustomize && (
            <>
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Advanced Settings</Text>
                
                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Border Radius</Text>
                  <TextInput
                    style={styles.input}
                    value={customization.buttonBorderRadius?.toString() || '12'}
                    onChangeText={(radius) =>
                      setCustomization({
                        ...customization,
                        buttonBorderRadius: parseInt(radius) || 12,
                      })
                    }
                    keyboardType="numeric"
                    placeholder="12"
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Font Size</Text>
                  <TextInput
                    style={styles.input}
                    value={customization.buttonFontSize?.toString() || '16'}
                    onChangeText={(size) =>
                      setCustomization({
                        ...customization,
                        buttonFontSize: parseInt(size) || 16,
                      })
                    }
                    keyboardType="numeric"
                    placeholder="16"
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Font Weight</Text>
                  <View style={styles.optionRow}>
                    {['normal', '600', 'bold', '700'].map((weight) => (
                      <TouchableOpacity
                        key={weight}
                        style={[
                          styles.optionButton,
                          customization.buttonFontWeight === weight &&
                            styles.optionButtonSelected,
                        ]}
                        onPress={() =>
                          setCustomization({
                            ...customization,
                            buttonFontWeight: weight as any,
                          })
                        }
                      >
                        <Text
                          style={[
                            styles.optionButtonText,
                            customization.buttonFontWeight === weight &&
                              styles.optionButtonTextSelected,
                          ]}
                        >
                          {weight}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Padding (Horizontal)</Text>
                  <TextInput
                    style={styles.input}
                    value={customization.buttonPadding?.horizontal?.toString() || '24'}
                    onChangeText={(padding) =>
                      setCustomization({
                        ...customization,
                        buttonPadding: {
                          ...customization.buttonPadding,
                          horizontal: parseInt(padding) || 24,
                          vertical: customization.buttonPadding?.vertical || 12,
                        },
                      })
                    }
                    keyboardType="numeric"
                    placeholder="24"
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </View>

                <View style={styles.inputGroup}>
                  <Text style={styles.label}>Padding (Vertical)</Text>
                  <TextInput
                    style={styles.input}
                    value={customization.buttonPadding?.vertical?.toString() || '12'}
                    onChangeText={(padding) =>
                      setCustomization({
                        ...customization,
                        buttonPadding: {
                          ...customization.buttonPadding,
                          horizontal: customization.buttonPadding?.horizontal || 24,
                          vertical: parseInt(padding) || 12,
                        },
                      })
                    }
                    keyboardType="numeric"
                    placeholder="12"
                    placeholderTextColor={theme.colors.textSecondary}
                  />
                </View>
              </View>

              {/* Shadow Settings */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Shadow</Text>
                
                <TouchableOpacity
                  style={styles.toggleRow}
                  onPress={() =>
                    setCustomization({
                      ...customization,
                      buttonShadow: {
                        ...customization.buttonShadow,
                        enabled: !customization.buttonShadow?.enabled,
                      },
                    })
                  }
                >
                  <Text style={styles.label}>Enable Shadow</Text>
                  <Ionicons
                    name={
                      customization.buttonShadow?.enabled
                        ? 'checkbox'
                        : 'square-outline'
                    }
                    size={24}
                    color={theme.colors.primary}
                  />
                </TouchableOpacity>

                {customization.buttonShadow?.enabled && (
                  <>
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Shadow Color</Text>
                      <View style={styles.colorInputRow}>
                        <TextInput
                          style={[styles.input, styles.colorInput]}
                          value={customization.buttonShadow?.color || '#000000'}
                          onChangeText={(color) =>
                            setCustomization({
                              ...customization,
                              buttonShadow: {
                                ...customization.buttonShadow,
                                color,
                              },
                            })
                          }
                          placeholder="#000000"
                          placeholderTextColor={theme.colors.textSecondary}
                        />
                        <View
                          style={[
                            styles.colorPreview,
                            { backgroundColor: customization.buttonShadow?.color || '#000000' },
                          ]}
                        />
                      </View>
                    </View>
                  </>
                )}
              </View>

              {/* 24-Hour Timer Settings */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>24-Hour Timer</Text>
                <Text style={styles.sectionSubtitle}>
                  Timer display doesn't interfere with on-chain countdown
                </Text>
                
                <TouchableOpacity
                  style={styles.toggleRow}
                  onPress={() =>
                    setCustomization({
                      ...customization,
                      showTimer: !customization.showTimer,
                    })
                  }
                >
                  <Text style={styles.label}>Show Timer</Text>
                  <Ionicons
                    name={customization.showTimer ? 'checkbox' : 'square-outline'}
                    size={24}
                    color={theme.colors.primary}
                  />
                </TouchableOpacity>

                {customization.showTimer && (
                  <>
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Timer Position</Text>
                      <View style={styles.optionRow}>
                        {['top', 'bottom', 'left', 'right'].map((pos) => (
                          <TouchableOpacity
                            key={pos}
                            style={[
                              styles.optionButton,
                              customization.timerPosition === pos && styles.optionButtonSelected,
                            ]}
                            onPress={() =>
                              setCustomization({
                                ...customization,
                                timerPosition: pos as any,
                              })
                            }
                          >
                            <Text
                              style={[
                                styles.optionButtonText,
                                customization.timerPosition === pos && styles.optionButtonTextSelected,
                              ]}
                            >
                              {pos}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>

                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Timer Format</Text>
                      <View style={styles.optionRow}>
                        {['compact', 'full'].map((format) => (
                          <TouchableOpacity
                            key={format}
                            style={[
                              styles.optionButton,
                              customization.timerFormat === format && styles.optionButtonSelected,
                            ]}
                            onPress={() =>
                              setCustomization({
                                ...customization,
                                timerFormat: format as any,
                              })
                            }
                          >
                            <Text
                              style={[
                                styles.optionButtonText,
                                customization.timerFormat === format && styles.optionButtonTextSelected,
                              ]}
                            >
                              {format}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  </>
                )}
              </View>

              {/* Animation Settings */}
              <View style={styles.section}>
                <Text style={styles.sectionTitle}>Animation</Text>
                
                <TouchableOpacity
                  style={styles.toggleRow}
                  onPress={() =>
                    setCustomization({
                      ...customization,
                      buttonAnimation: {
                        ...customization.buttonAnimation,
                        enabled: !customization.buttonAnimation?.enabled,
                      },
                    })
                  }
                >
                  <Text style={styles.label}>Enable Animation</Text>
                  <Ionicons
                    name={
                      customization.buttonAnimation?.enabled
                        ? 'checkbox'
                        : 'square-outline'
                    }
                    size={24}
                    color={theme.colors.primary}
                  />
                </TouchableOpacity>

                {customization.buttonAnimation?.enabled && (
                  <>
                    <View style={styles.inputGroup}>
                      <Text style={styles.label}>Animation Type</Text>
                      <View style={styles.optionRow}>
                        {['pulse', 'glow', 'rotate', 'none'].map((type) => (
                          <TouchableOpacity
                            key={type}
                            style={[
                              styles.optionButton,
                              customization.buttonAnimation?.type === type &&
                                styles.optionButtonSelected,
                            ]}
                            onPress={() =>
                              setCustomization({
                                ...customization,
                                buttonAnimation: {
                                  ...customization.buttonAnimation,
                                  type: type as any,
                                },
                              })
                            }
                          >
                            <Text
                              style={[
                                styles.optionButtonText,
                                customization.buttonAnimation?.type === type &&
                                  styles.optionButtonTextSelected,
                              ]}
                            >
                              {type}
                            </Text>
                          </TouchableOpacity>
                        ))}
                      </View>
                    </View>
                  </>
                )}
              </View>
            </>
          )}

          {/* Reset Button */}
          <TouchableOpacity style={styles.resetButton} onPress={handleReset}>
            <Ionicons name="refresh" size={20} color={theme.colors.error} />
            <Text style={styles.resetButtonText}>Reset to Default</Text>
          </TouchableOpacity>
        </ScrollView>
      </View>
    </Modal>
  );
};

const createStyles = (theme: any) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: theme.colors.background,
    },
    header: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      padding: 16,
      borderBottomWidth: 1,
      borderBottomColor: theme.colors.border,
    },
    headerTitle: {
      fontSize: 18,
      fontWeight: '700',
      color: theme.colors.text,
    },
    saveButton: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.primary,
    },
    content: {
      flex: 1,
      padding: 16,
    },
    previewSection: {
      marginBottom: 24,
      padding: 16,
      backgroundColor: theme.colors.surface,
      borderRadius: 12,
    },
  previewContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 24,
  },
  previewButtonWrapper: {
    position: 'relative',
    alignItems: 'center',
    justifyContent: 'center',
  },
  previewButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    elevation: 4,
  },
  previewButtonText: {
    fontWeight: '600',
  },
  iconImage: {
    width: 20,
    height: 20,
  },
  symbolText: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  timerBadge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    zIndex: 10,
  },
  timerText: {
    fontSize: 10,
    color: '#FFFFFF',
    fontWeight: '600',
  },
  section: {
    marginBottom: 24,
  },
  sectionSubtitle: {
    fontSize: 12,
    color: theme.colors.textSecondary,
    marginBottom: 12,
  },
    sectionTitle: {
      fontSize: 16,
      fontWeight: '700',
      color: theme.colors.text,
      marginBottom: 12,
    },
    inputGroup: {
      marginBottom: 16,
    },
    label: {
      fontSize: 14,
      fontWeight: '600',
      color: theme.colors.text,
      marginBottom: 8,
    },
    input: {
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
      borderRadius: 8,
      padding: 12,
      fontSize: 14,
      color: theme.colors.text,
    },
    colorInputRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 12,
    },
    colorInput: {
      flex: 1,
    },
    colorPreview: {
      width: 40,
      height: 40,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    optionRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: 8,
    },
    optionButton: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: 8,
      backgroundColor: theme.colors.surface,
      borderWidth: 1,
      borderColor: theme.colors.border,
    },
    optionButtonSelected: {
      backgroundColor: theme.colors.primary,
      borderColor: theme.colors.primary,
    },
    optionButtonText: {
      fontSize: 14,
      color: theme.colors.text,
    },
    optionButtonTextSelected: {
      color: '#FFFFFF',
    },
    toggleRow: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingVertical: 12,
    },
    resetButton: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 8,
      padding: 16,
      backgroundColor: theme.colors.surface,
      borderRadius: 8,
      marginTop: 24,
      marginBottom: 32,
    },
    resetButtonText: {
      fontSize: 16,
      fontWeight: '600',
      color: theme.colors.error,
    },
  });

export default QueueButtonCustomizationEditor;

