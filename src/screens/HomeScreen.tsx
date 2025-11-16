import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, ScrollView } from 'react-native';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';
import PlayButton from '../components/PlayButton';
import MarketSection from '../components/home/MarketSection';
import SettingsModal from '../components/SettingsModal';
import MiningSystemService from '../services/MiningSystemService';
import CompactQueueDisplay from '../components/wallet/CompactQueueDisplay';

const HomeScreen: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const [showSettings, setShowSettings] = useState(false);
  const userPYBalance = 1250.75; // Mock Py balance (replace with live)

  // Check if user is Connected (Start > Play > Message-sign)
  const isConnected = () => {
    if (!isAuthenticated) return false;
    try {
      const rates = MiningSystemService.getMiningRates();
      // Connected is after completing: Start (login) > Play (AD) > Message-sign
      const isConnectedState = (rates?.baseRates?.connect || 0) > 0;
      const isActiveState = (rates?.baseRates?.active || 0) > 0;
      // User is Connected if they have completed the Message-sign step
      return isConnectedState || isActiveState;
    } catch {
      return false;
    }
  };

  const handleLoginRequired = () => {
    // User should use Login button in AppHeader
    console.log('Login required - user should use Login button in header');
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader 
        userPYBalance={userPYBalance} 
        onSettingsPress={() => setShowSettings(true)}
        showSettings={isConnected()}
        showFriendsChip={isAuthenticated}
      />
      <ScrollView style={styles.content}>
        <PlayButton onLoginRequired={handleLoginRequired} />
        
        {/* Main Queue Display - Show for all users (works with public APIs) */}
        <CompactQueueDisplay currentUserId={user?.userId} />
        
        <MarketSection />
      </ScrollView>
      
      <SettingsModal
        visible={showSettings}
        onClose={() => setShowSettings(false)}
        user={user as any}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  content: {
    flex: 1,
  },
});

export default HomeScreen;
