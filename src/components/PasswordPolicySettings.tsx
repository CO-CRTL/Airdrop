import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  Switch,
  StyleSheet,
  TouchableOpacity,
  Alert,
  ScrollView,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

interface PasswordPolicySettingsProps {
  onClose: () => void;
}

interface PasswordPolicy {
  minLength: number;
  requireLowercase: boolean;
  requireUppercase: boolean;
  requireNumbers: boolean;
  requireSymbols: boolean;
}

const PasswordPolicySettings: React.FC<PasswordPolicySettingsProps> = ({ onClose }) => {
  const [policy, setPolicy] = useState<PasswordPolicy>({
    minLength: 8,
    requireLowercase: true,
    requireUppercase: true,
    requireNumbers: true,
    requireSymbols: true,
  });

  useEffect(() => {
    loadPasswordPolicy();
  }, []);

  const loadPasswordPolicy = async () => {
    try {
      const stored = await AsyncStorage.getItem('password_policy');
      if (stored) {
        const parsedPolicy = JSON.parse(stored);
        setPolicy(parsedPolicy);
      }
    } catch (error) {
      console.error('Error loading password policy:', error);
    }
  };

  const savePasswordPolicy = async () => {
    try {
      await AsyncStorage.setItem('password_policy', JSON.stringify(policy));
      Alert.alert('Success', 'Password policy updated successfully!');
      onClose();
    } catch (error) {
      Alert.alert('Error', 'Failed to save password policy');
    }
  };

  const updatePolicy = (key: keyof PasswordPolicy, value: boolean | number) => {
    setPolicy(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  const resetToDefault = () => {
    Alert.alert(
      'Reset to Default',
      'Are you sure you want to reset the password policy to default settings?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reset',
          style: 'destructive',
          onPress: () => {
            setPolicy({
              minLength: 8,
              requireLowercase: true,
              requireUppercase: true,
              requireNumbers: true,
              requireSymbols: true,
            });
          },
        },
      ]
    );
  };

  const getPasswordExample = () => {
    let example = '';
    
    if (policy.requireLowercase) example += 'a';
    if (policy.requireUppercase) example += 'A';
    if (policy.requireNumbers) example += '1';
    if (policy.requireSymbols) example += '!';
    
    // Fill to minLength
    while (example.length < policy.minLength) {
      example += 'x';
    }
    
    return example || 'password';
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Password Policy Settings</Text>
        <TouchableOpacity onPress={onClose} style={styles.closeButton}>
          <Text style={styles.closeButtonText}>✕</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.content}>
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Password Requirements</Text>
          <Text style={styles.sectionDescription}>
            Configure the requirements for wallet passwords and account passwords
          </Text>
        </View>

        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Minimum Length</Text>
            <Text style={styles.settingDescription}>
              Minimum number of characters required
            </Text>
          </View>
          <View style={styles.lengthSelector}>
            {[6, 8, 10, 12, 16].map((length) => (
              <TouchableOpacity
                key={length}
                style={[
                  styles.lengthButton,
                  policy.minLength === length && styles.lengthButtonActive,
                ]}
                onPress={() => updatePolicy('minLength', length)}
              >
                <Text
                  style={[
                    styles.lengthButtonText,
                    policy.minLength === length && styles.lengthButtonTextActive,
                  ]}
                >
                  {length}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Require Lowercase Letters</Text>
            <Text style={styles.settingDescription}>
              Password must contain at least one lowercase letter (a-z)
            </Text>
          </View>
          <Switch
            value={policy.requireLowercase}
            onValueChange={(value) => updatePolicy('requireLowercase', value)}
            trackColor={{ false: '#E5E5EA', true: '#007AFF' }}
            thumbColor={policy.requireLowercase ? '#fff' : '#f4f3f4'}
          />
        </View>

        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Require Uppercase Letters</Text>
            <Text style={styles.settingDescription}>
              Password must contain at least one uppercase letter (A-Z)
            </Text>
          </View>
          <Switch
            value={policy.requireUppercase}
            onValueChange={(value) => updatePolicy('requireUppercase', value)}
            trackColor={{ false: '#E5E5EA', true: '#007AFF' }}
            thumbColor={policy.requireUppercase ? '#fff' : '#f4f3f4'}
          />
        </View>

        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Require Numbers</Text>
            <Text style={styles.settingDescription}>
              Password must contain at least one number (0-9)
            </Text>
          </View>
          <Switch
            value={policy.requireNumbers}
            onValueChange={(value) => updatePolicy('requireNumbers', value)}
            trackColor={{ false: '#E5E5EA', true: '#007AFF' }}
            thumbColor={policy.requireNumbers ? '#fff' : '#f4f3f4'}
          />
        </View>

        <View style={styles.settingItem}>
          <View style={styles.settingInfo}>
            <Text style={styles.settingTitle}>Require Symbols</Text>
            <Text style={styles.settingDescription}>
              Password must contain at least one symbol (!@#$%^&*)
            </Text>
          </View>
          <Switch
            value={policy.requireSymbols}
            onValueChange={(value) => updatePolicy('requireSymbols', value)}
            trackColor={{ false: '#E5E5EA', true: '#007AFF' }}
            thumbColor={policy.requireSymbols ? '#fff' : '#f4f3f4'}
          />
        </View>

        <View style={styles.exampleContainer}>
          <Text style={styles.exampleTitle}>Example Password:</Text>
          <Text style={styles.examplePassword}>{getPasswordExample()}</Text>
          <Text style={styles.exampleNote}>
            This is an example of a password that meets your current requirements
          </Text>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity style={styles.resetButton} onPress={resetToDefault}>
            <Text style={styles.resetButtonText}>Reset to Default</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.saveButton} onPress={savePasswordPolicy}>
            <Text style={styles.saveButtonText}>Save Settings</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  closeButton: {
    padding: 8,
  },
  closeButtonText: {
    fontSize: 18,
    color: '#666',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  section: {
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  sectionDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    borderBottomWidth: 1,
    borderBottomColor: '#E5E5EA',
  },
  settingInfo: {
    flex: 1,
    marginRight: 16,
  },
  settingTitle: {
    fontSize: 16,
    fontWeight: '500',
    color: '#333',
    marginBottom: 4,
  },
  settingDescription: {
    fontSize: 14,
    color: '#666',
    lineHeight: 18,
  },
  lengthSelector: {
    flexDirection: 'row',
    gap: 8,
  },
  lengthButton: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E5E5EA',
    backgroundColor: '#fff',
  },
  lengthButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  lengthButtonText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
  },
  lengthButtonTextActive: {
    color: '#fff',
  },
  exampleContainer: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginVertical: 20,
    borderWidth: 1,
    borderColor: '#E5E5EA',
  },
  exampleTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  examplePassword: {
    fontSize: 18,
    fontFamily: 'monospace',
    color: '#007AFF',
    backgroundColor: '#f0f8ff',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
    textAlign: 'center',
  },
  exampleNote: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    fontStyle: 'italic',
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 30,
    gap: 12,
  },
  resetButton: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  resetButtonText: {
    color: '#333',
    fontSize: 16,
    fontWeight: '600',
  },
  saveButton: {
    flex: 1,
    backgroundColor: '#007AFF',
    borderRadius: 12,
    padding: 16,
    alignItems: 'center',
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
});

export default PasswordPolicySettings;

