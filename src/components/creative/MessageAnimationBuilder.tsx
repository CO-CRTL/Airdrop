import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
  Modal,
  Alert,
  Switch,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import * as Audio from 'expo-av';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import MessageAnimationService, { MessageAnimation, MessageAnimationType } from '../../services/MessageAnimationService';

interface MessageAnimationBuilderProps {
  visible: boolean;
  onClose: () => void;
  onSave?: (animation: MessageAnimation) => void;
  editingAnimation?: MessageAnimation | null;
}

const MessageAnimationBuilder: React.FC<MessageAnimationBuilderProps> = ({
  visible,
  onClose,
  onSave,
  editingAnimation,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const animationService = MessageAnimationService.getInstance();

  const [name, setName] = useState('');
  const [animationType, setAnimationType] = useState<MessageAnimationType>('custom');
  const [shared, setShared] = useState(false);
  const [soundUri, setSoundUri] = useState<string | undefined>();
  const [soundName, setSoundName] = useState('');
  const [animationConfig, setAnimationConfig] = useState({
    duration: 500,
    scale: 1,
    opacity: 1,
    translateY: 0,
    translateX: 0,
    rotation: 0,
    confetti: false,
    particles: 50,
    colors: ['#FFD700', '#FF6B6B', '#4ECDC4'],
  });

  useEffect(() => {
    if (editingAnimation) {
      setName(editingAnimation.name);
      setAnimationType(editingAnimation.type);
      setShared(editingAnimation.shared);
      setSoundUri(editingAnimation.soundUri);
      setSoundName(editingAnimation.soundName || '');
      setAnimationConfig(editingAnimation.animationConfig);
    } else {
      resetForm();
    }
  }, [editingAnimation, visible]);

  const resetForm = () => {
    setName('');
    setAnimationType('custom');
    setShared(false);
    setSoundUri(undefined);
    setSoundName('');
    setAnimationConfig({
      duration: 500,
      scale: 1,
      opacity: 1,
      translateY: 0,
      translateX: 0,
      rotation: 0,
      confetti: false,
      particles: 50,
      colors: ['#FFD700', '#FF6B6B', '#4ECDC4'],
    });
  };

  const handlePickSound = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets[0]) {
        setSoundUri(result.assets[0].uri);
        setSoundName(result.assets[0].name || 'Custom Sound');
      }
    } catch (error) {
      console.error('Error picking sound:', error);
      Alert.alert('Error', 'Failed to pick sound file');
    }
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert('Error', 'Please enter an animation name');
      return;
    }

    if (!user?.userId) {
      Alert.alert('Error', 'You must be logged in to save animations');
      return;
    }

    try {
      const animation: Omit<MessageAnimation, 'id' | 'createdAt'> = {
        name: name.trim(),
        type: animationType,
        animationConfig,
        soundUri,
        soundName: soundName || undefined,
        isCustom: true,
        userId: user.userId,
        shared,
      };

      if (editingAnimation) {
        await animationService.updateAnimation(user.userId, editingAnimation.id, animation);
        Alert.alert('Success', 'Animation updated!');
      } else {
        const saved = await animationService.saveAnimation(user.userId, animation);
        Alert.alert('Success', 'Animation saved!');
        onSave?.(saved);
      }

      onClose();
      resetForm();
    } catch (error) {
      console.error('Error saving animation:', error);
      Alert.alert('Error', 'Failed to save animation');
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent>
      <View style={styles.modalOverlay}>
        <View style={[styles.modalContent, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.header}>
            <Text style={[styles.title, { color: theme.colors.text }]}>
              {editingAnimation ? 'Edit Animation' : 'Create Message Animation'}
            </Text>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={24} color={theme.colors.text} />
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.content}>
            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Animation Name</Text>
              <TextInput
                style={[styles.input, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
                value={name}
                onChangeText={setName}
                placeholder="e.g., My Custom Animation"
                placeholderTextColor={theme.colors.textSecondary}
              />
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Animation Type</Text>
              <View style={styles.typeGrid}>
                {(['echo', 'slam', 'sound', 'reveal', 'feather', 'custom'] as MessageAnimationType[]).map((type) => (
                  <TouchableOpacity
                    key={type}
                    style={[
                      styles.typeButton,
                      {
                        backgroundColor: animationType === type ? theme.colors.primary : theme.colors.background,
                        borderColor: theme.colors.border,
                      },
                    ]}
                    onPress={() => setAnimationType(type)}
                  >
                    <Text style={[
                      styles.typeButtonText,
                      { color: animationType === type ? theme.colors.background : theme.colors.text },
                    ]}>
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Animation Settings</Text>
              
              <View style={styles.configRow}>
                <Text style={[styles.configLabel, { color: theme.colors.textSecondary }]}>Duration (ms)</Text>
                <TextInput
                  style={[styles.configInput, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
                  value={animationConfig.duration?.toString() || ''}
                  onChangeText={(text) => setAnimationConfig({ ...animationConfig, duration: parseInt(text) || 500 })}
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.configRow}>
                <Text style={[styles.configLabel, { color: theme.colors.textSecondary }]}>Scale</Text>
                <TextInput
                  style={[styles.configInput, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
                  value={animationConfig.scale?.toString() || ''}
                  onChangeText={(text) => setAnimationConfig({ ...animationConfig, scale: parseFloat(text) || 1 })}
                  keyboardType="decimal-pad"
                />
              </View>

              {animationType === 'echo' && (
                <>
                  <View style={styles.configRow}>
                    <Text style={[styles.configLabel, { color: theme.colors.textSecondary }]}>Confetti Particles</Text>
                    <TextInput
                      style={[styles.configInput, { backgroundColor: theme.colors.background, color: theme.colors.text, borderColor: theme.colors.border }]}
                      value={animationConfig.particles?.toString() || ''}
                      onChangeText={(text) => setAnimationConfig({ ...animationConfig, particles: parseInt(text) || 50 })}
                      keyboardType="numeric"
                    />
                  </View>
                  <View style={styles.switchRow}>
                    <Text style={[styles.configLabel, { color: theme.colors.textSecondary }]}>Enable Confetti</Text>
                    <Switch
                      value={animationConfig.confetti || false}
                      onValueChange={(value) => setAnimationConfig({ ...animationConfig, confetti: value })}
                      trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
                    />
                  </View>
                </>
              )}
            </View>

            <View style={styles.inputGroup}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Sound (Optional)</Text>
              <TouchableOpacity
                style={[styles.soundButton, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
                onPress={handlePickSound}
              >
                <Ionicons name="musical-notes" size={20} color={theme.colors.primary} />
                <Text style={[styles.soundButtonText, { color: theme.colors.text }]}>
                  {soundName || 'Pick Sound File'}
                </Text>
              </TouchableOpacity>
              {soundUri && (
                <TouchableOpacity
                  style={styles.removeSound}
                  onPress={() => {
                    setSoundUri(undefined);
                    setSoundName('');
                  }}
                >
                  <Ionicons name="close-circle" size={20} color={theme.colors.error} />
                  <Text style={[styles.removeSoundText, { color: theme.colors.error }]}>Remove Sound</Text>
                </TouchableOpacity>
              )}
            </View>

            <View style={styles.switchRow}>
              <Text style={[styles.label, { color: theme.colors.text }]}>Share on Creative Page</Text>
              <Switch
                value={shared}
                onValueChange={setShared}
                trackColor={{ false: theme.colors.border, true: theme.colors.primary }}
              />
            </View>
          </ScrollView>

          <View style={styles.footer}>
            <TouchableOpacity
              style={[styles.cancelButton, { backgroundColor: theme.colors.background, borderColor: theme.colors.border }]}
              onPress={onClose}
            >
              <Text style={[styles.cancelButtonText, { color: theme.colors.text }]}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.saveButton, { backgroundColor: theme.colors.primary }]}
              onPress={handleSave}
            >
              <Text style={[styles.saveButtonText, { color: theme.colors.background }]}>Save</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    paddingBottom: 20,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  content: {
    padding: 20,
  },
  inputGroup: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  typeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  typeButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 8,
    borderWidth: 1,
  },
  typeButtonText: {
    fontSize: 14,
    fontWeight: '500',
  },
  configRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  configLabel: {
    fontSize: 14,
    flex: 1,
  },
  configInput: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    width: 100,
    fontSize: 14,
  },
  switchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  soundButton: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    gap: 8,
  },
  soundButtonText: {
    fontSize: 14,
  },
  removeSound: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 8,
    gap: 4,
  },
  removeSoundText: {
    fontSize: 12,
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
  },
  cancelButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    alignItems: 'center',
  },
  cancelButtonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
});

export default MessageAnimationBuilder;

