import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import NetInfo, { NetInfoState } from '@react-native-community/netinfo';
import { useTheme } from '../context/ThemeContext';

interface NetworkCheckWrapperProps {
  children: React.ReactNode;
}

const NetworkCheckWrapper: React.FC<NetworkCheckWrapperProps> = ({ children }) => {
  const { theme } = useTheme();
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(true);

  useEffect(() => {
    const checkNetwork = async () => {
      setIsChecking(true);
      const state = await NetInfo.fetch();
      const connected = state.isConnected && state.isInternetReachable;
      setIsConnected(connected);
      setIsChecking(false);

      // Subscribe to network changes
      const unsubscribe = NetInfo.addEventListener((state: NetInfoState) => {
        const nowConnected = state.isConnected && state.isInternetReachable;
        setIsConnected(nowConnected);
      });

      return () => unsubscribe();
    };

    checkNetwork();
  }, []);

  if (isChecking) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <ActivityIndicator size="large" color={theme.colors.primary} />
        <Text style={[styles.text, { color: theme.colors.text }]}>
          Checking network connection...
        </Text>
      </View>
    );
  }

  if (!isConnected) {
    return (
      <View style={[styles.container, { backgroundColor: theme.colors.background }]}>
        <Text style={[styles.title, { color: theme.colors.text }]}>
          No Internet Connection
        </Text>
        <Text style={[styles.text, { color: theme.colors.textSecondary }]}>
          Please connect to WiFi or mobile data to use this application.
        </Text>
      </View>
    );
  }

  return <>{children}</>;
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    marginBottom: 12,
    textAlign: 'center',
  },
  text: {
    fontSize: 16,
    textAlign: 'center',
    marginTop: 12,
  },
});

export default NetworkCheckWrapper;




