/**
 * Danger Zone Widget Wrapper
 * Wraps danger zone components in custom widget screens
 * Requires password or credentials tailored to each wallet
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Modal,
  TextInput,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/UnifiedAuthContext';
import CustomWidgetDangerZoneService from '../../services/CustomWidgetDangerZoneService';
import { Widget } from '../../types/customPages';
import WidgetFactory from './WidgetFactory';

interface DangerZoneWidgetWrapperProps {
  widget: Widget;
  pageId: string;
  onAccessGranted?: () => void;
  onAccessDenied?: () => void;
}

const DangerZoneWidgetWrapper: React.FC<DangerZoneWidgetWrapperProps> = ({
  widget,
  pageId,
  onAccessGranted,
  onAccessDenied,
}) => {
  const { theme } = useTheme();
  const { user } = useAuth();
  const [showCredentialModal, setShowCredentialModal] = useState(false);
  const [password, setPassword] = useState('');
  const [pin, setPin] = useState('');
  const [isVerifying, setIsVerifying] = useState(false);
  const [accessGranted, setAccessGranted] = useState(false);

  const handleRequestAccess = async () => {
    if (!user?.userId) {
      Alert.alert('Error', 'User not authenticated');
      return;
    }

    // Get danger zone widget config
    const dangerZoneWidgets = CustomWidgetDangerZoneService.getDangerZoneWidgets(pageId);
    const dangerZoneWidget = dangerZoneWidgets.find((dw) => dw.widgetId === widget.id);

    if (!dangerZoneWidget) {
      // No danger zone restrictions, grant access
      setAccessGranted(true);
      onAccessGranted?.();
      return;
    }

    // Check if credentials required
    if (dangerZoneWidget.requiresPassword || dangerZoneWidget.requiresCredentials) {
      setShowCredentialModal(true);
    } else {
      // No credentials required, verify wallet access
      const result = await CustomWidgetDangerZoneService.verifyDangerZoneAccess({
        userId: user.userId,
        pageId,
        widgetId: widget.id,
      });

      if (result.success) {
        setAccessGranted(true);
        onAccessGranted?.();
      } else {
        Alert.alert('Access Denied', result.error || 'You do not have access to this widget');
        onAccessDenied?.();
      }
    }
  };

  const handleVerifyCredentials = async () => {
    if (!user?.userId) return;

    setIsVerifying(true);
    try {
      const dangerZoneWidgets = CustomWidgetDangerZoneService.getDangerZoneWidgets(pageId);
      const dangerZoneWidget = dangerZoneWidgets.find((dw) => dw.widgetId === widget.id);

      if (!dangerZoneWidget) {
        setAccessGranted(true);
        onAccessGranted?.();
        return;
      }

      const result = await CustomWidgetDangerZoneService.verifyDangerZoneAccess({
        userId: user.userId,
        pageId,
        widgetId: widget.id,
        password: password || undefined,
        pin: pin || undefined,
      });

      if (result.success) {
        setAccessGranted(true);
        setShowCredentialModal(false);
        setPassword('');
        setPin('');
        onAccessGranted?.();
      } else {
        Alert.alert('Access Denied', result.error || 'Invalid credentials');
        onAccessDenied?.();
      }
    } catch (error) {
      console.error('Error verifying credentials:', error);
      Alert.alert('Error', 'Failed to verify credentials');
    } finally {
      setIsVerifying(false);
    }
  };

  // If access granted, show widget
  if (accessGranted) {
    return <WidgetFactory widget={widget} />;
  }

  // Show access request button
  return (
    <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
      <View style={styles.lockIconContainer}>
        <Ionicons name="lock-closed" size={48} color="#EF4444" />
      </View>
      <Text style={[styles.title, { color: theme.colors.text }]}>
        Danger Zone Widget
      </Text>
      <Text style={[styles.description, { color: theme.colors.textSecondary }]}>
        This widget contains danger zone settings that only affect this Custom group or page directly.
      </Text>
      <TouchableOpacity
        style={[styles.accessButton, { backgroundColor: '#EF4444' }]}
        onPress={handleRequestAccess}
      >
        <Ionicons name="lock-open" size={20} color="#fff" />
        <Text style={styles.accessButtonText}>Request Access</Text>
      </TouchableOpacity>

      {/* Credential Modal */}
      <Modal
        visible={showCredentialModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowCredentialModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { backgroundColor: theme.colors.background }]}>
            <Text style={[styles.modalTitle, { color: theme.colors.text }]}>
              Enter Credentials
            </Text>
            <Text style={[styles.modalDescription, { color: theme.colors.textSecondary }]}>
              This widget requires authentication to access.
            </Text>

            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
              secureTextEntry
              placeholder="Password"
              placeholderTextColor={theme.colors.textSecondary}
              value={password}
              onChangeText={setPassword}
              autoFocus
            />

            <TextInput
              style={[styles.input, { backgroundColor: theme.colors.surface, color: theme.colors.text }]}
              secureTextEntry
              placeholder="PIN (optional)"
              placeholderTextColor={theme.colors.textSecondary}
              value={pin}
              onChangeText={setPin}
              keyboardType="numeric"
            />

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: theme.colors.surface }]}
                onPress={() => {
                  setShowCredentialModal(false);
                  setPassword('');
                  setPin('');
                }}
              >
                <Text style={{ color: theme.colors.text }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, { backgroundColor: '#EF4444' }]}
                onPress={handleVerifyCredentials}
                disabled={isVerifying}
              >
                <Text style={{ color: '#fff' }}>
                  {isVerifying ? 'Verifying...' : 'Verify'}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 200,
  },
  lockIconContainer: {
    marginBottom: 16,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 8,
  },
  description: {
    fontSize: 14,
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 20,
  },
  accessButton: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    borderRadius: 8,
    gap: 8,
  },
  accessButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '80%',
    padding: 20,
    borderRadius: 12,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: '600',
    marginBottom: 8,
  },
  modalDescription: {
    fontSize: 14,
    marginBottom: 20,
  },
  input: {
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
    fontSize: 16,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
    marginTop: 20,
  },
  modalButton: {
    padding: 12,
    borderRadius: 8,
    minWidth: 80,
    alignItems: 'center',
  },
});

export default DangerZoneWidgetWrapper;

