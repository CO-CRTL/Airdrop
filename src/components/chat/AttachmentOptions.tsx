import React from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';

interface AttachmentOptionsProps {
  visible: boolean;
  onImagePress: () => void;
  onVoicePress: () => void;
  onFilePress: () => void;
  onCancel: () => void;
}

const AttachmentOptions: React.FC<AttachmentOptionsProps> = ({
  visible,
  onImagePress,
  onVoicePress,
  onFilePress,
  onCancel,
}) => {
  if (!visible) return null;

  return (
    <View style={styles.container}>
      <TouchableOpacity 
        style={styles.option}
        onPress={onImagePress}
      >
        <Ionicons name="image" size={24} color="#3154A5" />
        <Text style={styles.optionText}>Image</Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={styles.option}
        onPress={onVoicePress}
      >
        <Ionicons name="mic" size={24} color="#3154A5" />
        <Text style={styles.optionText}>Voice</Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={styles.option}
        onPress={onFilePress}
      >
        <Ionicons name="document-attach" size={24} color="#3154A5" />
        <Text style={styles.optionText}>File</Text>
      </TouchableOpacity>
      
      <TouchableOpacity 
        style={styles.option}
        onPress={onCancel}
      >
        <Ionicons name="close" size={24} color="#EF4444" />
        <Text style={styles.optionText}>Cancel</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: '#E5E7EB',
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: 'space-around',
  },
  option: {
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 12,
  },
  optionText: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 4,
  },
});

export default AttachmentOptions;
