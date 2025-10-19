import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Alert
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import UniversalServiceManager from '../../services/UniversalServiceManager';
import CALLERSCreditService from '../../services/CALLERSCreditService';

const CreditsDemo: React.FC = () => {
  const [credits, setCredits] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [lastResult, setLastResult] = useState<string>('');

  const serviceManager = UniversalServiceManager.getInstance();
  const creditService = CALLERSCreditService.getInstance();

  useEffect(() => {
    loadCredits();
  }, []);

  const loadCredits = async () => {
    const userCredits = await creditService.getUserCredits('demo-user');
    setCredits(userCredits.availableCredits);
  };

  const testOAuthRequest = async () => {
    setIsLoading(true);
    try {
      const result = await serviceManager.makeOAuthRequest(
        'demo-user',
        'discord',
        'connect',
        {}
      );
      
      setLastResult(`OAuth Request: ${result.success ? 'Success' : 'Failed'} - Credits Used: ${result.creditsUsed}`);
      await loadCredits();
    } catch (error) {
      setLastResult(`OAuth Request Error: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const testAPIRequest = async () => {
    setIsLoading(true);
    try {
      const result = await serviceManager.makeAPIRequest(
        'demo-user',
        '/api/test',
        'GET'
      );
      
      setLastResult(`API Request: ${result.success ? 'Success' : 'Failed'} - Credits Used: ${result.creditsUsed}`);
      await loadCredits();
    } catch (error) {
      setLastResult(`API Request Error: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const testClaudeRequest = async () => {
    setIsLoading(true);
    try {
      const result = await serviceManager.makeClaudeRequest(
        'demo-user',
        'Hello, Claude! How are you?',
        { model: 'claude-3-sonnet' }
      );
      
      setLastResult(`Claude Request: ${result.success ? 'Success' : 'Failed'} - Credits Used: ${result.creditsUsed}`);
      await loadCredits();
    } catch (error) {
      setLastResult(`Claude Request Error: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const testBotRequest = async () => {
    setIsLoading(true);
    try {
      const result = await serviceManager.makeBotRequest(
        'demo-user',
        'discord',
        'send_message',
        { message: 'Hello from the bot!' }
      );
      
      setLastResult(`Bot Request: ${result.success ? 'Success' : 'Failed'} - Credits Used: ${result.creditsUsed}`);
      await loadCredits();
    } catch (error) {
      setLastResult(`Bot Request Error: ${error}`);
    } finally {
      setIsLoading(false);
    }
  };

  const addDemoCredits = async () => {
    try {
      const result = await creditService.purchaseCredits(
        'demo-user',
        1000,
        'demo'
      );
      
      if (result.success) {
        setLastResult(`Added 1000 credits! New balance: ${result.newBalance}`);
        await loadCredits();
      } else {
        setLastResult(`Failed to add credits: ${result.error}`);
      }
    } catch (error) {
      setLastResult(`Error adding credits: ${error}`);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>CALLERS Credits Demo</Text>
      
      <View style={styles.creditsDisplay}>
        <Text style={styles.creditsLabel}>Available Credits</Text>
        <Text style={styles.creditsAmount}>{credits.toLocaleString()}</Text>
      </View>

      <View style={styles.actions}>
        <TouchableOpacity
          style={[styles.actionButton, styles.primaryButton]}
          onPress={addDemoCredits}
        >
          <Ionicons name="add-circle" size={20} color="#FFFFFF" />
          <Text style={styles.actionButtonText}>Add 1000 Credits</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.secondaryButton]}
          onPress={testOAuthRequest}
          disabled={isLoading}
        >
          <Ionicons name="link" size={20} color="#3154A5" />
          <Text style={[styles.actionButtonText, styles.secondaryButtonText]}>
            Test OAuth (1 credit)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.secondaryButton]}
          onPress={testAPIRequest}
          disabled={isLoading}
        >
          <Ionicons name="code" size={20} color="#3154A5" />
          <Text style={[styles.actionButtonText, styles.secondaryButtonText]}>
            Test API (2 credits)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.secondaryButton]}
          onPress={testClaudeRequest}
          disabled={isLoading}
        >
          <Ionicons name="chatbubbles" size={20} color="#3154A5" />
          <Text style={[styles.actionButtonText, styles.secondaryButtonText]}>
            Test Claude (5 credits)
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.actionButton, styles.secondaryButton]}
          onPress={testBotRequest}
          disabled={isLoading}
        >
          <Ionicons name="robot" size={20} color="#3154A5" />
          <Text style={[styles.actionButtonText, styles.secondaryButtonText]}>
            Test Bot (3 credits)
          </Text>
        </TouchableOpacity>
      </View>

      {lastResult && (
        <View style={styles.resultContainer}>
          <Text style={styles.resultLabel}>Last Result:</Text>
          <Text style={styles.resultText}>{lastResult}</Text>
        </View>
      )}

      <View style={styles.infoContainer}>
        <Text style={styles.infoTitle}>Free Tier Limits</Text>
        <View style={styles.infoGrid}>
          <View style={styles.infoItem}>
            <Text style={styles.infoService}>OAuth</Text>
            <Text style={styles.infoLimit}>50/s</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoService}>API</Text>
            <Text style={styles.infoLimit}>10/s</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoService}>Claude</Text>
            <Text style={styles.infoLimit}>2/day</Text>
          </View>
          <View style={styles.infoItem}>
            <Text style={styles.infoService}>Bots</Text>
            <Text style={styles.infoLimit}>10/day</Text>
          </View>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    margin: 16,
  },
  title: {
    fontSize: 24,
    fontWeight: '700',
    color: '#111827',
    textAlign: 'center',
    marginBottom: 20,
  },
  creditsDisplay: {
    backgroundColor: '#F8FAFC',
    padding: 20,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
  },
  creditsLabel: {
    fontSize: 14,
    color: '#6B7280',
    marginBottom: 8,
  },
  creditsAmount: {
    fontSize: 32,
    fontWeight: '700',
    color: '#3154A5',
  },
  actions: {
    gap: 12,
    marginBottom: 20,
  },
  actionButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 8,
  },
  primaryButton: {
    backgroundColor: '#3154A5',
  },
  secondaryButton: {
    backgroundColor: '#F3F4F6',
    borderWidth: 1,
    borderColor: '#D1D5DB',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FFFFFF',
  },
  secondaryButtonText: {
    color: '#3154A5',
  },
  resultContainer: {
    backgroundColor: '#F0F9FF',
    padding: 12,
    borderRadius: 8,
    marginBottom: 20,
  },
  resultLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1E40AF',
    marginBottom: 4,
  },
  resultText: {
    fontSize: 14,
    color: '#1E40AF',
  },
  infoContainer: {
    backgroundColor: '#F9FAFB',
    padding: 16,
    borderRadius: 8,
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    color: '#111827',
    marginBottom: 12,
    textAlign: 'center',
  },
  infoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 12,
  },
  infoItem: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 6,
    alignItems: 'center',
    flex: 1,
    minWidth: 80,
  },
  infoService: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  infoLimit: {
    fontSize: 14,
    fontWeight: '600',
    color: '#10B981',
  },
});

export default CreditsDemo;
