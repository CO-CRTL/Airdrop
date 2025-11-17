import React, { useState } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Switch } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../context/ThemeContext';
import { useAuth } from '../context/UnifiedAuthContext';
import OAuthLoginPrompt from './OAuthLoginPrompt';

interface OAuthToggleProps {
  serviceName: string;
  serviceDescription?: string;
  oauthProvider: 'google' | 'polymarket' | 'discord' | 'twitter' | 'github' | 'apple';
  isConnected: boolean;
  onToggle?: (enabled: boolean) => void;
  icon?: string;
  color?: string;
}

const OAuthToggle: React.FC<OAuthToggleProps> = ({
  serviceName,
  serviceDescription,
  oauthProvider,
  isConnected,
  onToggle,
  icon,
  color,
}) => {
  const { theme } = useTheme();
  const { isAuthenticated } = useAuth();
  const [showOAuthPrompt, setShowOAuthPrompt] = useState(false);
  const [enabled, setEnabled] = useState(isConnected);

  const handleToggle = (value: boolean) => {
    if (!isAuthenticated || !isConnected) {
      // Show OAuth prompt if not connected
      setShowOAuthPrompt(true);
      return;
    }

    setEnabled(value);
    onToggle?.(value);
  };

  const handleOAuthConnect = () => {
    setShowOAuthPrompt(false);
    // OAuth connection will be handled by the prompt
    // After successful connection, this component will re-render with isConnected=true
  };

  const iconName = icon || (oauthProvider === 'google' ? 'logo-google' : 
                           oauthProvider === 'discord' ? 'logo-discord' :
                           oauthProvider === 'twitter' ? 'logo-twitter' :
                           oauthProvider === 'github' ? 'logo-github' :
                           oauthProvider === 'apple' ? 'logo-apple' :
                           'lock-closed');

  return (
    <>
      <View style={[styles.container, { backgroundColor: theme.colors.surface }]}>
        <View style={styles.leftSection}>
          <View style={[styles.iconContainer, { backgroundColor: color || theme.colors.primary + '20' }]}>
            <Ionicons 
              name={iconName as any} 
              size={24} 
              color={color || theme.colors.primary} 
            />
          </View>
          <View style={styles.textContainer}>
            <Text style={[styles.serviceName, { color: theme.colors.text }]}>
              {serviceName}
            </Text>
            {serviceDescription && (
              <Text style={[styles.serviceDescription, { color: theme.colors.textSecondary }]}>
                {serviceDescription}
              </Text>
            )}
            {!isConnected && (
              <Text style={[styles.statusText, { color: theme.colors.textSecondary }]}>
                Not connected
              </Text>
            )}
          </View>
        </View>
        <Switch
          value={enabled}
          onValueChange={handleToggle}
          trackColor={{ false: theme.colors.border, true: color || theme.colors.primary }}
          thumbColor={enabled ? '#FFFFFF' : theme.colors.textSecondary}
        />
      </View>

      <OAuthLoginPrompt
        visible={showOAuthPrompt}
        onClose={() => setShowOAuthPrompt(false)}
        serviceName={serviceName}
        serviceDescription={serviceDescription}
        oauthProvider={oauthProvider}
        onOAuthConnect={handleOAuthConnect}
        message={!isAuthenticated ? 'Log in to connect this service' : 'Connect your account to enable this feature'}
      />
    </>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    borderWidth: 1,
    borderColor: 'rgba(0,0,0,0.1)',
  },
  leftSection: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  iconContainer: {
    width: 48,
    height: 48,
    borderRadius: 24,
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  textContainer: {
    flex: 1,
  },
  serviceName: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 4,
  },
  serviceDescription: {
    fontSize: 14,
    marginBottom: 4,
  },
  statusText: {
    fontSize: 12,
    fontStyle: 'italic',
  },
});

export default OAuthToggle;


