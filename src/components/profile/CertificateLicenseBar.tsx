/**
 * Certificate License Bar Component
 * 
 * Separates NFT licenses and certificates
 * Displays on the same bar
 */

import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import CertificateNFTService from '../../services/CertificateNFTService';
import { useAuth } from '../../context/UnifiedAuthContext';

interface CertificateLicenseBarProps {
  walletAddress?: string;
  onCertificatePress?: (certificateId: string) => void;
  onLicensePress?: (licenseId: string) => void;
}

interface CertificateItem {
  id: string;
  type: 'certificate' | 'license';
  name: string;
  issuer: string;
  issueDate: string;
  expiryDate?: string;
  nftId: string;
}

const CertificateLicenseBar: React.FC<CertificateLicenseBarProps> = ({
  walletAddress,
  onCertificatePress,
  onLicensePress,
}) => {
  const { user } = useAuth();
  const [certificates, setCertificates] = useState<CertificateItem[]>([]);
  const [licenses, setLicenses] = useState<CertificateItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (walletAddress || user?.userId) {
      loadCertificatesAndLicenses();
    }
  }, [walletAddress, user?.userId]);

  const loadCertificatesAndLicenses = async () => {
    setLoading(true);
    try {
      const certService = CertificateNFTService.getInstance();
      const address = walletAddress || user?.walletAddress || '';
      
      if (!address) {
        setLoading(false);
        return;
      }

      // Get all certificates for wallet
      const allCerts = certService.getCertificatesByWallet(address);
      
      // Separate certificates and licenses
      const certs: CertificateItem[] = [];
      const licences: CertificateItem[] = [];

      allCerts.forEach((cert) => {
        const item: CertificateItem = {
          id: cert.nftId,
          type: cert.certificateData.credentialType === 'license' ? 'license' : 'certificate',
          name: cert.certificateData.certificateNumber,
          issuer: cert.certificateData.issuer,
          issueDate: cert.certificateData.issueDate,
          expiryDate: cert.certificateData.expiryDate,
          nftId: cert.nftId,
        };

        if (item.type === 'license') {
          licences.push(item);
        } else {
          certs.push(item);
        }
      });

      setCertificates(certs);
      setLicenses(licences);
    } catch (error) {
      console.error('Error loading certificates and licenses:', error);
    } finally {
      setLoading(false);
    }
  };

  const renderItem = (item: CertificateItem, isLicense: boolean) => (
    <TouchableOpacity
      key={item.id}
      style={styles.item}
      onPress={() => {
        if (isLicense && onLicensePress) {
          onLicensePress(item.id);
        } else if (!isLicense && onCertificatePress) {
          onCertificatePress(item.id);
        }
      }}
    >
      <View style={styles.itemIcon}>
        <Ionicons
          name={isLicense ? 'document-text' : 'school'}
          size={20}
          color={isLicense ? '#8B5CF6' : '#10B981'}
        />
      </View>
      <View style={styles.itemContent}>
        <Text style={styles.itemName} numberOfLines={1}>
          {item.name}
        </Text>
        <Text style={styles.itemIssuer} numberOfLines={1}>
          {item.issuer}
        </Text>
      </View>
      {item.expiryDate && (
        <View style={styles.expiryBadge}>
          <Ionicons name="time-outline" size={12} color="#F59E0B" />
          <Text style={styles.expiryText}>
            {new Date(item.expiryDate).toLocaleDateString()}
          </Text>
        </View>
      )}
    </TouchableOpacity>
  );

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading...</Text>
      </View>
    );
  }

  const hasItems = certificates.length > 0 || licenses.length > 0;
  const totalItems = certificates.length + licenses.length;
  const maxVisible = 7;
  const showExpand = totalItems > maxVisible;
  const [expanded, setExpanded] = useState(false);

  if (!hasItems) {
    return null;
  }

  // Combine certificates and licenses for unified bar
  const allItems = [
    ...certificates.map(c => ({ ...c, type: 'certificate' as const })),
    ...licenses.map(l => ({ ...l, type: 'license' as const })),
  ];

  const visibleItems = expanded ? allItems : allItems.slice(0, maxVisible);
  const overflowCount = totalItems - maxVisible;

  return (
    <View style={styles.container}>
      {/* Unified Bar - Certificates and Licenses together */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="document-text" size={16} color="#3154A5" />
          <Text style={styles.sectionTitle}>
            Certificates & Licenses ({totalItems})
          </Text>
          {showExpand && (
            <TouchableOpacity
              style={styles.expandButton}
              onPress={() => setExpanded(!expanded)}
            >
              <Text style={styles.expandButtonText}>
                {expanded ? '−' : `+${overflowCount}`}
              </Text>
            </TouchableOpacity>
          )}
        </View>
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.scrollView}
        >
          {visibleItems.map((item) => renderItem(item, item.type === 'license'))}
        </ScrollView>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  section: {
    marginBottom: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginLeft: 8,
  },
  scrollView: {
    flexDirection: 'row',
  },
  item: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    marginRight: 12,
    minWidth: 200,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  itemIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#F3F4F6',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  itemContent: {
    flex: 1,
  },
  itemName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  itemIssuer: {
    fontSize: 12,
    color: '#6B7280',
  },
  expiryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 4,
    marginLeft: 8,
  },
  expiryText: {
    fontSize: 10,
    color: '#92400E',
    marginLeft: 4,
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    padding: 16,
  },
  expandButton: {
    marginLeft: 'auto',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 6,
    backgroundColor: '#F3F4F6',
  },
  expandButtonText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3154A5',
  },
});

export default CertificateLicenseBar;


