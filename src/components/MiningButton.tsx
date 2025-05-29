import React, { useState } from 'react';
import { TouchableOpacity, Text, StyleSheet, View, ActivityIndicator } from 'react-native';

interface MiningButtonProps {
  onPress: () => Promise<void>;
  isAvailable: boolean;
  lastMined?: Date | null;
}

const MiningButton: React.FC<MiningButtonProps> = ({ 
  onPress, 
  isAvailable, 
  lastMined 
}) => {
  const [isLoading, setIsLoading] = useState(false);

  const handlePress = async () => {
    if (!isAvailable || isLoading) return;
    
    setIsLoading(true);
    try {
      await onPress();
    } catch (error) {
      console.error('Mining error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const getTimeUntilNextMining = () => {
    if (!lastMined) return '';
    
    const now = new Date();
    const nextMiningTime = new Date(lastMined);
    nextMiningTime.setDate(nextMiningTime.getDate() + 1);
    
    const diffMs = nextMiningTime.getTime() - now.getTime();
    if (diffMs <= 0) return '';
    
    const diffHrs = Math.floor(diffMs / (1000 * 60 * 60));
    const diffMins = Math.floor((diffMs % (1000 * 60 * 60)) / (1000 * 60));
    
    return `Available in ${diffHrs}h ${diffMins}m`;
  };

  return (
    <View style={styles.container}>
      <TouchableOpacity
        style={[
          styles.button,
          !isAvailable && styles.disabledButton,
        ]}
        onPress={handlePress}
        disabled={!isAvailable || isLoading}
      >
        {isLoading ? (
          <ActivityIndicator color="#FFFFFF" size="large" />
        ) : (
          <>
            <View style={styles.innerButton}>
              <Text style={styles.buttonText}>
                {isAvailable ? 'MINE CO TODAY' : 'MINED TODAY'}
              </Text>
            </View>
          </>
        )}
      </TouchableOpacity>
      
      {!isAvailable && lastMined && (
        <Text style={styles.nextMiningText}>
          {getTimeUntilNextMining()}
        </Text>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
  },
  button: {
    width: 150,
    height: 150,
    borderRadius: 75,
    backgroundColor: '#3154A5',
    justifyContent: 'center',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 4.65,
    elevation: 8,
  },
  innerButton: {
    width: 130,
    height: 130,
    borderRadius: 65,
    backgroundColor: '#2A4C99',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  buttonText: {
    color: '#FFFFFF',
    fontWeight: 'bold',
    fontSize: 18,
    textAlign: 'center',
  },
  disabledButton: {
    backgroundColor: '#6B7280',
  },
  nextMiningText: {
    marginTop: 12,
    color: '#6B7280',
    fontSize: 14,
  },
});

export default MiningButton; 