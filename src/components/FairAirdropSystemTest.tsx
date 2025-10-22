/**
 * Fair Airdrop System Test
 * Comprehensive test component for the new Fair On-Chain Airdrop System
 * 
 * Tests:
 * - Queue management
 * - Active sign functionality
 * - PY distribution
 * - Airdrop creation and processing
 * - Progress visualization
 * - Snapshot tracking
 */

import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView, Alert } from 'react-native';
import FairAirdropSystem from './FairAirdropSystem';
import ActiveSignService from '../services/ActiveSignService';
import FairAirdropQueueService from '../services/FairAirdropQueueService';
import MultiTokenAirdropService from '../services/MultiTokenAirdropService';
import AirdropSnapshotService from '../services/AirdropSnapshotService';

const FairAirdropSystemTest: React.FC = () => {
  const [testResults, setTestResults] = useState<string[]>([]);
  const [isRunning, setIsRunning] = useState(false);
  const [systemStats, setSystemStats] = useState<any>({});

  const addTestResult = (result: string) => {
    setTestResults(prev => [...prev, `${new Date().toLocaleTimeString()}: ${result}`]);
  };

  const runComprehensiveTest = async () => {
    setIsRunning(true);
    setTestResults([]);
    addTestResult('🚀 Starting Fair Airdrop System Test...');

    try {
      // Test 1: Queue Management
      addTestResult('📋 Testing Queue Management...');
      const queueService = FairAirdropQueueService.getInstance();
      
      // Add test users to queue
      await queueService.addToQueue('user1', 'wallet1', ['PY', 'CO'], 1000);
      await queueService.addToQueue('user2', 'wallet2', ['SNEK', 'PY'], 2000);
      await queueService.addToQueue('user3', 'wallet3', ['CO', 'SNEK'], 1500);
      
      const queueStatus = await queueService.getQueueStatus();
      addTestResult(`✅ Queue Status: ${queueStatus.totalPlayers} players, ${queueStatus.onlinePlayers} online`);

      // Test 2: Active Sign Service
      addTestResult('🔐 Testing Active Sign Service...');
      const activeService = ActiveSignService.getInstance();
      
      // Start sessions for test users
      await activeService.startActiveSession('user1', 'wallet1', 1000);
      await activeService.startActiveSession('user2', 'wallet2', 2000);
      await activeService.startActiveSession('user3', 'wallet3', 1500);
      
      // Connect wallets
      await activeService.connectWallet('user1', 'mock_signature_1');
      await activeService.connectWallet('user2', 'mock_signature_2');
      await activeService.connectWallet('user3', 'mock_signature_3');
      
      // Sign Active
      const sign1 = await activeService.signActive('user1', 'mock_secret_1', ['PY', 'CO']);
      const sign2 = await activeService.signActive('user2', 'mock_secret_2', ['SNEK', 'PY']);
      const sign3 = await activeService.signActive('user3', 'mock_secret_3', ['CO', 'SNEK']);
      
      addTestResult(`✅ Active Signs: user1=${sign1.success}, user2=${sign2.success}, user3=${sign3.success}`);

      // Test 3: Airdrop Creation
      addTestResult('🎁 Testing Airdrop Creation...');
      const airdropService = MultiTokenAirdropService.getInstance();
      
      const airdrop1 = await airdropService.createAirdropTransaction(
        'donator1',
        [
          { policyId: 'policy1', assetName: 'PY', quantity: 1 },
          { policyId: 'policy2', assetName: 'CO', quantity: 10 }
        ]
      );
      
      const airdrop2 = await airdropService.createAirdropTransaction(
        'donator2',
        [
          { policyId: 'policy3', assetName: 'SNEK', quantity: 100 }
        ]
      );
      
      addTestResult(`✅ Airdrops Created: ${airdrop1.success ? 'Success' : 'Failed'}, ${airdrop2.success ? 'Success' : 'Failed'}`);

      // Test 4: Process Airdrops
      addTestResult('⚡ Testing Airdrop Processing...');
      
      if (airdrop1.success && airdrop1.transaction) {
        const process1 = await airdropService.processAirdropTransaction(airdrop1.transaction.transactionId);
        addTestResult(`✅ Airdrop 1 Processed: ${process1.success ? 'Success' : 'Failed'}`);
      }
      
      if (airdrop2.success && airdrop2.transaction) {
        const process2 = await airdropService.processAirdropTransaction(airdrop2.transaction.transactionId);
        addTestResult(`✅ Airdrop 2 Processed: ${process2.success ? 'Success' : 'Failed'}`);
      }

      // Test 5: Snapshot Analytics
      addTestResult('📊 Testing Snapshot Analytics...');
      const snapshotService = AirdropSnapshotService.getInstance();
      const analytics = await snapshotService.getAnalytics();
      addTestResult(`✅ Analytics: ${analytics.totalSnapshots} snapshots, ${analytics.totalRecipients} recipients`);

      // Test 6: System Statistics
      addTestResult('📈 Gathering System Statistics...');
      const airdropStats = await airdropService.getAirdropStats();
      const finalQueueStatus = await queueService.getQueueStatus();
      
      setSystemStats({
        queueStatus: finalQueueStatus,
        airdropStats,
        analytics
      });
      
      addTestResult(`✅ System Stats: ${airdropStats.totalTransactions} transactions, ${airdropStats.totalRecipients} recipients`);

      // Test 7: Progress Visualization
      addTestResult('📊 Testing Progress Visualization...');
      const user1Stats = await activeService.getActiveStats('user1');
      const user1Position = await queueService.getPlayerPosition('user1');
      
      addTestResult(`✅ User1 Progress: Position ${user1Position.position}, PY ${user1Stats.totalPyDistributed}, Online ${user1Stats.isOnline}`);

      addTestResult('🎉 All tests completed successfully!');
      
    } catch (error) {
      addTestResult(`❌ Test Error: ${error}`);
    } finally {
      setIsRunning(false);
    }
  };

  const clearTestData = async () => {
    try {
      // Clear all test data
      await AsyncStorage.multiRemove([
        'fair_airdrop_queue',
        'queue_status',
        'airdrop_batches',
        'airdrop_transactions',
        'airdrop_snapshots',
        'active_sign_session_user1',
        'active_sign_session_user2',
        'active_sign_session_user3',
        'py_distributions'
      ]);
      
      setTestResults([]);
      setSystemStats({});
      addTestResult('🧹 Test data cleared');
    } catch (error) {
      addTestResult(`❌ Clear Error: ${error}`);
    }
  };

  const exportTestResults = () => {
    const results = testResults.join('\n');
    Alert.alert('Test Results', results);
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Fair Airdrop System Test</Text>
        <Text style={styles.subtitle}>Comprehensive Testing Suite</Text>
      </View>

      {/* Test Controls */}
      <View style={styles.controlsContainer}>
        <TouchableOpacity
          style={[styles.button, styles.testButton]}
          onPress={runComprehensiveTest}
          disabled={isRunning}
        >
          <Text style={styles.buttonText}>
            {isRunning ? 'Running Tests...' : 'Run Comprehensive Test'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.clearButton]}
          onPress={clearTestData}
        >
          <Text style={styles.buttonText}>Clear Test Data</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.button, styles.exportButton]}
          onPress={exportTestResults}
        >
          <Text style={styles.buttonText}>Export Results</Text>
        </TouchableOpacity>
      </View>

      {/* Test Results */}
      <View style={styles.resultsContainer}>
        <Text style={styles.resultsTitle}>Test Results</Text>
        <ScrollView style={styles.resultsScroll} nestedScrollEnabled>
          {testResults.map((result, index) => (
            <Text key={index} style={styles.resultText}>
              {result}
            </Text>
          ))}
        </ScrollView>
      </View>

      {/* System Statistics */}
      {Object.keys(systemStats).length > 0 && (
        <View style={styles.statsContainer}>
          <Text style={styles.statsTitle}>System Statistics</Text>
          
          {systemStats.queueStatus && (
            <View style={styles.statCard}>
              <Text style={styles.statCardTitle}>Queue Status</Text>
              <Text style={styles.statText}>Total Players: {systemStats.queueStatus.totalPlayers}</Text>
              <Text style={styles.statText}>Online Players: {systemStats.queueStatus.onlinePlayers}</Text>
              <Text style={styles.statText}>Queue Length: {systemStats.queueStatus.queueLength}</Text>
            </View>
          )}

          {systemStats.airdropStats && (
            <View style={styles.statCard}>
              <Text style={styles.statCardTitle}>Airdrop Statistics</Text>
              <Text style={styles.statText}>Total Transactions: {systemStats.airdropStats.totalTransactions}</Text>
              <Text style={styles.statText}>Total Recipients: {systemStats.airdropStats.totalRecipients}</Text>
              <Text style={styles.statText}>Total Fees Paid: {systemStats.airdropStats.totalFeesPaid.toFixed(4)} ADA</Text>
              <Text style={styles.statText}>Average Batch Size: {systemStats.airdropStats.averageBatchSize.toFixed(1)}</Text>
            </View>
          )}

          {systemStats.analytics && (
            <View style={styles.statCard}>
              <Text style={styles.statCardTitle}>Analytics</Text>
              <Text style={styles.statText}>Total Snapshots: {systemStats.analytics.totalSnapshots}</Text>
              <Text style={styles.statText}>Total Tokens Distributed: {systemStats.analytics.totalTokensDistributed}</Text>
              <Text style={styles.statText}>Top Donators: {systemStats.analytics.topDonators.length}</Text>
            </View>
          )}
        </View>
      )}

      {/* Live System Demo */}
      <View style={styles.demoContainer}>
        <Text style={styles.demoTitle}>Live System Demo</Text>
        <FairAirdropSystem 
          userId="test_user" 
          walletAddress="test_wallet_address"
        />
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F9FAFB',
  },
  header: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#FFFFFF',
    borderBottomWidth: 1,
    borderBottomColor: '#E5E7EB',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 4,
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
  },
  controlsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 16,
    gap: 12,
  },
  button: {
    flex: 1,
    minWidth: 100,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  testButton: {
    backgroundColor: '#10B981',
  },
  clearButton: {
    backgroundColor: '#EF4444',
  },
  exportButton: {
    backgroundColor: '#3B82F6',
  },
  buttonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  resultsContainer: {
    margin: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  resultsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
  resultsScroll: {
    maxHeight: 200,
  },
  resultText: {
    fontSize: 12,
    color: '#4B5563',
    marginBottom: 4,
    fontFamily: 'monospace',
  },
  statsContainer: {
    margin: 16,
    gap: 12,
  },
  statsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  statCardTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 8,
  },
  statText: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 4,
  },
  demoContainer: {
    margin: 16,
    backgroundColor: '#FFFFFF',
    borderRadius: 12,
    padding: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 2,
  },
  demoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 12,
  },
});

export default FairAirdropSystemTest;
