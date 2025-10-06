import React from 'react';
import { TouchableOpacity, Text, StyleSheet } from 'react-native';

interface PlayButtonProps {
  onLoginRequired?: () => void;
}

const PlayButton: React.FC<PlayButtonProps> = ({ onLoginRequired }) => {
  return (
    <TouchableOpacity style={styles.btn} onPress={onLoginRequired}>
      <Text style={styles.txt}>Play</Text>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  btn: { backgroundColor: '#3154A5', paddingVertical: 12, paddingHorizontal: 16, borderRadius: 10, alignSelf: 'center', marginVertical: 12 },
  txt: { color: '#FFFFFF', fontWeight: '700' },
});

export default PlayButton;
