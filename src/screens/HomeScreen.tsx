import React, { useState } from 'react';
import { SafeAreaView, StyleSheet, ScrollView } from 'react-native';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';
import PlayButton from '../components/PlayButton';
import MarketSection from '../components/home/MarketSection';
import SettingsModal from '../components/SettingsModal';

const HomeScreen: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const [showSettings, setShowSettings] = useState(false);
  const userCOBalance = 1250.75; // Mock balance

  const handleLoginRequired = () => {
    // User should use Login button in AppHeader
    console.log('Login required - user should use Login button in header');
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader 
        userCOBalance={userCOBalance} 
        onSettingsPress={() => setShowSettings(true)}
        showSettings={isAuthenticated}
      />
      <ScrollView style={styles.content}>
        <PlayButton onLoginRequired={handleLoginRequired} />
        <MarketSection />
      </ScrollView>
      
      <SettingsModal
        visible={showSettings}
        onClose={() => setShowSettings(false)}
        user={user}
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
