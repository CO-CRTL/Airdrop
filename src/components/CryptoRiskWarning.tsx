/**
 * Crypto Risk Warning Component
 * Displays cryptocurrency risks and AS IS disclaimer
 * Required for compliance - users must acknowledge risks
 */

import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Modal,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { CRYPTO_RISK_WARNING, SERVICE_DISCLAIMER } from '../constants/serviceDisclaimer';

interface CryptoRiskWarningProps {
  visible: boolean;
  onAcknowledge: () => void;
  onDismiss?: () => void;
  required?: boolean; // If true, user must acknowledge to proceed
}

const CryptoRiskWarning: React.FC<CryptoRiskWarningProps> = ({
  visible,
  onAcknowledge,
  onDismiss,
  required = true,
}) => {
  const { theme } = useTheme();
  const [acknowledged, setAcknowledged] = useState(false);
  const [showFullText, setShowFullText] = useState(false);

  const handleAcknowledge = () => {
    if (!required || acknowledged) {
      setAcknowledged(false);
      onAcknowledge();
    }
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={required ? undefined : onDismiss}
    >
      <View style={styles.overlay}>
        <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
          <View style={styles.header}>
            <Ionicons name="warning" size={32} color="#FF6B6B" />
            <Text style={[styles.title, { color: theme.colors.text }]}>
              Cryptocurrency Risk Warning
            </Text>
          </View>

          <ScrollView style={styles.content} showsVerticalScrollIndicator>
            <View style={[styles.disclaimerBox, { backgroundColor: theme.colors.background }]}>
              <Text style={[styles.disclaimerText, { color: theme.colors.text }]}>
                {SERVICE_DISCLAIMER}
              </Text>
            </View>

            <Text style={[styles.sectionTitle, { color: theme.colors.text }]}>
              Key Risks:
            </Text>

            <View style={styles.risksList}>
              <RiskItem
                icon="trending-down"
                title="Volatility Risk"
                description="Prices can fluctuate dramatically. You may lose your investment."
                theme={theme}
              />
              <RiskItem
                icon="shield-outline"
                title="Security Risk"
                description="Private keys lost or stolen cannot be recovered. You are solely responsible."
                theme={theme}
              />
              <RiskItem
                icon="link-outline"
                title="Technical Risk"
                description="Blockchain networks may experience delays or failures. Transactions are irreversible."
                theme={theme}
              />
              <RiskItem
                icon="people-outline"
                title="Third-Party Risk"
                description="Partner providers have their own terms and risks. We do not control them."
                theme={theme}
              />
              <RiskItem
                icon="document-text-outline"
                title="Regulatory Risk"
                description="Regulations vary by jurisdiction and may change. You must comply with local laws."
                theme={theme}
              />
            </View>

            {showFullText && (
              <View style={[styles.fullTextContainer, { backgroundColor: theme.colors.background }]}>
                <Text style={[styles.fullText, { color: theme.colors.text }]}>
                  {CRYPTO_RISK_WARNING}
                </Text>
              </View>
            )}

            <TouchableOpacity
              style={styles.showMoreButton}
              onPress={() => setShowFullText(!showFullText)}
            >
              <Text style={[styles.showMoreText, { color: theme.colors.primary }]}>
                {showFullText ? 'Show Less' : 'Show Full Risk Warning'}
              </Text>
              <Ionicons
                name={showFullText ? 'chevron-up' : 'chevron-down'}
                size={20}
                color={theme.colors.primary}
              />
            </TouchableOpacity>

            <View style={styles.acknowledgment}>
              <TouchableOpacity
                style={[
                  styles.checkbox,
                  acknowledged && styles.checkboxChecked,
                  { borderColor: theme.colors.primary },
                ]}
                onPress={() => setAcknowledged(!acknowledged)}
              >
                {acknowledged && (
                  <Ionicons name="checkmark" size={20} color="#fff" />
                )}
              </TouchableOpacity>
              <Text style={[styles.acknowledgmentText, { color: theme.colors.text }]}>
                I understand the risks and acknowledge that I use this service at my own risk.
                This platform does not store my data - all processing occurs with partner providers.
              </Text>
            </View>
          </ScrollView>

          <View style={styles.footer}>
            {!required && onDismiss && (
              <TouchableOpacity
                style={[styles.button, styles.cancelButton, { backgroundColor: theme.colors.surface }]}
                onPress={onDismiss}
              >
                <Text style={[styles.buttonText, { color: theme.colors.text }]}>Cancel</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity
              style={[
                styles.button,
                styles.acknowledgeButton,
                { backgroundColor: theme.colors.primary },
                (!acknowledged && required) && styles.buttonDisabled,
              ]}
              onPress={handleAcknowledge}
              disabled={required && !acknowledged}
            >
              <Text style={styles.buttonTextWhite}>Acknowledge & Continue</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </Modal>
  );
};

interface RiskItemProps {
  icon: string;
  title: string;
  description: string;
  theme: any;
}

const RiskItem: React.FC<RiskItemProps> = ({ icon, title, description, theme }) => (
  <View style={[styles.riskItem, { backgroundColor: theme.colors.background }]}>
    <Ionicons name={icon as any} size={24} color="#FF6B6B" />
    <View style={styles.riskContent}>
      <Text style={[styles.riskTitle, { color: theme.colors.text }]}>{title}</Text>
      <Text style={[styles.riskDescription, { color: theme.colors.textSecondary }]}>
        {description}
      </Text>
    </View>
  </View>
);

const styles = StyleSheet.create({
  overlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  container: {
    width: '90%',
    maxWidth: 600,
    maxHeight: '90%',
    borderRadius: 16,
    padding: 20,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 12,
    textAlign: 'center',
  },
  content: {
    flex: 1,
    maxHeight: 500,
  },
  disclaimerBox: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 20,
    borderLeftWidth: 4,
    borderLeftColor: '#FF6B6B',
  },
  disclaimerText: {
    fontSize: 12,
    lineHeight: 18,
    fontStyle: 'italic',
  },
  sectionTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 12,
  },
  risksList: {
    gap: 12,
    marginBottom: 20,
  },
  riskItem: {
    flexDirection: 'row',
    padding: 12,
    borderRadius: 8,
    gap: 12,
  },
  riskContent: {
    flex: 1,
  },
  riskTitle: {
    fontSize: 14,
    fontWeight: '600',
    marginBottom: 4,
  },
  riskDescription: {
    fontSize: 12,
    lineHeight: 16,
  },
  fullTextContainer: {
    padding: 16,
    borderRadius: 8,
    marginBottom: 12,
  },
  fullText: {
    fontSize: 11,
    lineHeight: 16,
    whiteSpace: 'pre-line',
  },
  showMoreButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    gap: 8,
  },
  showMoreText: {
    fontSize: 14,
    fontWeight: '500',
  },
  acknowledgment: {
    flexDirection: 'row',
    gap: 12,
    padding: 16,
    borderRadius: 8,
    backgroundColor: 'rgba(255, 107, 107, 0.1)',
    marginTop: 20,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: '#FF6B6B',
    borderColor: '#FF6B6B',
  },
  acknowledgmentText: {
    flex: 1,
    fontSize: 12,
    lineHeight: 18,
  },
  footer: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 20,
    paddingTop: 20,
    borderTopWidth: 1,
    borderTopColor: 'rgba(0,0,0,0.1)',
  },
  button: {
    flex: 1,
    padding: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  cancelButton: {
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  acknowledgeButton: {
    backgroundColor: '#FF6B6B',
  },
  buttonDisabled: {
    opacity: 0.5,
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
  },
  buttonTextWhite: {
    fontSize: 16,
    fontWeight: '600',
    color: '#fff',
  },
});

export default CryptoRiskWarning;

