import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, ActivityIndicator } from 'react-native';
import { Button } from 'react-native-paper';
import AccountDeletionService from '../services/AccountDeletionService';
import { useNavigation } from '@react-navigation/native';

/**
 * Screen for account deletion functionality
 */
const AccountDeletionScreen = () => {
  const [isDeleting, setIsDeleting] = useState(false);
  const navigation = useNavigation();
  const accountDeletionService = AccountDeletionService.getInstance();

  const handleDeleteAccount = () => {
    Alert.alert(
      'Delete Account',
      'Are you sure you want to delete your account? This action cannot be undone and all your data will be permanently deleted.',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: confirmDeleteAccount,
        },
      ],
      { cancelable: true }
    );
  };

  const confirmDeleteAccount = async () => {
    setIsDeleting(true);
    
    try {
      const result = await accountDeletionService.deleteAccount();
      
      if (result.success) {
        Alert.alert(
          'Account Deleted',
          'Your account has been successfully deleted.',
          [
            {
              text: 'OK',
              onPress: () => navigation.navigate('Welcome' as never),
            },
          ]
        );
      } else {
        Alert.alert(
          'Error',
          result.error || 'Failed to delete account. Please try again later.'
        );
      }
    } catch (error) {
      console.error('Error deleting account:', error);
      Alert.alert(
        'Error',
        'An unexpected error occurred. Please try again later.'
      );
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Delete Your Account</Text>
      
      <Text style={styles.description}>
        When you delete your account:
      </Text>
      
      <View style={styles.bulletPoints}>
        <Text style={styles.bulletPoint}>• All your personal data will be permanently deleted</Text>
        <Text style={styles.bulletPoint}>• Your mining history and rewards will be removed</Text>
        <Text style={styles.bulletPoint}>• You will be removed from any Circles of Trust</Text>
        <Text style={styles.bulletPoint}>• Your wallet connections will be deleted</Text>
        <Text style={styles.bulletPoint}>• This action cannot be undone</Text>
      </View>
      
      <Text style={styles.note}>
        Note: Transactions already recorded on the blockchain cannot be deleted as they are permanent.
      </Text>
      
      {isDeleting ? (
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color="#007AFF" />
          <Text style={styles.loadingText}>Deleting account...</Text>
        </View>
      ) : (
        <Button
          mode="contained"
          onPress={handleDeleteAccount}
          style={styles.deleteButton}
          buttonColor="#FF3B30"
        >
          Delete My Account
        </Button>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    backgroundColor: '#fff',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    color: '#FF3B30',
  },
  description: {
    fontSize: 16,
    marginBottom: 10,
  },
  bulletPoints: {
    marginBottom: 20,
  },
  bulletPoint: {
    fontSize: 16,
    marginBottom: 8,
    lineHeight: 22,
  },
  note: {
    fontSize: 14,
    fontStyle: 'italic',
    marginBottom: 30,
  },
  deleteButton: {
    marginTop: 20,
    paddingVertical: 8,
  },
  loadingContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
  },
});

export default AccountDeletionScreen;
