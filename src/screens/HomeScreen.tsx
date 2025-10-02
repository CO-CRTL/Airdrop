import React from 'react';
import { SafeAreaView, StyleSheet, ScrollView } from 'react-native';
import { useAuth } from '../context/UnifiedAuthContext';
import AppHeader from '../components/AppHeader';
import MineButton from '../components/MineButton';
import MarketSection from '../components/home/MarketSection';

const HomeScreen: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const userCOBalance = 1250.75; // Mock balance

  const handleLoginRequired = () => {
    // User should use Login button in AppHeader
    console.log('Login required - user should use Login button in header');
  };

  return (
    <SafeAreaView style={styles.container}>
      <AppHeader userCOBalance={userCOBalance} />
      <ScrollView style={styles.content}>
        <MineButton onLoginRequired={handleLoginRequired} />
        <MarketSection />
      </ScrollView>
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
