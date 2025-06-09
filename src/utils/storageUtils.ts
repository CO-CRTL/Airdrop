import { Platform } from 'react-native';

export const testStorageAccess = async (): Promise<boolean> => {
  try {
    if (Platform.OS === 'web') {
      // Test localStorage access
      const testKey = 'storage_test';
      const testValue = 'test_value';
      
      localStorage.setItem(testKey, testValue);
      const retrieved = localStorage.getItem(testKey);
      localStorage.removeItem(testKey);
      
      return retrieved === testValue;
    } else {
      // Test AsyncStorage access
      const AsyncStorage = require('@react-native-async-storage/async-storage').default;
      const testKey = 'storage_test';
      const testValue = 'test_value';
      
      await AsyncStorage.setItem(testKey, testValue);
      const retrieved = await AsyncStorage.getItem(testKey);
      await AsyncStorage.removeItem(testKey);
      
      return retrieved === testValue;
    }
  } catch (error) {
    console.error('Storage access test failed:', error);
    return false;
  }
};

export const getStorageInfo = (): { platform: string; available: boolean; type: string } => {
  const platform = Platform.OS;
  
  if (platform === 'web') {
    try {
      const hasLocalStorage = typeof localStorage !== 'undefined';
      if (hasLocalStorage) {
        // Test if we can actually use localStorage
        localStorage.setItem('test', 'test');
        localStorage.removeItem('test');
        return { platform, available: true, type: 'localStorage' };
      }
      return { platform, available: false, type: 'none' };
    } catch (error) {
      return { platform, available: false, type: 'restricted' };
    }
  } else {
    return { platform, available: true, type: 'AsyncStorage' };
  }
}; 