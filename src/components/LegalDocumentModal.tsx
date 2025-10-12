import React, { useState, useEffect } from 'react';
import {
  Modal,
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PRIVACY_POLICY, TERMS_OF_SERVICE } from '../constants/legalDocuments';
import LegalDocumentService from '../services/LegalDocumentService';

// Remove Dimensions usage since it's not needed

interface LegalDocumentModalProps {
  visible: boolean;
  onClose: () => void;
  documentType: 'privacy' | 'terms' | 'licensing';
  onAccept?: () => void;
  showAcceptButton?: boolean;
  title?: string;
}

const LegalDocumentModal: React.FC<LegalDocumentModalProps> = ({
  visible,
  onClose,
  documentType,
  onAccept,
  showAcceptButton = false,
  title,
}) => {
  const [hasScrolledToBottom, setHasScrolledToBottom] = useState(false);
  const [documentContent, setDocumentContent] = useState<string>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (visible) {
      loadDocumentContent();
    }
  }, [visible, documentType]);

  const loadDocumentContent = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const service = LegalDocumentService.getInstance();
      const content = await service.getDocument(documentType);
      setDocumentContent(content);
    } catch (err) {
      console.error('Error loading document:', err);
      setError('Failed to load document');
      // Fallback to local content
      setDocumentContent(getLocalDocumentContent());
    } finally {
      setLoading(false);
    }
  };

  const getLocalDocumentContent = () => {
    switch (documentType) {
      case 'privacy':
        return PRIVACY_POLICY;
      case 'terms':
        return TERMS_OF_SERVICE;
      case 'licensing':
        return `Widget and API Licensing Agreement - Cardano Online

Last Updated: January 2025

This Widget and API Licensing Agreement ("Agreement") governs your use of the Cardano Online widgets, APIs, and related services ("Licensed Services") provided by Cardano Online ("CO", "we", "our", or "us"). By accessing, using, or integrating our Licensed Services, you agree to be bound by this Agreement.

1. DEFINITIONS

"Licensed Services" means:
- Cardano Online widgets and embeddable components
- Cardano Online APIs and data services
- Real-time data feeds and market information
- Authentication and user management services
- Reward calculation and distribution services

"Your Application" means any website, mobile application, or software that integrates or uses the Licensed Services.

"API Key" means the unique identifier provided to you for accessing our APIs.

"Data" means any information, content, or materials provided through the Licensed Services.

2. LICENSE GRANT

Subject to the terms and conditions of this Agreement, we grant you a limited, non-exclusive, non-transferable, revocable license to:

- Integrate and use our widgets in your applications
- Access and use our APIs for legitimate business purposes
- Display real-time data and market information
- Implement user authentication and management features
- Process transactions and reward calculations

This license is granted solely for the purpose of enhancing your application's functionality and user experience.

3. PERMITTED USES

You may use the Licensed Services to:

- Display real-time Cardano market data and statistics
- Integrate mining and reward functionality
- Provide user authentication and profile management
- Show wallet connection and transaction capabilities
- Display community statistics and social features
- Implement ticker voting and governance features

Commercial Use:
- You may use the Licensed Services in commercial applications
- You may charge users for access to your application
- You may monetize your application through advertisements or subscriptions
- Revenue sharing may apply as specified in separate agreements

4. RESTRICTIONS AND PROHIBITED USES

You may NOT:

- Reverse engineer, decompile, or disassemble the Licensed Services
- Create derivative works based on our APIs or widgets
- Use the Licensed Services for illegal, fraudulent, or malicious purposes
- Attempt to circumvent rate limits, security measures, or access controls
- Resell, sublicense, or redistribute the Licensed Services without permission
- Use the Licensed Services to compete directly with Cardano Online
- Store or cache data beyond reasonable operational needs
- Use automated tools to access APIs beyond documented limits

Data Restrictions:
- You may not scrape, harvest, or collect data in bulk
- You may not use data for training machine learning models without permission
- You may not redistribute raw data to third parties
- You must respect user privacy and data protection requirements

5. API USAGE AND RATE LIMITS

Rate Limiting:
- API calls are subject to rate limits as specified in our documentation
- Rate limits may vary based on your subscription tier
- Excessive usage may result in temporary or permanent suspension
- You must implement appropriate caching and optimization strategies

API Key Management:
- You are responsible for securing your API keys
- Do not share API keys with unauthorized parties
- Report compromised keys immediately
- Use different keys for different environments (development, staging, production)

6. DATA AND PRIVACY

Data Collection:
- We collect usage analytics and performance metrics
- User data is handled according to our Privacy Policy
- You must implement appropriate data protection measures
- You are responsible for compliance with applicable privacy laws

Data Accuracy:
- We strive to provide accurate and up-to-date information
- Data is provided "as is" without warranties
- You should implement appropriate error handling and validation
- We are not liable for decisions made based on our data

7. INTELLECTUAL PROPERTY

Our Rights:
- We retain all rights, title, and interest in the Licensed Services
- Our trademarks, logos, and branding remain our exclusive property
- You may not use our intellectual property without permission
- Any improvements or modifications to our services remain our property

Your Rights:
- You retain rights to your application and user-generated content
- You may use our APIs and widgets as permitted by this Agreement
- You may create original content and features using our services
- You must respect third-party intellectual property rights

8. PAYMENT AND FEES

Free Tier:
- Basic API access and widgets are provided free of charge
- Free tier includes standard rate limits and basic features
- No payment required for basic integration and usage

Premium Services:
- Advanced features may require paid subscriptions
- Enterprise features may have separate pricing
- Custom integrations may incur additional fees
- Payment terms will be specified in separate agreements

9. WARRANTIES AND DISCLAIMERS

Service Availability:
- We strive to maintain high availability but cannot guarantee 100% uptime
- We are not liable for temporary outages or maintenance windows
- You should implement appropriate fallback mechanisms
- We provide status updates during significant outages

Data Accuracy:
- Data is provided "as is" without warranties
- We do not guarantee the accuracy, completeness, or timeliness of data
- You should implement appropriate validation and error handling
- We are not liable for decisions made based on our data

10. LIMITATION OF LIABILITY

To the maximum extent permitted by law:

- Our total liability to you will not exceed the amount you paid for the Licensed Services in the 12 months preceding the claim
- We are not liable for indirect, incidental, special, or consequential damages
- We are not liable for lost profits, data loss, or business interruption
- We are not liable for third-party actions or content
- We are not liable for blockchain network issues or cryptocurrency losses

11. TERMINATION

Termination by You:
- You may stop using the Licensed Services at any time
- You may terminate this Agreement with 30 days written notice
- You must remove all widgets and API integrations
- You must delete all cached data and API keys

Termination by Us:
- We may terminate this Agreement with 30 days written notice
- We may terminate immediately for material breaches
- We may suspend services for non-payment or violations
- We may terminate for business reasons with 90 days notice

12. GOVERNING LAW AND DISPUTES

Governing Law:
- This Agreement is governed by applicable laws
- Any disputes will be resolved through appropriate legal channels
- We may choose to resolve disputes through arbitration

13. CONTACT INFORMATION

For questions about this Agreement or the Licensed Services:

General Support: support@cardanoonline.app
API Support: api@cardanoonline.app
Legal Matters: legal@cardanoonline.app
Business Inquiries: business@cardanoonline.app

14. ACCEPTANCE

By using the Licensed Services, you acknowledge that:

- You have read and understood this Agreement
- You agree to be bound by all terms and conditions
- You have the authority to enter into this Agreement
- You will comply with all applicable laws and regulations

This Agreement is effective as of the date you first use the Licensed Services and will remain in effect until terminated in accordance with its terms.

---

This Widget and API Licensing Agreement is effective as of January 2025 and governs your use of the Cardano Online Licensed Services.`;
      default:
        return '';
    }
  };

  const getDocumentTitle = () => {
    if (title) return title;
    
    switch (documentType) {
      case 'privacy':
        return 'Privacy Policy';
      case 'terms':
        return 'Terms of Service';
      case 'licensing':
        return 'Widget & API Licensing Agreement';
      default:
        return 'Legal Document';
    }
  };

  const handleScroll = (event: any) => {
    const { contentOffset, contentSize, layoutMeasurement } = event.nativeEvent;
    const isAtBottom = contentOffset.y + layoutMeasurement.height >= contentSize.height - 20;
    setHasScrolledToBottom(isAtBottom);
  };

  const handleAccept = () => {
    if (!hasScrolledToBottom) {
      Alert.alert(
        'Please Read the Document',
        'Please scroll to the bottom of the document before accepting.',
        [{ text: 'OK' }]
      );
      return;
    }
    
    if (onAccept) {
      onAccept();
    }
  };

  const formatContent = (content: string) => {
    return content
      .split('\n')
      .map((line, index) => {
        if (line.trim() === '') return null;
        
        // Format headers
        if (line.match(/^\d+\.\s+[A-Z]/) || line.match(/^[A-Z][A-Z\s]+$/)) {
          return (
            <Text key={index} style={styles.sectionHeader}>
              {line}
            </Text>
          );
        }
        
        // Format bullet points
        if (line.startsWith('- ') || line.startsWith('• ')) {
          return (
            <Text key={index} style={styles.bulletPoint}>
              {line}
            </Text>
          );
        }
        
        // Format sub-bullets
        if (line.startsWith('  - ') || line.startsWith('  • ')) {
          return (
            <Text key={index} style={styles.subBulletPoint}>
              {line}
            </Text>
          );
        }
        
        // Regular text
        return (
          <Text key={index} style={styles.paragraph}>
            {line}
          </Text>
        );
      })
      .filter(Boolean);
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <View style={styles.container}>
        <View style={styles.header}>
          <Text style={styles.title}>{getDocumentTitle()}</Text>
          <TouchableOpacity onPress={onClose} style={styles.closeButton}>
            <Ionicons name="close" size={24} color="#6B7280" />
          </TouchableOpacity>
        </View>

        <ScrollView
          style={styles.content}
          onScroll={handleScroll}
          scrollEventThrottle={16}
          showsVerticalScrollIndicator={true}
        >
          <View style={styles.documentContent}>
            {loading ? (
              <View style={styles.loadingContainer}>
                <ActivityIndicator size="large" color="#3B82F6" />
                <Text style={styles.loadingText}>Loading document...</Text>
              </View>
            ) : error ? (
              <View style={styles.errorContainer}>
                <Ionicons name="warning" size={48} color="#EF4444" />
                <Text style={styles.errorText}>{error}</Text>
                <TouchableOpacity 
                  style={styles.retryButton}
                  onPress={loadDocumentContent}
                >
                  <Text style={styles.retryButtonText}>Retry</Text>
                </TouchableOpacity>
              </View>
            ) : (
              formatContent(documentContent)
            )}
          </View>
        </ScrollView>

        {showAcceptButton && (
          <View style={styles.footer}>
            <View style={styles.acceptanceBox}>
              <Ionicons 
                name={hasScrolledToBottom ? "checkmark-circle" : "information-circle"} 
                size={20} 
                color={hasScrolledToBottom ? "#10B981" : "#6B7280"} 
              />
              <Text style={[
                styles.acceptanceText,
                hasScrolledToBottom && styles.acceptanceTextActive
              ]}>
                {hasScrolledToBottom 
                  ? "I have read and agree to the terms" 
                  : "Please scroll to the bottom to accept"
                }
              </Text>
            </View>
            
            <TouchableOpacity
              style={[
                styles.acceptButton,
                !hasScrolledToBottom && styles.acceptButtonDisabled
              ]}
              onPress={handleAccept}
              disabled={!hasScrolledToBottom}
            >
              <Text style={[
                styles.acceptButtonText,
                !hasScrolledToBottom && styles.acceptButtonTextDisabled
              ]}>
                Accept & Continue
              </Text>
            </TouchableOpacity>
          </View>
        )}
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
    paddingHorizontal: 20,
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
  },
  closeButton: {
    padding: 4,
  },
  content: {
    flex: 1,
  },
  documentContent: {
    padding: 20,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '700',
    color: '#1F2937',
    marginTop: 16,
    marginBottom: 8,
  },
  paragraph: {
    fontSize: 14,
    lineHeight: 20,
    color: '#374151',
    marginBottom: 8,
  },
  bulletPoint: {
    fontSize: 14,
    lineHeight: 20,
    color: '#374151',
    marginLeft: 16,
    marginBottom: 4,
  },
  subBulletPoint: {
    fontSize: 14,
    lineHeight: 20,
    color: '#374151',
    marginLeft: 32,
    marginBottom: 4,
  },
  footer: {
    padding: 20,
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    backgroundColor: '#F9FAFB',
  },
  acceptanceBox: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
    padding: 12,
    backgroundColor: '#F3F4F6',
    borderRadius: 8,
  },
  acceptanceText: {
    fontSize: 14,
    color: '#6B7280',
    marginLeft: 8,
    flex: 1,
  },
  acceptanceTextActive: {
    color: '#10B981',
    fontWeight: '500',
  },
  acceptButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: 12,
    paddingHorizontal: 24,
    borderRadius: 8,
    alignItems: 'center',
  },
  acceptButtonDisabled: {
    backgroundColor: '#D1D5DB',
  },
  acceptButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  acceptButtonTextDisabled: {
    color: '#9CA3AF',
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 16,
    color: '#6B7280',
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: 40,
  },
  errorText: {
    marginTop: 12,
    fontSize: 16,
    color: '#EF4444',
    textAlign: 'center',
    marginBottom: 20,
  },
  retryButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  retryButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default LegalDocumentModal;