/**
 * Favorite Referrals Display
 * 
 * Shows 7 favorite referral codes
 * Displays earnings and quick access
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Linking } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../context/UnifiedAuthContext';
import ReferralCodeService, { ReferralCode } from '../../services/ReferralCodeService';
import ReferralRedirectService from '../../services/ReferralRedirectService';

const FavoriteReferralsDisplay: React.FC = () => {
  const { user } = useAuth();
  const referralCodeService = ReferralCodeService.getInstance();
  const referralRedirectService = ReferralRedirectService.getInstance();

  const [favorites, setFavorites] = useState<ReferralCode[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (user?.userId) {
      loadFavorites();
    }
  }, [user?.userId]);

  const loadFavorites = async () => {
    if (!user?.userId) return;
    setLoading(true);
    const codes = await referralCodeService.getFavoriteReferrals(user.userId);
    setFavorites(codes);
    setLoading(false);
  };

  const handleOpenReferral = async (code: ReferralCode) => {
    const referralLink = referralRedirectService.getReferralLink(code.providerId);
    if (!referralLink) return;

    const url = await referralCodeService.getReferralUrl(
      user!.userId,
      code.providerId,
      referralLink.url
    );
    await Linking.openURL(url);
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <Text style={styles.loadingText}>Loading favorites...</Text>
      </View>
    );
  }

  if (favorites.length === 0) {
    return (
      <View style={styles.container}>
        <View style={styles.header}>
          <Ionicons name="star" size={20} color="#F59E0B" />
          <Text style={styles.title}>7 Favorite Referrals</Text>
        </View>
        <Text style={styles.emptyText}>
          Set referral codes and mark them as favorites to see them here
        </Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Ionicons name="star" size={20} color="#F59E0B" />
        <Text style={styles.title}>7 Favorite Referrals</Text>
        <Text style={styles.subtitle}>{favorites.length}/7</Text>
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.scrollView}>
        {favorites.map((code, index) => (
          <TouchableOpacity
            key={code.providerId}
            style={styles.favoriteCard}
            onPress={() => handleOpenReferral(code)}
          >
            <View style={styles.favoriteHeader}>
              <View style={styles.favoriteIcon}>
                <Ionicons name="star" size={16} color="#F59E0B" />
              </View>
              <Text style={styles.favoriteNumber}>{index + 1}</Text>
            </View>
            <Text style={styles.favoriteProvider} numberOfLines={1}>
              {code.providerName}
            </Text>
            <Text style={styles.favoriteEarnings}>
              ${code.earnings.total.toFixed(2)}
            </Text>
            <View style={styles.favoriteCategory}>
              <Text style={styles.favoriteCategoryText}>{code.category}</Text>
            </View>
            <View style={styles.favoriteAction}>
              <Ionicons name="open-outline" size={16} color="#3154A5" />
              <Text style={styles.favoriteActionText}>Open</Text>
            </View>
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    marginVertical: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    gap: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    flex: 1,
  },
  subtitle: {
    fontSize: 14,
    color: '#6B7280',
  },
  loadingText: {
    fontSize: 14,
    color: '#6B7280',
    textAlign: 'center',
    padding: 16,
  },
  emptyText: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
    padding: 16,
  },
  scrollView: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  favoriteCard: {
    width: 140,
    backgroundColor: '#F9FAFB',
    borderRadius: 8,
    padding: 12,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#E5E7EB',
  },
  favoriteHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  favoriteIcon: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  favoriteNumber: {
    fontSize: 12,
    fontWeight: '600',
    color: '#6B7280',
  },
  favoriteProvider: {
    fontSize: 14,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 4,
  },
  favoriteEarnings: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#10B981',
    marginBottom: 8,
  },
  favoriteCategory: {
    alignSelf: 'flex-start',
    backgroundColor: '#E0E7FF',
    borderRadius: 12,
    paddingHorizontal: 8,
    paddingVertical: 4,
    marginBottom: 8,
  },
  favoriteCategoryText: {
    fontSize: 10,
    fontWeight: '500',
    color: '#4338CA',
    textTransform: 'uppercase',
  },
  favoriteAction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 'auto',
  },
  favoriteActionText: {
    fontSize: 12,
    color: '#3154A5',
    fontWeight: '500',
  },
});

export default FavoriteReferralsDisplay;

