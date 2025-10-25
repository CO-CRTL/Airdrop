import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Modal,
  TextInput,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import APIDocumentationService, { APIDocumentation } from '../services/APIDocumentationService';

interface APIDocumentationScreenProps {
  navigation: any;
}

const APIDocumentationScreen: React.FC<APIDocumentationScreenProps> = ({ navigation }) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedProvider, setSelectedProvider] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  
  const apiService = APIDocumentationService.getInstance();
  const allDocs = apiService.getAllDocumentation();
  const oauthProviders = apiService.getOAuthProviders();

  const categories = [
    { id: 'all', name: 'All APIs', icon: 'grid' },
    { id: 'oauth', name: 'OAuth', icon: 'key' },
    { id: 'development', name: 'Development', icon: 'code-slash' },
    { id: 'payment', name: 'Payments', icon: 'card' },
    { id: 'cloud', name: 'Cloud', icon: 'cloud' },
    { id: 'messaging', name: 'Messaging', icon: 'chatbubbles' },
    { id: 'storage', name: 'Storage', icon: 'folder' },
    { id: 'ai', name: 'AI', icon: 'brain' },
    { id: 'gaming', name: 'Gaming', icon: 'game-controller' },
    { id: 'ecommerce', name: 'E-commerce', icon: 'storefront' }
  ];

  const filteredDocs = selectedCategory === 'all' 
    ? allDocs.filter(doc => 
        doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        doc.description.toLowerCase().includes(searchQuery.toLowerCase())
      )
    : allDocs.filter(doc => 
        doc.category === selectedCategory &&
        (doc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
         doc.description.toLowerCase().includes(searchQuery.toLowerCase()))
      );

  const selectedDoc = selectedProvider ? apiService.getDocumentationById(selectedProvider) : null;

  const renderAPIList = () => (
    <ScrollView style={styles.docsList}>
      {filteredDocs.map(doc => (
        <TouchableOpacity
          key={doc.id}
          style={styles.docCard}
          onPress={() => {
            setSelectedProvider(doc.id);
            setShowDetailsModal(true);
          }}
        >
          <View style={styles.docHeader}>
            <Ionicons name={doc.icon as any} size={24} color={doc.color} />
            <View style={styles.docInfo}>
              <Text style={styles.docName}>{doc.name}</Text>
              <Text style={styles.docProvider}>{doc.provider}</Text>
            </View>
            <View style={styles.docBadges}>
              {doc.oauthSupported && (
                <View style={styles.badge}>
                  <Text style={styles.badgeText}>OAuth</Text>
                </View>
              )}
              {doc.pricing.free && (
                <View style={[styles.badge, styles.freeBadge]}>
                  <Text style={styles.badgeText}>Free</Text>
                </View>
              )}
            </View>
          </View>
          <Text style={styles.docDescription}>{doc.description}</Text>
          <View style={styles.docStats}>
            <Text style={styles.docStat}>
              {doc.rateLimits.requests}/{doc.rateLimits.period}
            </Text>
            <Text style={styles.docStat}>
              {doc.sdkAvailable ? 'SDK Available' : 'REST Only'}
            </Text>
          </View>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );

  const renderDetailsModal = () => {
    if (!selectedDoc) return null;

    return (
      <Modal
        visible={showDetailsModal}
        animationType="slide"
        onRequestClose={() => setShowDetailsModal(false)}
      >
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <TouchableOpacity
              onPress={() => setShowDetailsModal(false)}
              style={styles.closeButton}
            >
              <Ionicons name="close" size={24} color="#6B7280" />
            </TouchableOpacity>
            <Text style={styles.modalTitle}>{selectedDoc.name}</Text>
          </View>

          <ScrollView style={styles.modalContent}>
            <View style={styles.detailSection}>
              <Text style={styles.sectionTitle}>Overview</Text>
              <Text style={styles.detailText}>{selectedDoc.description}</Text>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Provider:</Text>
                <Text style={styles.detailValue}>{selectedDoc.provider}</Text>
              </View>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Base URL:</Text>
                <Text style={styles.detailValue}>{selectedDoc.baseUrl}</Text>
              </View>
              
              <View style={styles.detailRow}>
                <Text style={styles.detailLabel}>Rate Limits:</Text>
                <Text style={styles.detailValue}>
                  {selectedDoc.rateLimits.requests} requests/{selectedDoc.rateLimits.period}
                </Text>
              </View>
            </View>

            {selectedDoc.oauthSupported && (
              <View style={styles.detailSection}>
                <Text style={styles.sectionTitle}>OAuth Scopes</Text>
                <View style={styles.scopesContainer}>
                  {selectedDoc.oauthScopes.map((scope, index) => (
                    <View key={index} style={styles.scopeChip}>
                      <Text style={styles.scopeText}>{scope}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            <View style={styles.detailSection}>
              <Text style={styles.sectionTitle}>API Endpoints</Text>
              {selectedDoc.endpoints.map((endpoint, index) => (
                <View key={index} style={styles.endpointCard}>
                  <View style={styles.endpointHeader}>
                    <View style={[styles.methodBadge, 
                      endpoint.method === 'GET' ? styles.getMethod :
                      endpoint.method === 'POST' ? styles.postMethod :
                      endpoint.method === 'PUT' ? styles.putMethod :
                      styles.deleteMethod
                    ]}>
                      <Text style={styles.methodText}>{endpoint.method}</Text>
                    </View>
                    <Text style={styles.endpointPath}>{endpoint.path}</Text>
                  </View>
                  <Text style={styles.endpointDescription}>{endpoint.description}</Text>
                </View>
              ))}
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.sectionTitle}>Code Examples</Text>
              {selectedDoc.examples.map((example, index) => (
                <View key={index} style={styles.exampleCard}>
                  <Text style={styles.exampleTitle}>{example.title}</Text>
                  <Text style={styles.exampleDescription}>{example.description}</Text>
                  <View style={styles.codeBlock}>
                    <Text style={styles.codeText}>{example.code}</Text>
                  </View>
                </View>
              ))}
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.sectionTitle}>Pricing</Text>
              {selectedDoc.pricing.free && (
                <Text style={styles.pricingText}>
                  ✅ Free tier: {selectedDoc.pricing.freeTier}
                </Text>
              )}
              {selectedDoc.pricing.paidTiers && selectedDoc.pricing.paidTiers.map((tier, index) => (
                <View key={index} style={styles.pricingTier}>
                  <Text style={styles.tierName}>{tier.name}: {tier.price}</Text>
                  <Text style={styles.tierFeatures}>{tier.features.join(', ')}</Text>
                </View>
              ))}
            </View>

            <View style={styles.detailSection}>
              <Text style={styles.sectionTitle}>Documentation</Text>
              <TouchableOpacity style={styles.docLink}>
                <Ionicons name="link" size={16} color="#3B82F6" />
                <Text style={styles.docLinkText}>Official Documentation</Text>
              </TouchableOpacity>
            </View>
          </ScrollView>
        </View>
      </Modal>
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backButton}>
          <Ionicons name="arrow-back" size={24} color="#1F2937" />
        </TouchableOpacity>
        <Text style={styles.title}>API Documentation</Text>
        <View style={styles.headerSpacer} />
      </View>

      {/* Search Bar */}
      <View style={styles.searchContainer}>
        <Ionicons name="search" size={20} color="#6B7280" />
        <TextInput
          style={styles.searchInput}
          placeholder="Search APIs..."
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Category Filter */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.categoryContainer}>
        {categories.map(category => (
          <TouchableOpacity
            key={category.id}
            style={[
              styles.categoryButton,
              selectedCategory === category.id && styles.categoryButtonActive
            ]}
            onPress={() => setSelectedCategory(category.id)}
          >
            <Ionicons 
              name={category.icon as any} 
              size={20} 
              color={selectedCategory === category.id ? '#FFFFFF' : '#6B7280'} 
            />
            <Text style={[
              styles.categoryText,
              selectedCategory === category.id && styles.categoryTextActive
            ]}>
              {category.name}
            </Text>
          </TouchableOpacity>
        ))}
      </ScrollView>

      {/* OAuth Providers Quick Access */}
      <View style={styles.oauthSection}>
        <Text style={styles.sectionTitle}>OAuth Providers</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {oauthProviders.map(provider => (
            <TouchableOpacity
              key={provider.id}
              style={styles.oauthCard}
              onPress={() => {
                setSelectedProvider(provider.id);
                setShowDetailsModal(true);
              }}
            >
              <Ionicons name={provider.icon as any} size={24} color={provider.color} />
              <Text style={styles.oauthName}>{provider.name}</Text>
              <Text style={styles.oauthDescription}>{provider.description}</Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* API Documentation List */}
      {renderAPIList()}

      {/* Details Modal */}
      {renderDetailsModal()}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  backButton: {
    padding: 8,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: '#1F2937',
    flex: 1,
    textAlign: 'center',
  },
  headerSpacer: {
    width: 40,
  },
  searchContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginVertical: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  searchInput: {
    flex: 1,
    marginLeft: 12,
    fontSize: 16,
    color: '#1F2937',
  },
  categoryContainer: {
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    marginRight: 12,
  },
  categoryButtonActive: {
    backgroundColor: '#3B82F6',
  },
  categoryText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#6B7280',
    marginLeft: 8,
  },
  categoryTextActive: {
    color: '#FFFFFF',
  },
  oauthSection: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 16,
  },
  oauthCard: {
    width: 120,
    backgroundColor: '#F9FAFB',
    borderRadius: 12,
    padding: 16,
    marginRight: 12,
    alignItems: 'center',
  },
  oauthName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    marginTop: 8,
    textAlign: 'center',
  },
  oauthDescription: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
    textAlign: 'center',
  },
  docsList: {
    flex: 1,
    padding: 20,
  },
  docCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  docHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  docInfo: {
    flex: 1,
    marginLeft: 12,
  },
  docName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  docProvider: {
    fontSize: 14,
    color: '#6B7280',
  },
  docBadges: {
    flexDirection: 'row',
    gap: 8,
  },
  badge: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  freeBadge: {
    backgroundColor: '#10B981',
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  docDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  docStats: {
    flexDirection: 'row',
    gap: 16,
  },
  docStat: {
    fontSize: 12,
    color: '#6B7280',
  },
  modalContainer: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 16,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  closeButton: {
    padding: 8,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#1F2937',
    flex: 1,
    textAlign: 'center',
  },
  modalContent: {
    flex: 1,
    padding: 20,
  },
  detailSection: {
    marginBottom: 24,
  },
  detailText: {
    fontSize: 16,
    color: '#1F2937',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    marginBottom: 8,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#6B7280',
    width: 100,
  },
  detailValue: {
    fontSize: 14,
    color: '#1F2937',
    flex: 1,
  },
  scopesContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  scopeChip: {
    backgroundColor: '#E0E7FF',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
  },
  scopeText: {
    fontSize: 12,
    color: '#3730A3',
    fontWeight: '500',
  },
  endpointCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  endpointHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  methodBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginRight: 12,
  },
  getMethod: {
    backgroundColor: '#10B981',
  },
  postMethod: {
    backgroundColor: '#3B82F6',
  },
  putMethod: {
    backgroundColor: '#F59E0B',
  },
  deleteMethod: {
    backgroundColor: '#EF4444',
  },
  methodText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  endpointPath: {
    fontSize: 14,
    fontFamily: 'monospace',
    color: '#1F2937',
  },
  endpointDescription: {
    fontSize: 14,
    color: '#6B7280',
  },
  exampleCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  exampleTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
    marginBottom: 8,
  },
  exampleDescription: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 12,
  },
  codeBlock: {
    backgroundColor: '#1F2937',
    borderRadius: 8,
    padding: 12,
  },
  codeText: {
    fontSize: 12,
    fontFamily: 'monospace',
    color: '#F9FAFB',
    lineHeight: 18,
  },
  pricingText: {
    fontSize: 14,
    color: '#10B981',
    marginBottom: 8,
  },
  pricingTier: {
    marginBottom: 8,
  },
  tierName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
  tierFeatures: {
    fontSize: 12,
    color: '#6B7280',
  },
  docLink: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
  },
  docLinkText: {
    fontSize: 14,
    color: '#3B82F6',
    marginLeft: 8,
  },
});

export default APIDocumentationScreen;




