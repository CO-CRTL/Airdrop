import React, { useState } from 'react';
import { SafeAreaView, View, Text, StyleSheet, TouchableOpacity, Alert, ScrollView } from 'react-native';
import AppHeader from '../components/AppHeader';
import ClaimAirdropPanel from '../components/ClaimAirdropPanel';
import WindowRewardsPanel from '../components/WindowRewardsPanel';
import ClaimingProcess from '../components/wallet/ClaimingProcess';
import DispenserStats from '../components/DispenserStats';
import TaxDisclaimer from '../components/TaxDisclaimer';
import SimplifiedClaimPanel from '../components/SimplifiedClaimPanel';
import DonationAdFreePanel from '../components/DonationAdFreePanel';
import { useAuth } from '../context/UnifiedAuthContext';

const DispenserScreen: React.FC = () => {
  const [active, setActive] = useState<'dispense'|'redeem'>('dispense');
  const { user } = useAuth();
  const userId = user?.userId || '';
  const walletAddress = user?.walletAddress || '';

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader title="Dispenser" />
      <View style={styles.tabsRow}>
        <TouchableOpacity onPress={() => setActive('dispense')} style={[styles.tabBtn, active==='dispense' && styles.tabActive]}>
          <Text style={[styles.tabText, active==='dispense' && styles.tabTextActive]}>Dispense</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={() => setActive('redeem')} style={[styles.tabBtn, active==='redeem' && styles.tabActive]}>
          <Text style={[styles.tabText, active==='redeem' && styles.tabTextActive]}>Redeem</Text>
        </TouchableOpacity>
      </View>
      <ScrollView style={styles.content}>
        {active === 'dispense' ? (
          <View>
            <DonationAdFreePanel 
              userId={userId} 
              onDonationComplete={(donationId) => {
                Alert.alert('Donation Complete', `Thank you for your donation! ID: ${donationId}`);
              }}
            />
            <View style={{ height: 12 }} />
            <DispenserStats userId={userId} />
            <View style={{ height: 12 }} />
            <WindowRewardsPanel userId={userId} />
            <View style={{ height: 12 }} />
            <ClaimAirdropPanel userId={userId} userAddress={walletAddress} />
            <TaxDisclaimer />
          </View>
        ) : (
          <View style={{ padding: 16 }}>
            <SimplifiedClaimPanel 
              userId={userId} 
              userAddress={walletAddress}
              onClaimSuccess={(txHash) => {
                Alert.alert('Redeem Successful', `Transaction: ${txHash}`);
              }}
            />
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F3F4F6' },
  tabsRow: { flexDirection: 'row', padding: 12, gap: 8 as any },
  tabBtn: { flex: 1, backgroundColor: '#E5E7EB', paddingVertical: 10, borderRadius: 8, alignItems: 'center' },
  tabActive: { backgroundColor: '#3154A5' },
  tabText: { fontSize: 14, fontWeight: '600', color: '#374151' },
  tabTextActive: { color: '#fff' },
  content: { flex: 1 },
  sectionTitle: { fontSize: 16, fontWeight: '700', color: '#111827', marginBottom: 6 },
  muted: { fontSize: 12, color: '#6B7280' },
});

export default DispenserScreen;



