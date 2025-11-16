import React, { useState } from 'react';
import { View, Text, StyleSheet, Modal, TouchableOpacity, ScrollView, TextInput, Alert, Platform } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme, OverlayColorPalette } from '../../context/ThemeContext';

interface AdvancedOverlaySettingsProps {
  visible: boolean;
  onClose: () => void;
}

const AdvancedOverlaySettings: React.FC<AdvancedOverlaySettingsProps> = ({ visible, onClose }) => {
  const { theme, overlaySettings, setOverlaySettings, setOverlayColorPalette, themeMode } = useTheme();
  const [customColors, setCustomColors] = useState<string[]>(
    overlaySettings.customColors || ['#3B82F6', '#8B5CF6', '#10B981']
  );
  const [stackPosition, setStackPosition] = useState(overlaySettings.stackPosition);

  // Get color palette based on theme mode
  const getDefaultPalette = (): OverlayColorPalette => {
    if (overlaySettings.colorPalette !== 'custom') {
      return overlaySettings.colorPalette;
    }
    // Map theme modes to color palettes
    switch (themeMode) {
      case 'light':
        return 'blue';
      case 'dark':
        return 'purple';
      case 'pro':
        return 'green';
      default:
        return 'blue';
    }
  };

  const handleColorPaletteChange = (palette: OverlayColorPalette) => {
    setOverlayColorPalette(palette);
    if (palette === 'custom') {
      // Initialize custom colors if not set
      if (!overlaySettings.customColors || overlaySettings.customColors.length === 0) {
        setCustomColors(['#3B82F6', '#8B5CF6', '#10B981']);
      }
    }
  };

  const handleCustomColorChange = (index: number, color: string) => {
    const newColors = [...customColors];
    newColors[index] = color;
    setCustomColors(newColors);
    
    // Update overlay settings with new custom colors
    setOverlaySettings({
      ...overlaySettings,
      customColors: newColors,
    });
  };

  const handleAddCustomColor = () => {
    if (customColors.length < 10) {
      setCustomColors([...customColors, '#000000']);
    } else {
      Alert.alert('Limit Reached', 'Maximum 10 custom colors allowed');
    }
  };

  const handleRemoveCustomColor = (index: number) => {
    if (customColors.length > 1) {
      const newColors = customColors.filter((_, i) => i !== index);
      setCustomColors(newColors);
      setOverlaySettings({
        ...overlaySettings,
        customColors: newColors,
      });
    } else {
      Alert.alert('Minimum Required', 'At least one color is required');
    }
  };

  const handleStackPositionChange = (position: number) => {
    setStackPosition(position);
    setOverlaySettings({
      ...overlaySettings,
      stackPosition: position,
    });
  };

  // Only show on iOS
  if (Platform.OS !== 'ios') {
    return null;
  }

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.modalHeader}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Advanced Overlay Settings
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.scrollView}>
            {/* Color Palette Selection */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Color Palette
              </Text>
              <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
                Choose a color palette for your overlay. Custom mode allows you to design your own.
              </Text>
              
              <View style={styles.optionsGrid}>
                <TouchableOpacity
                  style={[
                    styles.paletteOption,
                    { backgroundColor: theme.colors.card, borderColor: theme.colors.border },
                    overlaySettings.colorPalette === 'blue' && styles.paletteOptionActive,
                  ]}
                  onPress={() => handleColorPaletteChange('blue')}
                >
                  <View style={[styles.colorPreview, { backgroundColor: '#3B82F6' }]} />
                  <Text style={[styles.paletteOptionText, { color: theme.colors.text }]}>
                    Blue (Light)
                  </Text>
                  {overlaySettings.colorPalette === 'blue' && (
                    <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.paletteOption,
                    { backgroundColor: theme.colors.card, borderColor: theme.colors.border },
                    overlaySettings.colorPalette === 'purple' && styles.paletteOptionActive,
                  ]}
                  onPress={() => handleColorPaletteChange('purple')}
                >
                  <View style={[styles.colorPreview, { backgroundColor: '#8B5CF6' }]} />
                  <Text style={[styles.paletteOptionText, { color: theme.colors.text }]}>
                    Purple (Dark)
                  </Text>
                  {overlaySettings.colorPalette === 'purple' && (
                    <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.paletteOption,
                    { backgroundColor: theme.colors.card, borderColor: theme.colors.border },
                    overlaySettings.colorPalette === 'green' && styles.paletteOptionActive,
                  ]}
                  onPress={() => handleColorPaletteChange('green')}
                >
                  <View style={[styles.colorPreview, { backgroundColor: '#10B981' }]} />
                  <Text style={[styles.paletteOptionText, { color: theme.colors.text }]}>
                    Green (Pro)
                  </Text>
                  {overlaySettings.colorPalette === 'green' && (
                    <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                  )}
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.paletteOption,
                    { backgroundColor: theme.colors.card, borderColor: theme.colors.border },
                    overlaySettings.colorPalette === 'custom' && styles.paletteOptionActive,
                  ]}
                  onPress={() => handleColorPaletteChange('custom')}
                >
                  <View style={styles.customColorPreview}>
                    {customColors.slice(0, 3).map((color, index) => (
                      <View
                        key={index}
                        style={[styles.colorDot, { backgroundColor: color }]}
                      />
                    ))}
                  </View>
                  <Text style={[styles.paletteOptionText, { color: theme.colors.text }]}>
                    Custom
                  </Text>
                  {overlaySettings.colorPalette === 'custom' && (
                    <Ionicons name="checkmark-circle" size={20} color="#10B981" />
                  )}
                </TouchableOpacity>
              </View>
            </View>

            {/* Custom Colors Editor */}
            {overlaySettings.colorPalette === 'custom' && (
              <View style={styles.section}>
                <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                  Custom Colors
                </Text>
                <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
                  Design your custom color palette. Enter hex color codes (e.g., #3B82F6).
                </Text>
                
                {customColors.map((color, index) => (
                  <View key={index} style={styles.customColorRow}>
                    <View style={[styles.colorPreview, { backgroundColor: color }]} />
                    <TextInput
                      style={[
                        styles.colorInput,
                        {
                          backgroundColor: theme.colors.input,
                          color: theme.colors.inputText,
                          borderColor: theme.colors.border,
                        },
                      ]}
                      value={color}
                      onChangeText={(text) => handleCustomColorChange(index, text)}
                      placeholder="#000000"
                      placeholderTextColor={theme.colors.placeholder}
                    />
                    <TouchableOpacity
                      onPress={() => handleRemoveCustomColor(index)}
                      style={styles.removeButton}
                    >
                      <Ionicons name="trash-outline" size={20} color={theme.colors.error} />
                    </TouchableOpacity>
                  </View>
                ))}
                
                <TouchableOpacity
                  style={[styles.addButton, { backgroundColor: theme.colors.primary }]}
                  onPress={handleAddCustomColor}
                >
                  <Ionicons name="add" size={20} color="#FFFFFF" />
                  <Text style={styles.addButtonText}>Add Color</Text>
                </TouchableOpacity>
              </View>
            )}

            {/* Stack Position */}
            <View style={styles.section}>
              <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
                Overlay Stack Position
              </Text>
              <Text style={[styles.sectionDescription, { color: theme.colors.textSecondary }]}>
                Control where the overlay appears in the display stack. Lower numbers appear behind content, higher numbers appear on top.
              </Text>
              
              <View style={styles.stackPositionControls}>
                <TouchableOpacity
                  style={[
                    styles.stackButton,
                    { backgroundColor: theme.colors.card, borderColor: theme.colors.border },
                    stackPosition === 0 && styles.stackButtonActive,
                  ]}
                  onPress={() => handleStackPositionChange(0)}
                >
                  <Text style={[styles.stackButtonText, { color: theme.colors.text }]}>Bottom (0)</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[
                    styles.stackButton,
                    { backgroundColor: theme.colors.card, borderColor: theme.colors.border },
                    stackPosition === 1 && styles.stackButtonActive,
                  ]}
                  onPress={() => handleStackPositionChange(1)}
                >
                  <Text style={[styles.stackButtonText, { color: theme.colors.text }]}>Middle (1)</Text>
                </TouchableOpacity>
                
                <TouchableOpacity
                  style={[
                    styles.stackButton,
                    { backgroundColor: theme.colors.card, borderColor: theme.colors.border },
                    stackPosition === 2 && styles.stackButtonActive,
                  ]}
                  onPress={() => handleStackPositionChange(2)}
                >
                  <Text style={[styles.stackButtonText, { color: theme.colors.text }]}>Top (2)</Text>
                </TouchableOpacity>
              </View>
            </View>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: 20,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
  },
  scrollView: {
    flex: 1,
  },
  section: {
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E2E8F0',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    marginBottom: 16,
    lineHeight: 20,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  paletteOption: {
    flex: 1,
    minWidth: '45%',
    padding: 16,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: 'center',
    gap: 8,
  },
  paletteOptionActive: {
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  colorPreview: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: 2,
    borderColor: '#E2E8F0',
  },
  customColorPreview: {
    flexDirection: 'row',
    gap: 4,
  },
  colorDot: {
    width: 12,
    height: 12,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  paletteOptionText: {
    fontSize: 14,
    fontWeight: '500',
    textAlign: 'center',
  },
  customColorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  colorInput: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    fontSize: 14,
  },
  removeButton: {
    padding: 8,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
    marginTop: 8,
  },
  addButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  stackPositionControls: {
    flexDirection: 'row',
    gap: 12,
  },
  stackButton: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    borderWidth: 2,
    alignItems: 'center',
  },
  stackButtonActive: {
    borderColor: '#10B981',
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
  },
  stackButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
});

export default AdvancedOverlaySettings;

